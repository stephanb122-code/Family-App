"""Familien-Assistent – HA-App (Add-on)

Nimmt Fotos, PDFs und getippte Texte aus der Familien-App (über Ingress) und Mails aus dem
Postfach des Assistenten an, lässt sie über die AI-Task-Funktion von Home
Assistant (Claude) auswerten und legt Vorschläge in einer To-do-Liste ab.
Nichts wird ohne Bestätigung in der App eingetragen.

Persönliche Daten (Absender, Postfach, Personen) stehen nur in den
Einstellungen der App in Home Assistant, nicht im Code.
"""

import asyncio
import datetime as dt
import email
import email.header
import email.utils
import html as htmllib
import imaplib
import json
import logging
import os
import re
import uuid
from pathlib import Path

from aiohttp import web, ClientSession, ClientTimeout

VERSION = "0.2.2"
OPTIONS_FILE = "/data/options.json"
STATE_FILE = "/data/status.json"
MEDIA_ROOT = Path("/media")
HA_API = "http://supervisor/core/api"
TOKEN = os.environ.get("SUPERVISOR_TOKEN", "")
INGRESS_IP = "172.30.32.2"
MAX_BYTES = 20 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/gif", "application/pdf"}
WOCHENTAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("familien_assistent")


def html_to_text(raw):
    """Einfacher HTML-zu-Text-Wandler für Mails, die nur als HTML kommen (z. B. GMX)."""
    t = re.sub(r"(?is)<(script|style|head)[^>]*>.*?</\1>", " ", raw)
    t = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</li>|</tr>|</h\d>", "\n", t)
    t = re.sub(r"(?s)<[^>]+>", " ", t)
    t = htmllib.unescape(t)
    t = re.sub(r"[ \t\xa0]+", " ", t)
    return re.sub(r"\n\s*\n+", "\n", t).strip()


def load_options():
    with open(OPTIONS_FILE, encoding="utf-8") as f:
        return json.load(f)


