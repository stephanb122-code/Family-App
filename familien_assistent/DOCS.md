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


## Änderungen

- **0.2.0:** Getippter oder diktierter Text aus der App; Push auch, wenn nichts gefunden wurde; einheitliche Titel (orientiert sich an den vorhandenen Kalendereinträgen)
- **0.2.1:** Mails, die nur als HTML kommen (z. B. von GMX), werden jetzt auch gelesen
- **0.2.2:** Mehrtägige Termine (z. B. Urlaub) als ein Eintrag von bis
