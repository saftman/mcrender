# Prüfung von RealTM Render Studio 0.2.1

## Funktionsprüfung

Der Produktionsbuild und die Playwright-Browser-Tests sind am 13. Dezember 2026 durchgelaufen. Geprüft wurden PNG- und Username-Skins, die erneute Skin-Auswahl aus dem lokalen Cache, das begrenzte 3D-Relief der Außenlayer, eigene Posen mit JSON-Import und .rrpose-Export, Mitteltasten-Ziehen mit Undo, handgebundene und freie Items, Original-Rüstung mit Verzauberungsglanz und Elytra, die getrennte freie Ansicht und Export-Kamera, 15 Creator-Presets für den 3D-Render, Kopieren und Einfügen von Szenenobjekten sowie transparente 720p- und 4K-Exporte. Bei gleicher Ausgabeauflösung wurde der Inhalt im Render-Modus mit dem exportierten PNG verglichen.

Minecraft Java 26.3 stellte auf dem Testrechner 219 Item-Einträge (davon 218 quadratische Icons), fünf Rüstungsmaterialien sowie Elytra und Verzauberungstextur bereit. Die verfügbaren Assets hängen von der jeweiligen Minecraft-Installation ab.

## Kino-FX, Basti-Modus und direkte Canvas-Bearbeitung

Die 0.2.0 ergänzt die Gefängnis-Welt, volumetrische Strahlen, Bodennebel, Partikel, Lens Flare, Tint, Klarheit, Vignette und Bloom im Thumbnail-Studio. Alle 33 Creator-Vorlagen tragen passende Lichtstimmungen und Figuren-Glow; die 3D-Basti-Presets liefern warmes Hauptlicht, Cyan-Randlicht und eine scharfe helle Kontur. Bei aktivem Basti-Modus erscheinen zusätzlich die Basti-Specials (100 Spieler, Crafting-Challenge, Hardcore-Herzen, Bossbar, Timer-Overlay) und der 1-Klick-Button zum Laden des BastiGHG-Skins.

Ausgewählte Ebenen lassen sich direkt auf der Arbeitsfläche verschieben, über Eck-Handles skalieren und über den blauen Griff drehen. Mausrad und Pfeiltasten (1 px, mit Umschalt 10 px) bleiben als Feintuning erhalten. Das Auswahl-Overlay liegt als HTML/SVG über dem Canvas und ist deshalb nie Teil des PNG-Exports. Text-Ebenen unterstützen Zeilenumbrüche, 3D-Extrusion, separate Schattenfarbe und Schattenstärke. Über „Szene neu rendern“ bzw. „Aufnahme für diese Ebene“ lassen sich mehrere Kamerawinkel als eigene Ebenen kombinieren.

Die neuen Playwright-Prüfungen in `tests/thumbnail-fx.spec.ts` decken Nebel, Partikel, Bloom, Vignette, Tint, Klarheit, Lens Flare, Strahlenfarbe, Ebenen-Leuchten, Spiegeln, Mischmodus, Textschatten, Canvas-Handles und die Gefängnis-Kulisse ab.

## 3D-Navigation im Render-Modus

Die 3D-Ansicht folgt der Blender-Belegung: Mittlere Maustaste dreht, Umschalt+Mittlere verschiebt, Strg+Mittlere zoomt. Das Mausrad zoomt, Num 1/3/7 rasten Vorder-, Seiten- und Draufsicht ein, Strg+Num zeigt die Gegenansicht, Num . passt die Szene ein und Num 5 wechselt zwischen Perspektive und Orthografie. Num 0 wechselt zwischen freier Ansicht und Export-Kamera, Umschalt+Num 0 übernimmt den freien Ausschnitt. Im Render-Modus bleibt die Arbeitsfläche bedienbar: Während der Kamerafahrt zeigt sie die Live-Ansicht, danach wird die exakte PNG-Vorschau neu erzeugt. `tests/studio.spec.ts` prüft die Trennung beider Kameras, den Hotkey-Wechsel, die Übernahme, die Pixelgleichheit von Vorschau und Export sowie die Navigation und die eingerasteten Ansichten.

Der Export-Dialog bündelt die Render-Einstellungen und bietet neben dem normalen PNG ein Asset-PNG an. Das Asset-PNG ignoriert die eingestellte Hintergrundfarbe und wird immer mit transparentem Hintergrund gerendert; die Playwright-Prüfung kontrolliert Maße, Dateinamen und Alpha-Wert.