def load_status():
    try:
        with open(STATE_FILE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_status(st):
    try:
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(st, f)
    except Exception as err:  # Status ist nur zur Anzeige
        log.warning("Status nicht gespeichert: %s", err)


class Assistent:
    def __init__(self):
        self.opt = load_options()
        self.status = load_status()
        self.session = None
        self.lock = asyncio.Lock()
        self._titel_cache = (0, [])

    # ---------- Home Assistant ----------
    async def ha(self, method, path, payload=None):
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        async with self.session.request(method, HA_API + path, headers=headers, json=payload) as resp:
            text = await resp.text()
            if resp.status >= 400:
                raise RuntimeError(f"HA {path}: {resp.status} {text[:300]}")
            return json.loads(text) if text else None

    async def service(self, domain, name, data, response=False):
        path = f"/services/{domain}/{name}" + ("?return_response" if response else "")
        return await self.ha("POST", path, data)

    async def publish_status(self):
        st = self.status
        month = dt.date.today().strftime("%Y-%m")
        attrs = {
            "friendly_name": "Familien-Assistent",
            "icon": "mdi:robot-happy-outline",
            "version": VERSION,
            "postfach": "eingerichtet" if self.opt.get("imap_benutzer") and self.opt.get("imap_passwort") else "nicht eingerichtet",
            "letzter_abruf": st.get("letzter_abruf"),
            "letzte_auswertung": st.get("letzte_auswertung"),
            "dokumente_monat": st.get("monate", {}).get(month, 0),
            "vorschlaege_gesamt": st.get("vorschlaege", 0),
            "letzter_fehler": st.get("letzter_fehler"),
            "letzter_fehler_zeit": st.get("letzter_fehler_zeit"),
            "letztes_ergebnis": st.get("letztes_ergebnis"),
        }
        state = "fehler" if st.get("fehler_aktiv") else "ok"
        try:
            await self.ha("POST", "/states/sensor.familien_assistent", {"state": state, "attributes": attrs})
        except Exception as err:
            log.warning("Status-Sensor nicht gesetzt: %s", err)

    def error(self, msg):
        log.error(msg)
        self.status["letzter_fehler"] = str(msg)[:300]
        self.status["letzter_fehler_zeit"] = dt.datetime.now().isoformat(timespec="seconds")
        self.status["fehler_aktiv"] = True
        save_status(self.status)

    def ok(self):
        self.status["fehler_aktiv"] = False
        save_status(self.status)

    # ---------- Auswertung ----------
    def people(self):
        out = []
        for line in self.opt.get("personen", []):
            if "=" in line:
                name, cal = line.split("=", 1)
                out.append((name.strip(), cal.strip()))
        return out

    async def bekannte_titel(self):
        """Titel der Termine aus den Kalendern (60 Tage zurück, 120 voraus), damit neue Einträge gleich heißen."""
        now = dt.datetime.now().timestamp()
        if now - self._titel_cache[0] < 1800:
            return self._titel_cache[1]
        start = (dt.date.today() - dt.timedelta(days=60)).isoformat() + "T00:00:00"
        ende = (dt.date.today() + dt.timedelta(days=120)).isoformat() + "T00:00:00"
        seen, out = set(), []
        for cal in dict.fromkeys(c for _, c in self.people()):
            try:
                evs = await self.ha("GET", f"/calendars/{cal}?start={start}&end={ende}") or []
            except Exception as err:
                log.info("Kalender %s nicht gelesen: %s", cal, err)
                continue
            for e in evs:
                t = re.sub(r"^\s*\w+:\s+", "", (e.get("summary") or "")).strip()
                if t and len(t) <= 60 and t.lower() not in seen:
                    seen.add(t.lower())
                    out.append(t)
        out = out[:120]
        self._titel_cache = (now, out)
        return out

    def prompt(self, quelle, text=None, titel=None):
        heute = dt.date.today()
        namen = ", ".join(n for n, _ in self.people()) or "Familie"
        teile = [
            "Du bist der Familien-Assistent einer Familie in Berlin.",
            f"Heute ist {WOCHENTAGE[heute.weekday()]}, der {heute.strftime('%d.%m.%Y')}.",
            f"Mögliche Personen: {namen}. 'Familie' heißt: betrifft alle oder ist unklar.",
            f"Quelle: {quelle}.",
            "Lies den Inhalt und schlage Einträge für den Familienkalender und die Aufgabenliste vor.",
            "Regeln:",
            "- Nur was im Inhalt steht, nichts erfinden. Ist nichts Verwertbares drin, gib eine leere Liste zurück.",
            "- Fehlt das Jahr, nimm das nächste passende Datum ab heute.",
            "- Ohne Uhrzeit ist ein Termin ganztägig (start und ende als JJJJ-MM-TT, ende = Tag nach dem letzten Tag; eintägig also Folgetag).",
            "- Mehrtägiges (Urlaub, Reise, Ferien, Klassenfahrt) ist EIN Eintrag von erstem bis letztem Tag, nicht ein Eintrag pro Tag.",
            "- Mit Uhrzeit: start und ende als JJJJ-MM-TTTHH:MM. Fehlt das Ende, nimm eine Stunde später.",
            "- 'einpacken': Dinge, die mitgebracht oder mitgegeben werden sollen (z. B. Laterne, Sportzeug, 5 Euro).",
            "- Aufgaben sind Dinge zum Erledigen mit Frist (Formular unterschreiben, Geld überweisen); 'faellig' als JJJJ-MM-TT.",
            "- 'erinnerung': kurzer Hinweis, falls am Vortag an etwas gedacht werden muss, sonst null.",
            "Einheitliche Einträge (wichtig):",
            "- Titel = Art des Termins in 1 bis 4 Wörtern, normale deutsche Schreibweise, z. B. 'Zahnarzt', 'Elternabend 3b', 'Fußball-Training', 'Geburtstag Oma Inge'.",
            "- Keine Personennamen der Familie, kein Datum, keine Uhrzeit, kein Ort und keine Wörter wie 'Termin' im Titel.",
            "- Den Ort ins Feld 'ort', Details (Raum, Ansprechpartner, Kosten) ins Feld 'notiz'.",
            "- Aufgaben beginnen mit einem Verb im Infinitiv am Ende, z. B. 'Rückmeldezettel abgeben', '5 Euro Klassenkasse mitgeben'.",
            "- Betrifft etwas mehrere Kinder einzeln, mache je Person einen Eintrag.",
            "Antworte ausschließlich mit JSON in genau dieser Form, ohne weiteren Text:",
            '{"zusammenfassung": "ein Satz", "vorschlaege": [{"typ": "termin", "titel": "", "person": "", '
            '"start": "", "ende": "", "ganztaegig": false, "ort": "", "einpacken": [], "erinnerung": null, '
            '"notiz": ""}, {"typ": "aufgabe", "titel": "", "person": "", "faellig": "", "notiz": ""}]}',
        ]
        if titel:
            teile.append("Bekannte Titel aus dem Kalender. Gibt es dieselbe Art von Termin schon, übernimm genau diese Schreibweise: "
                         + "; ".join(titel))
        if text:
            teile.append("Inhalt:\n" + text[:15000])
        return "\n".join(teile)

    @staticmethod
    def parse_json(text):
        if isinstance(text, dict):
            return text
        m = re.search(r"\{.*\}", str(text), re.S)
        if not m:
            raise ValueError("Keine JSON-Antwort erhalten")
        return json.loads(m.group(0))

    async def auswerten(self, quelle, media_ids=None, text=None, datei=None):
        """Wertet aus und gibt (Anzahl Vorschläge, Zusammenfassung) zurück; bei Fehler (-1, Meldung)."""
        async with self.lock:
            titel = await self.bekannte_titel()
            data = {
                "entity_id": self.opt.get("ki_entity"),
                "task_name": "Familien-Assistent",
                "instructions": self.prompt(quelle, text, titel),
            }
            if media_ids:
                data["attachments"] = [{"media_content_id": mid, "media_content_type": mt} for mid, mt in media_ids]
            try:
                res = await self.service("ai_task", "generate_data", data, response=True)
                payload = res.get("service_response", res) if isinstance(res, dict) else res
                result = self.parse_json(payload.get("data") if isinstance(payload, dict) else payload)
            except Exception as err:
                self.error(f"Auswertung fehlgeschlagen ({quelle}): {err}")
                await self.publish_status()
                return -1, str(err)[:200]
            vorschlaege = result.get("vorschlaege") or []
            n = 0
            for v in vorschlaege:
                try:
                    await self.ablegen(v, quelle, datei, result.get("zusammenfassung"))
                    n += 1
                except Exception as err:
                    self.error(f"Vorschlag nicht abgelegt: {err}")
            month = dt.date.today().strftime("%Y-%m")
            self.status.setdefault("monate", {})[month] = self.status.get("monate", {}).get(month, 0) + 1
            self.status["vorschlaege"] = self.status.get("vorschlaege", 0) + n
            zus = (result.get("zusammenfassung") or "").strip()[:200]
            jetzt = dt.datetime.now().isoformat(timespec="seconds")
            self.status["letzte_auswertung"] = jetzt
            self.status["letztes_ergebnis"] = {"zeit": jetzt, "quelle": quelle[:120], "anzahl": n, "zusammenfassung": zus}
            self.ok()
            await self.publish_status()
            if self.opt.get("benachrichtigung"):
                if n:
                    title = "Neue Vorschläge vom Assistenten"
                    msg = f"{n} Vorschlag{'' if n == 1 else 'e'} aus {quelle}. Bitte in der App unter „Assistent“ prüfen."
                else:
                    title = "Assistent: nichts gefunden"
                    msg = f"Gelesen: {zus or quelle} – kein Termin und keine Aufgabe gefunden."
                try:
                    script = self.opt["benachrichtigung"].split(".", 1)[-1]
                    await self.service("script", script, {"title": title, "message": msg})
                except Exception as err:
                    log.warning("Benachrichtigung fehlgeschlagen: %s", err)
            log.info("%s: %d Vorschläge", quelle, n)
            return n, zus

    async def ablegen(self, v, quelle, datei, zusammenfassung):
        typ = (v.get("typ") or "termin").lower()
        titel = (v.get("titel") or "Ohne Titel").strip()
        person = (v.get("person") or "Familie").strip()
        if typ == "aufgabe":
            when = v.get("faellig") or ""
            summary = f"Aufgabe: {titel}" + (f" (bis {when})" if when else "")
        else:
            when = (v.get("start") or "").replace("T", " ")
            summary = f"Termin: {titel}" + (f" ({when})" if when else "")
        if person and person != "Familie":
            summary = f"{person} · {summary}"
        entry = dict(v)
        entry.update({"v": 1, "typ": typ, "titel": titel, "person": person, "quelle": quelle,
                      "datei": datei, "zusammenfassung": zusammenfassung,
                      "eingang": dt.datetime.now().isoformat(timespec="seconds")})
        await self.service("todo", "add_item", {
            "entity_id": self.opt.get("vorschlaege_liste"),
            "item": summary[:250],
            "description": json.dumps(entry, ensure_ascii=False),
        })

    # ---------- Dateien ----------
    def save_file(self, raw, filename, mime):
        sub = self.opt.get("ablage", "familienordner/eingang").strip("/")
        folder = MEDIA_ROOT / sub / dt.date.today().strftime("%Y-%m")
        folder.mkdir(parents=True, exist_ok=True)
        stem = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(filename or "dokument").stem)[:40] or "dokument"
        ext = {"application/pdf": ".pdf", "image/png": ".png", "image/webp": ".webp", "image/heic": ".heic",
               "image/gif": ".gif"}.get(mime, ".jpg")
        name = f"{dt.datetime.now():%Y%m%d-%H%M%S}-{stem}-{uuid.uuid4().hex[:6]}{ext}"
        path = folder / name
        path.write_bytes(raw)
        rel = path.relative_to(MEDIA_ROOT)
        return f"media-source://media_source/local/{rel.as_posix()}", str(rel)

    # ---------- Postfach ----------
    def fetch_mails(self):
        o = self.opt
        allowed = {a.strip().lower() for a in o.get("absender", []) if a.strip()}
        out = []
        box = imaplib.IMAP4_SSL(o.get("imap_server", "imap.gmail.com"), timeout=60)
        try:
            box.login(o["imap_benutzer"], o["imap_passwort"])
            box.select("INBOX")
            typ, data = box.search(None, "UNSEEN")
            for num in (data[0].split() if data and data[0] else [])[:20]:
                typ, msg_data = box.fetch(num, "(RFC822)")
                msg = email.message_from_bytes(msg_data[0][1])
                sender = email.utils.parseaddr(msg.get("From", ""))[1].lower()
                subject = str(email.header.make_header(email.header.decode_header(msg.get("Subject", ""))))
                if sender not in allowed:
                    log.info("Mail von unbekanntem Absender ignoriert")
                    box.store(num, "+FLAGS", "\\Seen")
                    continue
                text, html_text, files = "", "", []
                for part in msg.walk():
                    ctype = part.get_content_type()
                    disp = (part.get("Content-Disposition") or "").lower()
                    if ctype in ALLOWED_TYPES:
                        payload = part.get_payload(decode=True)
                        if payload and len(payload) <= MAX_BYTES:
                            files.append((payload, part.get_filename() or "anhang", ctype))
                    elif ctype == "text/plain" and "attachment" not in disp and not text:
                        payload = part.get_payload(decode=True) or b""
                        text = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
                    elif ctype == "text/html" and "attachment" not in disp and not html_text:
                        payload = part.get_payload(decode=True) or b""
                        html_text = html_to_text(payload.decode(part.get_content_charset() or "utf-8", errors="replace"))
                if not text.strip():
                    text = html_text
                log.info("Mail von %s: %d Zeichen Text, %d Anhänge", sender, len(text), len(files))
                out.append({"sender": sender, "subject": subject, "text": text, "files": files})
                box.store(num, "+FLAGS", "\\Seen")
        finally:
            try:
                box.logout()
            except Exception:
                pass
        return out

    async def mail_loop(self):
        while True:
            o = self.opt
            if o.get("imap_benutzer") and o.get("imap_passwort"):
                try:
                    mails = await asyncio.get_running_loop().run_in_executor(None, self.fetch_mails)
                    self.status["letzter_abruf"] = dt.datetime.now().isoformat(timespec="seconds")
                    save_status(self.status)
                    await self.publish_status()
                    for m in mails:
                        quelle = f"Mail von {m['sender']}: {m['subject']}"[:200]
                        media = []
                        datei = None
                        for raw, fname, mime in m["files"][:5]:
                            mid, rel = self.save_file(raw, fname, mime)
                            media.append((mid, mime))
                            datei = datei or rel
                        await self.auswerten(quelle, media or None, text=f"Betreff: {m['subject']}\n{m['text']}", datei=datei)
                except Exception as err:
                    self.error(f"Postfach: {err}")
                    await self.publish_status()
            await asyncio.sleep(max(1, int(o.get("abruf_minuten", 5))) * 60)

    # ---------- Web (nur über Ingress erreichbar) ----------
    @web.middleware
    async def only_ingress(self, request, handler):
        if request.remote not in (INGRESS_IP, "127.0.0.1"):
            return web.Response(status=403, text="Nur über Home Assistant erreichbar")
        return await handler(request)

    async def handle_index(self, request):
        st = self.status
        html = f"""<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Familien-Assistent</title><body style="font-family:system-ui;margin:24px;max-width:640px">
<h2>Familien-Assistent {VERSION}</h2>
<p>Postfach: {'eingerichtet' if self.opt.get('imap_benutzer') and self.opt.get('imap_passwort') else 'noch nicht eingerichtet'}<br>
Letzter Abruf: {st.get('letzter_abruf') or '–'}<br>Letzte Auswertung: {st.get('letzte_auswertung') or '–'}<br>
Letzter Fehler: {st.get('letzter_fehler') or '–'}</p>
<p>Dokumente hochladen und Vorschläge prüfen geht in der Familien-App unter „Assistent“.</p></body></html>"""
        return web.Response(text=html, content_type="text/html")

    async def handle_status(self, request):
        return web.json_response({"version": VERSION, **{k: v for k, v in self.status.items() if k != "monate"}})

    async def handle_upload(self, request):
        reader = await request.multipart()
        raw, fname, mime, notiz = None, "upload", "", ""
        while True:
            part = await reader.next()
            if part is None:
                break
            if part.name == "datei":
                fname = part.filename or "upload"
                mime = (part.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                buf = bytearray()
                while True:
                    chunk = await part.read_chunk()
                    if not chunk:
                        break
                    buf.extend(chunk)
                    if len(buf) > MAX_BYTES:
                        return web.json_response({"ok": False, "fehler": "Datei zu groß (max. 20 MB)"}, status=413)
                raw = bytes(buf)
            elif part.name == "notiz":
                notiz = (await part.text())[:500]
        if not raw:
            return web.json_response({"ok": False, "fehler": "Keine Datei"}, status=400)
        if mime not in ALLOWED_TYPES:
            return web.json_response({"ok": False, "fehler": "Nur Fotos und PDFs"}, status=415)
        user = request.headers.get("X-Remote-User-Display-Name") or request.headers.get("X-Remote-User-Name") or "App"
        mid, rel = self.save_file(raw, fname, mime)
        quelle = f"Upload von {user}: {fname}"[:200]
        asyncio.create_task(self.auswerten(quelle, [(mid, mime)], text=notiz or None, datei=rel))
        return web.json_response({"ok": True, "datei": rel})

    async def handle_text(self, request):
        try:
            body = await request.json()
        except Exception:
            body = {}
        text = str(body.get("text") or "").strip()[:4000]
        if not text:
            return web.json_response({"ok": False, "fehler": "Kein Text"}, status=400)
        user = request.headers.get("X-Remote-User-Display-Name") or request.headers.get("X-Remote-User-Name") or "App"
        n, zus = await self.auswerten(f"Eingabe von {user}"[:200], None, text=text)
        if n < 0:
            return web.json_response({"ok": False, "fehler": "Auswertung fehlgeschlagen: " + zus}, status=502)
        return web.json_response({"ok": True, "anzahl": n, "zusammenfassung": zus})

    async def run(self):
        self.session = ClientSession(timeout=ClientTimeout(total=180))
        await self.publish_status()
        app = web.Application(middlewares=[self.only_ingress], client_max_size=MAX_BYTES + 1024 * 1024)
        app.router.add_get("/", self.handle_index)
        app.router.add_get("/status", self.handle_status)
        app.router.add_post("/upload", self.handle_upload)
        app.router.add_post("/text", self.handle_text)
        runner = web.AppRunner(app)
        await runner.setup()
        await web.TCPSite(runner, "0.0.0.0", 8099).start()
        log.info("Familien-Assistent %s läuft", VERSION)
        await self.mail_loop()


if __name__ == "__main__":
    asyncio.run(Assistent().run())
