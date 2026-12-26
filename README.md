# Family App

Eigene, schlanke Oberfläche für Home Assistant – app-artig, passt sich dem Gerät an
(iOS-Stil auf iPhone/iPad, Material-Stil auf Android/Samsung), hell und dunkel.

Läuft ohne Build-Schritt und ohne Bibliotheken, auch in Safari 17 (iPad 6).
Der Code enthält keine persönlichen Daten: Räume, Lampen, Heizungen und Personen
kommen zur Laufzeit aus Home Assistant.

## Stand

**0.1.1 – Seite „Zuhause“** (auch als Karte `custom:family-app-card` für ein Panel-Dashboard)
- Licht je Raum (nach den Bereichen in HA), Tippen schaltet den ganzen Raum
- Lange drücken: Helligkeit für den ganzen Raum und jede Lampe einzeln (ab 0.2.0)
- Kachel „Einzelne Lampen“: alle Lampen nach Räumen (ab 0.2.0)
- Heizung je Raum mit + / −
- „Alles aus“ für alle Lampen
- Wer ist zu Hause, Außentemperatur

Die anderen Seiten (Heute, Woche, Assistent, Mehr) folgen.

**0.3.0 – Seite „Heute“**
- Termine von heute je Person aus den Kalendern, Filter je Person
- Familientermine, die mit einem Namen beginnen (z. B. „Lena Turnen“), erscheinen bei dieser Person
- Betreuung: Termine, die mit „Nanny“ beginnen, als eigene Karte, Farbe je Nanny
- Hinweise am Vortag, z. B. „Morgen Putzfrau · Bargeld bereitlegen“

**0.4.0 – Tagesansicht**
- Pfeile ‹ › und Wischen blättern tageweise, Knopf „Heute“ springt zurück
- Termine werden je Tag beim Blättern geladen

**0.5.0 – Seite „Woche“**
- Sieben Tage auf einen Blick, Pfeile für Wochen; ab Samstag startet sie mit der nächsten Woche
- Nannys farbig, „Nanny offen“ an Tagen ohne Betreuung (nicht an Feiertagen, nicht rückwirkend)
- „Zu klären“: fehlende Betreuung mit einem Tipp eintragen (Nanny wählen → Termin im Familienkalender) oder „Keine“ (0.5.1)

**0.6.0 – Seite „Mehr“ mit Taschengeld**
- Je Kind zwei Töpfe: „Bei den Eltern“ (abgehakte Wochen) und „Portemonnaie“ (Bargeld)
- Wochen abhaken, Auszahlen, Ausgabe, Geschenk, Korrektur; jede Buchung mit Datum, löschbar
- Buchungen liegen in HA-To-do-Listen (Integration „Lokale To-do-Listen“), eine je Kind

**0.7.0 – Modus-Schalter**
- Unter „Zuhause“: Schalter wie Urlaubsmodus und „Jemand ist da“, Hinweis bei „Niemand zu Hause“

**0.8.0 – Seite „Assistent“**
- Foto oder PDF hochladen (über den Dienst „Familien-Assistent“, auch ohne Adminrechte und unterwegs)
- Vorschläge prüfen: Übernehmen, Ändern, Verwerfen; Termine landen im Kalender der Person, Einpacken als Aufgabe am Vortag
- Liste „Familie Aufgaben“ zum Abhaken

**0.9.0 – Seite „System“ (nur Admins, unter „Mehr“)**
- Ampeln für KI-Assistent (Dienst, Postfach, Claude, Kostenschätzung), Verbindungen, Backups, Handys/Push/GPS, Automationen, Batterien, Updates
- Optional unter `system:` anpassbar: `cost_per_document`, `battery_exclude` (Regex), `ki_entity`, Backup-Sensoren

**0.9.1 – Hochladen auf Android repariert**
- Die Dateiauswahl liegt jetzt außerhalb der Karte und geht beim Neuzeichnen nicht mehr verloren
- Die App merkt sich die zuletzt offene Seite (15 Minuten), damit sie nach Kamera oder Dateiauswahl nicht auf die Startseite springt