Der Einstellungstest prüft Basic/Pro, Designwechsel, doppelte Tastenbelegungen und lokale Speicherung nach einem Neuladen. Die separaten Chromium-Tests `node tools/check-skin-uv.mjs` und `node tools/check-project-load.mjs` prüfen die Basispixel und Ärmel von Aster sowie acht ungültige Projektdaten und gültige Presets.

Der Windows-Test `node tools/check-release.mjs` prüft das entpackte Archiv mit der enthaltenen Rust-EXE im Modus `--check`, einschließlich Start, Wiederverwendung des Servers und ungültigem Port. Belegte Ports werden dabei übersprungen, statt den Start abzubrechen. Die Browser-Zuordnung von Windows und SmartScreen auf fremden Rechnern sind davon ausgenommen.

## Windows-Setup, Icon und Verknüpfungen

`installer/smoke.ps1` installiert das Setup stumm in einem temporären Ordner und prüft Startmenü- sowie Desktop-Verknüpfung, das installierte Icon, den Sprachmarker, den Launcher und die vollständige Deinstallation. Das App-Icon wird von `tools/make-icon.py` erzeugt, beim Verpacken in die Launcher-EXE geschrieben und vom Setup für Setup-Datei, Startmenü, Desktop und Deinstallationsanzeige verwendet.

## Dateiformate und Thumbnail-Beta

RC 2 enthält 33 Thumbnail-Kompositionen und 33 zugehörige 3D-Presets. Die Creator-Prüfung rendert jeden Eintrag im Editor und erzeugt einen Vorschaubogen. Eine getrennte Prüfung wendet alle 33 3D-Presets an und dekodiert die resultierenden Render-Vorschauen. Die temporären Creator-Renderings verändern das aktuelle Projekt nicht.

`node tools/check-project-file.mjs` prüft das komprimierte .rrender-Format mit Prüfsummen, ältere JSON-Projekte, UTF-8 über mehrere Blöcke und 13 beschädigte Dateien. Im Editor werden PNG-Ausgabe, Drag-and-drop, Layoutdateien und Projekt-Restore geprüft. Der Weltentest rendert sechs Hintergründe, der Creator-Test alle drei Referenzlayouts. Für diese Tests ist eine Minecraft-Java-Installation nötig. Im Testlauf wurde der lokale Produktionsserver auf Port 47832 genutzt. Die Bildähnlichkeit wurde visuell anhand der Nutzerreferenzen beurteilt, ohne Behauptung einer pixelgenauen Übereinstimmung.

## Leistung auf dem Ziel-PC

RTX 4060 über ANGLE/D3D11 mit 4× MSAA im Live-Canvas, Intel Core i5-12400F, 32 GiB RAM. Chrome 159.0.8154.58, Viewport 1440 × 900. Der Benchmark nutzte aufgestellte Figuren mit Aster-Skin und die Standardbeleuchtung. Für die Interaktionsmessung wurden Kamerabewegungen ausgelöst und Renderzyklen per Browser-Frame-Zeit gemessen. Die Frame-Rate war durch das beobachtete 180-Hz-Intervall begrenzt. Die Exportzeiten enthalten Rendern, 2× Supersampling, Alpha-Komposition, PNG-Kodierung und den Download im Browser.

| Figuren | Vorschau Median | Vorschau p95 | 1920 × 1080 | 3840 × 2160 |
|---:|---:|---:|---:|---:|
| 1 | 5,6 ms | 5,7 ms | 0,194 s | 0,338 s |
| 10 | 5,6 ms | 5,7 ms | 0,243 s | |
| 25 | 5,6 ms | 5,6 ms | 0,279 s | |
| 50 | 5,6 ms | 5,7 ms | 0,286 s | 0,469 s |

Der folgende Vergleichslauf mit zusätzlicher CPU-Last durch parallel laufende Browsertests ergab bei 50 Figuren einen 4K-Export von 0,777 s. Die Tabelle zeigt den separaten Lauf ohne diese Zusatzlast. Die Messung umfasst Figuren mit gemeinsamer Hauttextur und ohne Ausrüstung. Andere Skins, Rüstung und höhere Auflösungen können die Zeiten verändern. Der portable Build ist für Windows x64 vorbereitet. Die Browserprüfung lief auf dem hier verfügbaren Gerät.

Im Quellcode-Ordner lässt sich die Suite mit `npm test` und der GPU-Benchmark bei laufendem Studio mit `node tools/benchmark.mjs` wiederholen.



