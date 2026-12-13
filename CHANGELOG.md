# Änderungen

Alle nennenswerten Änderungen an diesem Projekt stehen in dieser Datei.
Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
Versionierung nach [Semantic Versioning](https://semver.org/lang/de/).

## [0.2.1] – 2026-12-13

- Java-Skins für einzelne Thumbnail-Rollen, mit eingebetteten Skins und Szenenaufnahmen im Projekt.
- Anklickbare Ansichtsachsen und direkte Gelenkbearbeitung im Live-Editor. Freie Kamera und Exportkamera lassen sich separat bedienen; Num 0 wechselt, Umschalt+Num 0 übernimmt den freien Ausschnitt.
- Render-Einstellungen im Export-Popover und Asset-PNG mit garantiert transparentem Hintergrund.
- Eigene Windows-Icons für Setup, Startmenü, Desktop und Launcher. Das Setup bietet eine Desktop-Verknüpfung an.
- Der Launcher weicht belegten Ports aus, statt mit einer Fehlermeldung abzubrechen.
- Neun Ausrüstungsposen mit Handgriffen, feinere Beleuchtung für BastiGHG-Vorlagen und Korrekturen beim Kameraimport.
- Strg+S, Speichern unter und automatische Dateisicherung im Drei-Minuten-Takt. Doppelklick auf den Oberkörper wechselt zur Wurzel und zurück.
- Deutsch und Englisch für Einrichtung, Einstellungen und zentrale Arbeitsabläufe, mit auswählbarer Vorgabe im Windows-Setup.

## [0.2.0] – 2026-12-12

Erste öffentliche Fassung.

### Neu

- **Thumbnail-Studio** mit Ebenen für Text, Kunst, Bilder und 3D-Szenenaufnahmen.
  Export als PNG in 1920 × 1080, eigene Formate über das Studio.
- **Acht Hintergrundkulissen**: Wald, Skyblock, Nether, Eisberge, End,
  Diamantmine, Nachtstadt und Gefängnis. Alle werden lokal gerendert.
- **33 Creator-Vorlagen** für BastiGHG, AiroKun, Mino, Redish, Rappture, Wemmbu,
  sharkilz, Justerrorz, flamefrags, creditmc und Mugm_.
- **Kino-FX**: volumetrische Strahlen, Bodennebel, Partikel, Lens Flare, Tint,
  Klarheit, Vignette, Bloom und Kontrast, einzeln regelbar.
- **Direkte Canvas-Bearbeitung**: Ziehen, vier Skalier-Griffe, Dreh-Griff,
  Mausrad und Pfeiltasten (1 px, mit Umschalt 10 px).
- **Blender-Navigation**: Mittlere Maustaste dreht, Umschalt+Mittlere verschiebt,
  Strg+Mittlere zoomt, Num 1/3/7 rastet Vorder-, Seiten- und Draufsicht ein,
  Num 5 wechselt Perspektive und Orthografie. Die Vorschau bleibt auch im
  Render-Modus bedienbar und wird nach jeder Kamerafahrt neu gerendert.
- **3D-Bloom** mit einstellbarer Schwelle im Look-Tab.
- **Basti-Modus** mit eigenem Look, fünf Basti-Specials und Ein-Klick-Skin.
- **Text-Ebenen** mit Zeilenumbrüchen, 3D-Extrusion, eigener Tiefen- und
  Schattenfarbe.
- **Ebenen-Re-Render**: mehrere Kamerawinkel der 3D-Szene als getrennte Ebenen.

### Geändert

- Vite teilt Three.js, skinview3d und React in eigene Chunks, damit der
  Erstaufruf kleiner bleibt.
- Thumbnail-Vorlagen starten mit passender Atmosphäre statt mit neutralem
  Hintergrund.

### Technisch

- `Look` um `bloomThreshold` erweitert.
- Neue Formate `.rrender`, `.rrlayout` und `.rrpose` mit Prüfsumme beim Import.
- Playwright-Abdeckung für Atmosphäre, Ebenen-Effekte, Canvas-Griffe und die
  Gefängnis-Kulisse.

## [0.1.0] – 2026-11

Interne Vorschau: Skin-Import, Posenbibliothek, Kamera, Items, Rüstung und
transparenter PNG-Export.
