# RealTM Render Studio

**Minecraft-Thumbnails und 3D-Posen lokal im Browser rendern — ohne Cloud, ohne Upload.**

[![CI](https://github.com/saftman/mcrender/actions/workflows/ci.yml/badge.svg)](https://github.com/saftman/mcrender/actions/workflows/ci.yml)
![Plattform](https://img.shields.io/badge/Plattform-Windows%20x64-3a7bd5)
![Lizenz](https://img.shields.io/badge/Lizenz-GPL--3.0--or--later-2f8f5b)
![Node](https://img.shields.io/badge/Node.js-20%2B-43853d)

![Studio-Übersicht](docs/screens/studio-uebersicht.png)

## Download

[**Windows-Paket herunterladen**](https://github.com/saftman/mcrender/releases/latest) · Windows x64 · GPL-3.0-or-later

ZIP entpacken und **RealTM Render Studio.exe** starten. Das Paket bringt seine
eigene Node.js-Laufzeit mit. Die EXE ist nicht signiert, Windows SmartScreen
fragt deshalb beim ersten Start nach.

## Was es kann

| | |
|---|---|
| **Posen und Szenen** | 35 Posen, 14 Kamerawinkel, 9 Lichtsetups, mehrere Figuren und freie Items auf einer Bühne. |
| **Thumbnail-Studio** | Ebenen, Text, eigene Bilder und 3D-Aufnahmen zu einem 1920 × 1080 PNG kombinieren. |
| **Creator-Vorlagen** | BastiGHG-Layouts (Alle Drops, Spielerquiz, 0 vs. 48 Stunden), 5 Basti-Specials im Basti-Modus und 6 BastiGHG-3D-Presets. |
| **Kino-FX & Welten** | 8 lokale Kulissen (inkl. Gefängnis & Nachtstadt), Strahlen, Nebel, Partikel, Lens Flare, Tint, Vignette, Bloom und Kontrast. |
| **Minecraft-Assets** | Item-, Rüstungs- und Blocktexturen kommen zur Laufzeit aus der lokalen Java-Installation. |
| **Lokal** | Kein Konto, kein Server, kein Upload. Nur der optionale Skin-Lookup nutzt Internet. |

## Screenshots

| Studio · Live & Render | Thumbnail-Studio · Kino-FX |
|---|---|
| ![Studio-Übersicht](docs/screens/studio-uebersicht.png) | ![Thumbnail-Studio](docs/screens/thumbnail-studio.png) |

| Gefängnis · Ausbruch (Kino-FX) | Basti-Modus · Specials |
|---|---|
| ![Gefängnis · Ausbruch](docs/screens/thumbnail-gefaengnis.png) | ![Basti-Modus](docs/screens/thumbnail-basti-mode.png) |

| Creator-Vorlagen (BastiGHG) | Vorlage · Vergleich |
|---|---|
| ![Creator-Vorlagen](docs/screens/creator-vorlagen.png) | ![Vergleichsvorlage](docs/screens/vorlage-vergleich.png) |

| Welt · Nether | Welt · Eisberge |
|---|---|
| ![Nether](docs/screens/welt-nether.png) | ![Eisberge](docs/screens/welt-eisberge.png) |

Weitere Welten: [Wald](docs/screens/welt-wald.png), [End](docs/screens/welt-end.png),
[Diamantmine](docs/screens/welt-diamantmine.png), [Skyblock](docs/screens/welt-skyblock.png).
Weitere Ansichten: [BastiGHG Hero-Render](docs/screens/studio-hero-render.png), [Spielerquiz](docs/screens/vorlage-quiz.png), [Item-Ring](docs/screens/vorlage-itemring.png).

## Start

Für eine reguläre Windows-Installation **RealTM Render Studio Setup** starten und Deutsch oder Englisch wählen. Das Setup installiert das Studio für den aktuellen Benutzer, legt einen Startmenü-Eintrag an und bietet eine Desktop-Verknüpfung. Setup, Startmenü, Desktop und die installierte EXE tragen das RealTM-App-Icon. Die Installersprache dient als Vorgabe. Die Sprache kannst du später unter **Einstellungen** ändern. Einige Detailregler und Vorlagennamen bleiben auf Deutsch.

Im Windows-Paket das komplette ZIP entpacken und **RealTM Render Studio.exe** doppelklicken. Der Rust-Launcher startet den lokalen Server unter 127.0.0.1:47832 und öffnet das Studio im eigenen App-Fenster von Edge oder Chrome. Als Rückfall dient der Standardbrowser. Bei weiteren Starts verwendet er den laufenden Server derselben Version. Ist der Wunschport durch eine ältere Studio-Version oder einen anderen lokalen Dienst belegt, weicht der Launcher automatisch auf den nächsten freien Port aus. Die EXE braucht die übrigen Dateien im Ordner. Der Server bleibt nach dem Schließen des Fensters lokal aktiv.

Lokale Speicherung hängt von Browserprofil und Adresse ab. Für den Umzug vom Entwicklungsserver auf Port 47831 im Projektmenü **Projektdatei speichern** und im App-Fenster **Projekt öffnen** wählen. Eigene Posen separat exportieren. Auch frühere RealTM-JSON-Dateien können geladen werden.

| Datei | Inhalt |
|---|---|
| .rrender | Aktuelle 3D-Szene inklusive übernommenem Thumbnail, Skins und eingebetteten Bildern |
| .rrlayout | Wiederverwendbare Thumbnail-Vorlage |
| .rrpose | Eigene Posen |

Die drei Formate sind komprimiert und prüfen beim Import die Datenintegrität. Die enthaltenen Daten sind nicht verschlüsselt. Die Obergrenzen für entpackte Daten liegen bei rund 512 MiB für Projekte und 256 MiB für Layouts und Posen.

### Alternativer Start

Doppelklick auf `Studio starten.cmd` oder `npm start` und im Browser [127.0.0.1:47831](http://127.0.0.1:47831/) öffnen. Das Windows-x64-Paket enthält die lokale Node.js-Laufzeit. Quellcode-Checkouts verwenden ein installiertes Node.js. Die App rendert in einem WebGL-2-fähigen Browser. Nur der optionale Abruf neuer Minecraft-Skins per Username nutzt Internet.

## Bedienung

**Strg+S** speichert in die verknüpfte .rrender-Datei. Beim ersten Druck fragt der Dateidialog nach dem Ziel. **Strg+Umschalt+S** öffnet einen neuen Speicherdialog. Unterstützt die Browser-Engine keinen Dateidialog, lädt das Studio die Projektdatei herunter. Änderungen bleiben auch im lokalen Wiederherstellungsspeicher. Eine verknüpfte Datei wird alle drei Minuten aktualisiert, solange sie für Schreibzugriffe freigegeben ist.

Im Auswahlwerkzeug öffnet ein Klick auf ein Körperteil den Rotationsgizmo. Ein Doppelklick auf den Oberkörper wechselt zwischen Oberkörper und Wurzel.

Oben zwischen **Basic** für den schnellen Einstieg und **Pro** für alle Regler umschalten. Pro ist voreingestellt. Der Wechsel erhält deine Szene. Das Zahnrad öffnet die Einstellungen für Studio, Polar oder Iris, Bedienhinweise, automatisches Ausrüsten bei Posenwechsel und neun Hotkeys. Änderungen bleiben im Browserprofil gespeichert.

Mit **Strg+C** und **Strg+V** duplizierst du die gewählte Figur oder ein freies Item. **Entf** entfernt die Auswahl, **Strg+Z** macht das rückgängig. In Eingabefeldern bleibt die normale Textbearbeitung aktiv.

## Thumbnail-Studio (Beta)

Unter **Spieler-Skins** kannst du Java-Namen direkt in der Vorlage einsetzen. Die Hauptfigur und die weiteren Rollen behalten die Positionen und Posen der Vorlage. Ihre Skins werden im übernommenen Projekt eingebettet und lassen sich später ohne erneuten Abruf öffnen. Über **×** stellst du den ursprünglichen Skin der Rolle wieder her. Eine **Aufnahme für diese Ebene** speichert deinen eigenen gerenderten Szenenausschnitt mit der Ebene.

1. Im Zahnrad **Beta-Modus** aktivieren und mit **Fertig** schließen. Neben dem Render-Modus erscheint **Thumbnail-Modus**.
2. Der Editor rendert deine komplette Szene mit der gespeicherten Render-Kamera als transparenten Freisteller im Format 16∶9. Für die Flugkamera zuerst den Ausschnitt übernehmen.
3. Einen Creator und ein Layout auswählen oder mit **Clean** beginnen. Vorlagen ersetzen das bisherige Layout. Rückgängig ist innerhalb des Editors möglich. Fehlen lokale Blocktexturen, verwendet das Studio den Farbverlauf, und der PNG-Export bleibt verfügbar.
4. Text, Szene oder eigene PNG-, JPEG- und WebP-Bilder hinzufügen. Auf der Fläche ziehen, rechts die Ebene auswählen, Größe, Drehung und Deckkraft anpassen. Mit den Pfeilen änderst du die Reihenfolge. Für ein Hintergrundbild verschiebst du die Bildebene ganz nach hinten.
5. **Thumbnail-PNG** exportiert die Komposition in 1920 × 1080. **Übernehmen** oder Escape speichert das Layout im Projekt. **Verwerfen** schließt ohne Übernahme. Beim nächsten Öffnen wird jede Szenenebene aus der aktuellen 3D-Szene erneuert.

Mit **Layout speichern** und **Layout laden** kannst du eigene Vorlagen auf andere Projekte übertragen. Die .rrlayout-Datei enthält importierte Bilder und Texte. Die 3D-Szene kommt aus dem jeweiligen Zielprojekt. Die Beta besitzt einen eigenen Undo-Verlauf während der Bearbeitung. Der normale PNG-Export im Studio bleibt für transparente 3D-Renderings verfügbar.

### Creator-Vorlagen

Für **BastiGHG** stehen drei bearbeitbare Layouts (**Alle Drops**, **Spielerquiz**, **0 vs. 48 Stunden**) sowie sechs 3D-Presets zur Auswahl. Bei aktiviertem **Basti-Modus** in den Einstellungen erscheinen zusätzlich fünf **Basti-Specials** (100 Spieler, Crafting-Challenge, Hardcore-Herzen, Bossbar, Timer-Overlay), der Button **Basti-Stil anwenden** sowie eine Ein-Klick-Auswahl für den BastiGHG-Skin. Viele Layouts rendern automatisch eine Kopie deiner gewählten Figur mit passender Pose, Kamera, Beleuchtung und gegebenenfalls Ausrüstung. **Aktuelle 3D-Szene verwenden** wechselt zurück zum eigenen Szenenrender.

**Alle Drops** nutzt die erste sichtbare Figur, **Spielerquiz** die ersten fünf und **0 vs. 48 Stunden** die ersten beiden. Die Vorlagen erstellen eigene Porträts mit Outfits und Posen für diese Rollen. Fehlende Spieler werden durch Varianten von Aster ergänzt. Der Originalskin bleibt unverändert. **+ Szene** setzt zusätzlich den frei gestalteten Render ein.

Unter **Ebenen** kannst du Inventare, Mengen, Nummern, Banner, Text, Pultfarbe und den Pfeilverlauf anpassen. Die Schrift der Zeitbanner lässt sich wechseln. Der Item-Ring kann neu gemischt werden. Die acht Kulissen **Wald**, **Skyblock**, **Nether**, **Eisberge**, **End**, **Diamantmine**, **Nachtstadt** und **Gefängnis** werden lokal gerendert. Die Welten sind eigene Szenen und keine importierten Spielstände.

Die Blockkulissen und Item-Ebenen lesen ihre Originaltexturen zur Laufzeit aus einer lokal installierten Minecraft-Java-Version. Ein Spielstand ist dafür nicht nötig. Bei fehlenden Texturen bleiben die übrigen Ebenen editierbar. Beim Teilen eines Projekts mit anderen Minecraft-Versionen können sich Texturen unterscheiden.

Für eine Installation an einem eigenen Ort kann vor dem Start `REALTM_MINECRAFT_DIR` auf den Spielordner oder die konkrete Client-JAR gesetzt werden. Weitere lokal installierte Clients können fehlende Texturen ergänzen.

## Thumbnail rendern

1. Einen Minecraft-Java-Username eingeben und **Skin laden** auswählen. Das Studio lädt den öffentlichen Skin von Mojang und speichert ihn lokal. Mit dem Download-Symbol lässt sich die Skin-PNG auch separat speichern. Ein lokales PNG kann weiterhin importiert, ins Bild gezogen oder aus der Zwischenablage eingefügt werden.
2. In der Posenbibliothek eine Pose wählen. Einen Körperteil anklicken oder im Pose-Tab auswählen, um seine Drehung zu ändern. Beim Wechsel des Skins bleibt die Pose erhalten.
3. Die Kamera mit der Maus bewegen oder einen Winkel im Kamera-Tab auswählen. Bei Bedarf Licht und Freisteller unter **Look** ändern.
4. Über **PNG exportieren** die Pixelmaße wählen und herunterladen. Der Standard exportiert einen transparenten Hintergrund mit feinen, richtungsabhängigen Lichtkanten auf der Figur und einem weichen Schlagschatten. Die Kantenbreite bezieht sich auf 1080 Pixel Bildhöhe und skaliert mit. **Render-Einstellungen** bündeln Format, eigene Pixelmaße, Kantenglättung und Hintergrund. **Asset-PNG · transparent** exportiert Figur und Items unabhängig von der eingestellten Hintergrundfarbe immer als freigestelltes PNG.

Sichtbare Pixel im Skin-Außenlayer erzeugen ein räumliches Relief für Haare, Ärmel und andere Details. Transparente Bereiche bleiben frei. Die Render-Ansicht zeigt den fertigen Freisteller mit denselben Effekten und derselben Kantenglättung wie der Export. Standardmäßig wird mit 2× Supersampling gerendert.

Unter **Items** wählst du, ob ein Gegenstand an eine Figur oder frei in die Szene kommt. Griff-Position und Griff-Drehung beziehen sich auf das gewählte Körperteil. Freie Gegenstände lassen sich mit denselben Transformationswerkzeugen wie Figuren bewegen. Der Editor unterstützt lokale Minecraft-Items und eigene PNG-Sprites. Für PNG-Items mit mehr als 256 Pixeln Kantenlänge wird die Extrusionsgeometrie auf 256 Pixel reduziert. **Rüstung & Elytra** nutzt die Originaltexturen aus deiner lokalen Minecraft-Installation für Rüstung, eingeklappte oder ausgebreitete Elytra und den Verzauberungsglanz. Unter **Look** lassen sich Kontur, Kantenlicht und Schlagschatten gemeinsam über **Post-Processing** abschalten. Lichtquellen und Belichtung sind separat einstellbar.

Mit **Pose speichern** legst du eigene Posen mit Name und Kategorie in der lokalen Bibliothek ab. Über Stern, Import und Export verwaltest du Favoriten und .rrpose-Dateien. Ziehe Zahlenfelder mit gedrückter mittlerer Maustaste vertikal. Beim Posen bewegt sich das Gelenk direkt mit. Umschalt verfeinert die Schritte.

Unter **Look → Thumbnail-Presets** findest du sechs BastiGHG-Setups für Pose, Kamera und Licht (u. a. **BastiGHG · Hero**, **Seltene Drops**, **TNT-Challenge**, **Bossbar**, **Gefängnis-Ausbruch**). **BastiGHG · Hero** ist ein Creator-inspirierter Freisteller mit tiefer Kamera und sichtbarer Klinge. Dein Skin bleibt beim Anwenden erhalten. Die Hintergrundfarbe des Presets ist wählbar. Unter **Rüstung & Elytra** lässt sich der standardmäßig dezente Verzauberungsglanz individuell regeln.

**Strg+C** und **Strg+V** kopieren die gewählte Figur oder ein freies Szenenitem samt Eigenschaften und fügen die Kopie leicht versetzt ein. **Entf** entfernt die Auswahl. **Strg+Z** macht das rückgängig.

Im **Kamera**-Tab kann die Kamera umkreisen, fixiert sein oder als **Freie Flugkamera** dienen. Die 3D-Ansicht folgt der Blender-Belegung: Mittlere Maustaste dreht, Umschalt+Mittlere verschiebt, Strg+Mittlere zoomt. Das Mausrad zoomt, **Num 1/3/7** rasten Vorn, Rechts und Oben ein, **Strg+Num** zeigt die Gegenansicht, **Num .** passt die Szene ein und **Num 5** wechselt zwischen Perspektive und Orthografie. **Num 0** wechselt zwischen der freien Ansicht und der Export-Kamera, **Umschalt+Num 0** übernimmt den freien Ausschnitt als Export-Kamera. Beide Kameras sind getrennt: Die freie Ansicht dient nur zum Arbeiten, während **Render-Modus** und jeder PNG-Export immer die Export-Kamera verwenden. Das gilt auch im **Render-Modus**: Während der Kamerafahrt zeigt die Arbeitsfläche die Live-Ansicht und rendert danach die exakte Vorschau neu. Fliege mit WASD und Q/E. Halte die rechte Maustaste zum Umsehen. **Flugposition übernehmen** setzt in der Export-Kamera die geflogene Position; in der freien Ansicht übernimmt sie den Flug in die freie Kamera.

Mit **W** verschiebst du die Figur entlang der farbigen Achsen, mit **E** drehst du sie und mit **R** skalierst du sie. **B** schaltet zur Gelenkrotation, **Q** zur Auswahl und **F** passt die Kamera ein. Pfeiltasten bewegen die Figur auf X/Z, Bild auf und Bild ab auf Y. Umschalt vergrößert den Schritt. Im Look-Tab kannst du den Schlagschatten des Freistellers und die Schatten auf der Figur separat regeln.

Der Editor speichert das aktive Projekt im IndexedDB-Speicher des Browsers unter der lokalen Adresse. Über das Projektmenü lassen sich beliebig viele Projektdateien für spätere Sitzungen speichern und wieder öffnen. Die Auflösungswahl akzeptiert eigene Pixelmaße. Die maximale Ausgabe ergibt sich aus dem Browser-Canvas und dem verfügbaren Arbeitsspeicher. Große Bilder verwenden gekacheltes WebGL-Rendering.

## Umfang

35 mitgelieferte Einzelposen, 14 Kamerapresets, 11 Lichtpresets und PNG-Skins mit Classic- und Slim-Modell im Format 64×32, 64×64 oder entsprechend skaliert. Das Studio lädt die verfügbaren Item-Texturen aus einer lokal installierten Minecraft-Java-Client-JAR im offiziellen Launcher oder in Modrinth. Das Item-Modell erhält aus der Originaltextur eine extrudierte Geometrie. Item-Posen wählen Gegenstand, Hand und Griff automatisch. Mehrere Charaktere können einzeln positioniert, gedreht, skaliert und ausgeblendet werden.

## Entwicklung

```powershell
npm ci
npm run build
npx playwright install chromium
npm test
```

Stil, Tests und der Ablauf vor einer Veröffentlichung stehen in [CONTRIBUTING.md](CONTRIBUTING.md).
Drittanbieter und Quellen stehen in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) und [RESEARCH.md](RESEARCH.md).
Testergebnisse und Messbedingungen stehen in [QA.md](QA.md), die Versionshistorie in [CHANGELOG.md](CHANGELOG.md).

## Windows-Paket selbst bauen

Das optionale Setup baut `tools/package-installer.ps1` aus dem geprüften ZIP. Mit `-Compiler` kannst du den Pfad zu einem lokal verfügbaren Inno Setup Compiler angeben. `installer/smoke.ps1 -Installer <Setup-Pfad>` prüft beide Installationssprachen sowie Startmenü- und Desktop-Verknüpfung. Die GitHub-CI prüft Build und Browser-Tests. Ein manuell gestarteter CI-Lauf erzeugt zusätzlich das portable ZIP als Workflow-Artefakt.

Unter Windows x64 mit Rust Stable (MSVC), Visual Studio C++ Build Tools und Node.js nach dem Frontend-Build `node tools/package-windows.mjs` und dann `node tools/check-release.mjs` ausführen. Die Verpackung lädt die Node-Laufzeit und Lizenz online und prüft die SHA-256 der EXE. Anschließend schreibt sie das App-Icon in den Launcher. Das Icon lässt sich mit `python tools/make-icon.py` neu erzeugen; `installer/RealTM.iss` verwendet `installer/realtm.ico` für Setup und Verknüpfungen. Der Launcher in `launcher/` lässt sich mit `cargo build --manifest-path launcher/Cargo.toml --release --locked --offline` separat bauen.



