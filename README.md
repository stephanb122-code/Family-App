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
