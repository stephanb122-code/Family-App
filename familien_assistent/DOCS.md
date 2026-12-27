# Familien-Assistent

Nimmt Fotos und PDFs aus der Familien-App sowie Mails an das Postfach des
Assistenten an, lässt sie von Claude (AI-Task in Home Assistant) auswerten und
legt Vorschläge in der To-do-Liste „Assistent Vorschläge“ ab. Eingetragen wird
erst, wenn jemand in der App auf „Übernehmen“ tippt.

## Einstellungen

- **absender**: Mail-Adressen, deren Mails angenommen werden (alle anderen werden ignoriert)
- **imap_benutzer / imap_passwort**: Postfach des Assistenten (bei Gmail ein App-Passwort)
- **ki_entity**: die AI-Task-Entität von Claude
- **personen**: `Name=calendar.entität` je Person, z. B. `Familie=calendar.familie`
- **ablage**: Ordner unter `/media` für die Originale
- **stt_entity** (optional): Spracherkennung, Standard `stt.home_assistant_cloud`

## Verlauf und Originale

Der Chatverlauf der Familie liegt im Datenordner der App und wird nach 90 Tagen gelöscht.
Originale (Fotos, PDFs, Mail-Anhänge) bleiben ein Jahr in der Ablage und werden dann gelöscht.


## Änderungen

- **0.2.0:** Getippter oder diktierter Text aus der App; Push auch, wenn nichts gefunden wurde; einheitliche Titel (orientiert sich an den vorhandenen Kalendereinträgen)
- **0.2.1:** Mails, die nur als HTML kommen (z. B. von GMX), werden jetzt auch gelesen
- **0.2.2:** Mehrtägige Termine (z. B. Urlaub) als ein Eintrag von bis
- **0.3.0:** Gemeinsamer Chatverlauf (90 Tage), Nachfragen mit Bezug auf den Verlauf, Rückfragen, regelmäßige Termine, Quelle an jedem Vorschlag, Originale ein Jahr, Spracheingabe über die Spracherkennung von Home Assistant
- **0.3.1:** Links in einer Nachricht werden selbst abgerufen (Webseiten als Text, PDFs und Bilder als Datei); nur öffentliche Adressen
- **0.4.0:** Stundenpläne erkennen (Foto/PDF im Chat): Wochenplan als Vorschlag, Klingelzeiten und A/B-Woche werden gemerkt
- **0.4.1:** Stundenpläne kompakter auswerten (große Pläne passen in eine Antwort), Essen/Freizeit werden weggelassen
- **0.4.2:** Stundenplan noch kompakter (ein Text je Wochentag), damit auch große A/B-Pläne passen
- **0.10.1:** Wieder vergebene Sendungsnummern: Abgleich nur mit laufenden Sendungen; endgültig zugestellt erst nach 5 Abfragen in Folge, danach keine Abfrage mehr
- **0.10.0:** Sendungsstatus alle 30 Minuten über die öffentliche Sendungsverfolgung (DHL, DPD, GLS, Hermes); Optionen `plz` und `tracking_minuten`; Link aus der Mail
- **0.9.0:** Pakete 6 Monate aufbewahren, Zustellort erkennen, von Hand weitergeleitete Mails nachholen, Weiterleitungen aus dem Spam-Ordner holen
- **0.8.0:** Paketregister aus weitergeleiteten Versandmails (GMX), ohne Doppelte, Push bei „heute“, „abholbereit“ und „zugestellt“; Endpunkt `/pakete`
- **0.7.0:** Nanny-Termine nur mit Namen aus der Option `nannys`, sonst Rückfrage
- **0.6.1:** Ort und Bundesland als Einstellung (`ort`, `bundesland`) statt fest im Code
- **0.5.0:** Neue Vorschläge „krank“ (Kind krank melden) und „absage“ (bestehende Termine im Zeitraum finden und einzeln absagen)
- **0.4.3:** Übernommene Stundenpläne werden nicht mehr als „ersetzt“ markiert