**0.10.0 – Text und Diktat für den Assistenten**
- Eingabefeld „Was soll ich eintragen?“ auf der Seite „Assistent“ (tippen oder per Tastatur-Mikrofon diktieren)
- Hinweis, wenn der Assistent nichts zum Eintragen gefunden hat (dazu Dienst ab 0.2.0)

**0.10.1 – Mehrtägige Termine**
- Beim Ändern eines Vorschlags: Beginn- und Enddatum, Uhrzeiten nur wenn nicht ganztägig

**0.11.0 – Termine antippen**
- Heute und Woche: Ort, 🎒 und 📝 direkt in der Liste; Antippen zeigt alle Details (Ort mit Karten-Link)
- Eltern (Admins) können Einzeltermine ändern und löschen, bei Serien nur den einzelnen Termin löschen

**0.11.1 – Nicht erreichbare Lampen**
- Zimmer und Lampen bleiben sichtbar, wenn sie nicht erreichbar sind (z. B. Wandschalter aus), mit ⚠︎-Zeichen

**0.11.2 – Rückfragen in der App**
- Eigene Rückfrage-Fenster statt Browser-Dialogen (die werden in manchen App-Ansichten unterdrückt)
- Datumsfelder im Formular laufen auf schmalen Handys nicht mehr über den Rand

**0.12.0 – Zwischenablage**
- Knopf „📋 Einfügen“: Bild (z. B. Screenshot) oder Text aus der Zwischenablage an den Assistenten
- Bild lange ins Textfeld drücken → Einfügen: geht ebenfalls direkt an den Assistenten

**0.13.0 – Knopf „Bild“**
- „🖼️ Bild“ öffnet die Fotoauswahl (neueste Bilder und Screenshots zuerst), auf Android und iPhone
- 0.13.1: Knopf „Einfügen“ wieder entfernt – Text und Bilder lassen sich direkt ins Textfeld einfügen

**0.14.0 – Neue Seite „Zuhause“**
- Kopfzeile: Kreise „Wer ist da“ (Eltern immer, alle anderen nur, wenn sie da sind) und Schalter „Urlaub“ mit Rückfrage
- „Wer ist da“ zum Aufklappen: Eltern automatisch, Kinder, Nanny und Putzfrau schaltbar (auch am Tablet)
- Ankündigung „Es ist dunkel“, Szenen, Licht mit Helligkeitsbalken, Heizung zum Einklappen (im Sommer zu)
- Im Urlaubsmodus wird „Zuhause“ zur Seite „Urlaub“: Schalter, Status, Kameras, alle Räume und Thermostate kompakt
- Einstellungen unter `home:` optional: `persons`, `extras`, `scenes`, `cameras`, `simulation`, `visitor`, `vacation`

**0.15.0 – Assistent als Chat**
- Gemeinsamer Familienverlauf: unten Foto, Bild, Datei und Textfeld, oben die Antworten des Assistenten mit Vorschlägen
- Ein Rundknopf: Mikrofon bei leerem Feld (Spracheingabe über die Spracherkennung von Home Assistant), sonst Senden
- Übernommene und verworfene Vorschläge bleiben im Verlauf sichtbar, mit Namen
- Die Quelle steht in der Beschreibung jedes Termins und jeder Aufgabe, mit Link zum Original; im Termin-Fenster „Quelle ansehen“
- Tablet: rechts offene Vorschläge und Aufgaben
- Braucht den Familien-Assistenten ab 0.3.0
- 0.15.1: Eingabe auch bei kurzem Verlauf unten am Daumen
- 0.15.2: Links werden gelesen (Dienst 0.3.1), Vorschau beim Einfügen, am Computer kein Foto-Knopf
- 0.15.3: Hinweis „Es ist dunkel“ erst 30 Minuten vorher (`home.dark_hint_minutes`)

