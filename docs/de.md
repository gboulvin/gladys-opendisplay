# OpenDisplay

OpenDisplay-E-Paper-Displays: Bilder senden und den Akkustand verfolgen, alles im lokalen Netz.

## Installation

Öffnen Sie in Gladys **Integrationen**, dann den Store für externe Integrationen, suchen Sie **OpenDisplay** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

OpenDisplay-Tags sprechen Bluetooth Low Energy, das der isolierte Container der Integration nicht erreichen kann. Sie werden von einer **Bridge** in Ihrem lokalen Netz per HTTP bereitgestellt (z. B. ein Bluetooth-Proxy in der Nähe der Tags). Im Tab **Konfiguration**:

- **Bridge-URL**: Adresse der Bridge (http oder https), dann speichern.
- **Aktualisierungsintervall**: wie oft die Akkus gelesen werden (mindestens 60 s, Standard 300 s).
- **Schwelle für schwachen Akku**: Wert, unter dem der Auslöser _Akku schwach_ auslöst (Standard 20 %).
- Schaltfläche **Bridge testen**: prüft die Adresse und zählt die Displays.

Die Bridge muss `GET /displays` mit einer JSON-Liste `[{ "id": "AA:BB:CC:DD:EE:01", "name": "Küche", "width": 296, "height": 128, "battery_percent": 80 }]` beantworten (nur `id` ist Pflicht) und `POST /displays/{id}/image` mit den PNG- oder JPEG-Bytes als Body und dem MIME-Typ als `Content-Type` akzeptieren.

## Verwendung

Starten Sie eine Suche im Tab **Erkennung**: Jedes Display wird zu einem Gerät mit der Funktion **Akku** (Prozent, mit Verlauf). Fügen Sie sie Ihren Dashboards hinzu.

## Szenen und Dashboards

- **Auslöser _Akku schwach_**: löst einmal aus, wenn ein Display unter die Schwelle fällt, und erst wieder, nachdem der Akku darüber lag. Variablen: Name des Displays und Akkustand.
- **Aktion _Bild an ein Display senden_**: lädt ein Bild (PNG, JPEG, BMP oder GIF, maximal 2 MB, http oder https) und sendet es an das gewählte Display. Ausgaben: `sent` und `error`.
- **Aktion _Displays aktualisieren_**: liest die Bridge sofort. Ausgaben: Anzahl der Displays und `error`.
- **Widget _E-Paper-Displays_**: Akkustand jedes Displays live, Bridge-Status und Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-opendisplay/issues).