**0.16.0 – Neue Seite „Heute“**
- Kopf „Heute“/„Morgen“/Wochentag mit Datum klein, Personenfilter über die Kreise, Tagespfeile
- Wetter Vormittag/Nachmittag aus der Stundenvorhersage
- Mitgeben zum Abhaken (nicht gespeichert): „Einpacken:“ aus Terminen, Regeln `today.pack`, Erinnerungen `reminders`, Stundenplan
- Termine: ganztägige oben, dann nach Uhrzeit, mit Personenkreis und „Jetzt“-Linie; Klassenarbeiten markiert
- „+“ für neue Termine; Stundenplan-Kalender („Stundenplan <Name>“) erscheinen nicht als Termine, nur in Mitgeben; in Ferien und an Feiertagen nicht
- Wischen zum Tageswechsel nur noch bei klar waagerechter Bewegung
- 0.16.2: beim Laden „Lädt …“ statt kurz „keine Termine“
- 0.16.1: Seitenleiste auf iPad/Computer steht beim Scrollen fest

**0.17.0 – Stundenplan aus dem Chat**
- Foto/PDF eines Stundenplans im Assistenten → Stundenplan-Karte (Mo–Fr, Doppelstunden zusammengefasst, A/B-Wochen)
- „In Kalender übernehmen“ (nur Eltern): wöchentliche Serien im Kalender „Stundenplan <Name>“ bis zum Tag vor den Sommerferien; ein alter Plan endet am Tag davor
- Braucht den Familien-Assistenten ab 0.4.0 (merkt sich Klingelzeiten und A-Woche)

**0.23.1** – Kein Vorab-Hinweis mehr auf kommende Ferien; oben stehen nur Ferien/Urlaub, die in der angezeigten Woche tatsächlich sind.

**0.23.0 – Einstellungen in der App, Assistent: krank und absagen**
- „Mehr → Einstellungen“: Personen (Kürzel, Farbe, Kalender, Stundenplan), Nanny (Nannys, Farben, Stundensätze, Standardzeit, Tage, Abrechnung an/aus), Schule, Mitgeben-Regeln und Erinnerungen, Zuhause, Taschengeld, Allgemein. Für alle änderbar; gespeichert in der To-do-Liste `todo.familien_app_einstellungen` (Abschnitt = Eintrag, Werte als JSON „Pfad → Wert“), überschreibt die Karteneinstellungen (`settings_list` ändert die Liste).
- Assistent-Vorschläge „krank“ (wie „+ → Krank melden“) und „absage“ (einzelne Termine im Zeitraum löschen, Serie bleibt; Auswahl per Häkchen).

**0.21.0 – Kranktage**
- „+“ fragt: Termin oder Krank melden. Die Krankmeldung („<Name> krank“) kommt in den Kalender des Kindes.
- Danach Frage „Ändert sich etwas bei der Nanny?“ (bleibt so · früher ab … · keine Nanny).
- Aufgaben „<Name> in der Schule krankmelden (bis 8:30)“ mit Telefonnummer und „Entschuldigung für <Name> mitgeben“ (erscheint am ersten Schultag danach in „Mitgeben“).
- „Heute“: Karte „<Name> ist krank“ mit Anrufen/Erledigt; morgens „Noch krank?“. Stundenplan und Schulsachen fallen an Kranktagen weg, Termine zeigen „krank – absagen?“.
- Einstellungen: `school: {phone: "...", sick_deadline: "8:30"}`.

**0.20.1** – Handy: Kopfzeile von „Heute“ und „Woche“ bleibt einzeilig (kleinere Kreise, „Zurück zu heute“ unter dem Datum).

**0.20.0 – Familie als eigener Kreis, Mehrfachauswahl**
- Familie hat einen eigenen Kreis mit Symbol (auch bei Familienterminen in den Listen).
- Personenfilter auf „Heute“ und „Woche“: Alles anzeigen · Familie · Personen, mehrere gleichzeitig wählbar.
- Nanny-Termine, Ferien und Urlaub bleiben immer sichtbar; der Stundenplan erscheint, wenn genau ein Kind gewählt ist.

**0.19.1** – Handy: „Zur aktuellen Woche“ unter dem Datum statt neben den Pfeilen (Kopfzeile bricht nicht mehr um).

**0.19.0 – Neue Seite „Woche“**
- Tage als eigene Karten (heute farbig hervorgehoben), Datum kompakt: „Diese Woche“ · „21.–27. Dez · KW 52“.
- Personenfilter wie auf „Heute“; der Stundenplan erscheint nur, wenn genau ein Kind gewählt ist.
- Mehrtägige ganztägige Termine (Ferien, Urlaub) einmal oben als Hinweis, dazu die nächsten Ferien (bis 6 Wochen voraus).
- „Nanny offen · wählen“ direkt im Tag, nur für die nächsten 14 Tage; kein Kasten „Zu klären“ und kein roter Rand mehr.
- Im Querformat auf breiten Bildschirmen (Tablet quer): Zeitraster mit Zeile für ganztägige Termine und Betreuung.

**0.18.0 – Stundenplan nur in Schulzeiten**
- Beim Übernehmen „Gilt ab / bis“ wählen (bis = Tag vor den Sommerferien)
- Serien je Schulabschnitt: Ferien, unterrichtsfreie Tage und Feiertage des Bundeslands (`today.state`, ohne Angabe nur bundesweite Feiertage) bleiben frei
- „Neu eintragen“ auf einem übernommenen Stundenplan ersetzt die bisherigen Stundenplan-Serien

## Einstellungen

Alles Persönliche steht in der Konfiguration der Dashboard-Karte, nicht im Code:

```yaml
type: custom:family-app-card
start_page: heute
people:
  - { name: Familie, calendar: calendar.familie, color: "#34558b", family: true }
  - { name: Kind, calendar: calendar.kind, color: "#c2456b", color_dark: "#f08aa8" }
  - { name: Partner }            # ohne Kalender: wird am Namen erkannt, sobald es ihn gibt
nanny:
  prefix: Nanny
  colors: { Anna: "#5e4a9c" }
  days: [1, 2, 3, 4, 5]          # Wochentage mit Betreuung (1 = Montag)
  default_time: "13:00-18:00"    # Zeit beim Eintragen über „Nanny offen“
  none_label: Keine Nanny        # ganztägiger Termin: an diesem Tag keine Betreuung nötig
reminders:
  - { match: Putzfrau, text: Bargeld bereitlegen, icon: "💶" }
holidays: calendar.feiertage     # an Feiertagen keine Betreuung anmahnen
assistant:
  addon: <slug>_familien_assistent
  proposals: todo.assistent_vorschlage
  tasks: todo.familie_aufgaben
  link: https://<adresse>/familie-app/zuhause   # Adresse für den Link „Original“ in Terminen
allowance:
  start: 2027-W01                # erste Woche der Wochenliste (ISO-Woche)
  kids:
    - { name: Kind, list: todo.taschengeld_kind, amount: 3, color: "#1f8a7a" }
today:
  weather: weather.forecast_home     # sonst die erste Wetter-Entität
  pack:                            # Mitgeben-Regeln: Titel enthält … → mitgeben
    - { match: "schwimm", item: Schwimmsachen }
    - { match: "musik", person: Kind, item: Klavierbuch }
  # timetables: { Kind: calendar.stundenplan_kind }   # sonst Kalender namens „Stundenplan <Name>“
household_color: "#8a6a3a"     # Farbe für Haushaltstermine in der Woche
modes:                           # Schalter unter „Zuhause → Modus“
  - { entity: input_boolean.urlaubsmodus, name: Urlaubsmodus }
away_entity: input_boolean.niemand_zu_hause   # Hinweis „Niemand zu Hause“
```

## Einbau

1. Im Marketplace (früher HACS) dieses Repository als eigenes Repository vom Typ
   **Dashboard** hinzufügen und installieren.
2. In `configuration.yaml`:

   ```yaml
   panel_custom:
     - name: family-app-panel
       sidebar_title: Familie
       sidebar_icon: mdi:home-heart
       url_path: familie
       module_url: /hacsfiles/Family-App/family-app.js
       require_admin: false
   ```

3. Home Assistant neu starten. Die App ist dann unter `/familie` erreichbar.

## Farben

Alle Farben stehen zentral am Anfang von `dist/family-app.js` (`THEME_CSS`),
getrennt für hell und dunkel.
