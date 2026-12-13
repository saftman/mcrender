# Referenz und Komponentenwahl

Für die erste Version lag der Schwerpunkt auf einem lokal exportierten Thumbnail-Freisteller. Playwright und das Chrome DevTools Protocol haben die öffentlich sichtbaren Start-, Hero-Pose-, Herstellungs- und Studio-Seiten geöffnet und die dort regulär geladenen Skripte und Bedienelemente erfasst. 98 unterschiedliche gleich-origin JavaScript-Pfade wurden bei diesen Aufrufen beobachtet. Die `/_next/static/chunks/`-Pfade identifizieren Next.js als Web-Framework. Die Befunde erlauben keine verlässlichen Aussagen über unbekannte Shader oder interne Premium-Implementierungen.

| Öffentliche Beobachtung | Quelle |
|---|---|
| Startseite mit mehreren Canvas-Elementen, Explore, Studio, Thumbnail-Editor und Vorlagen | [MCRender](https://www.mcrender.net/) |
| Hero-Pose von tori mit separaten Bereichen für Hintergrund, Licht-Look, Kamera und Skin-Layer. Auch Modelltransformations- und freie Kamerabedienung sowie ein Promo-Stroke-Look waren sichtbar. Transparenz wurde kostenlos als Vorschau angezeigt. | [Hero Pose](https://www.mcrender.net/p/hero-pose-bR0phJ) |
| Publizierter Arbeitsablauf mit 3D-Posen, beleuchteten Figuren und editierbaren Thumbnail-Layern | [How MCRender is made](https://www.mcrender.net/made) |
| Studio für Gelenkposen, Kamera, Licht, Items und PNG-Ausgabe | [MCRender Studio](https://www.mcrender.net/studio) |

Die Untersuchung erfasste normale Seitenladevorgänge über DevTools Network. Der mitgelieferte Prüflauf `node tools/reference.mjs` benötigt Internet und Playwright Chromium. Er gehört nicht zum Studio-Start. Die vorliegende App nutzt eigene Presets, ein eigenes Interface und eigene Beispiel-Assets.

Für den überarbeiteten Thumbnail-Look wurden vier öffentlich zugängliche BastiGHG-Thumbnails visuell verglichen. Schmale Glanzkanten sitzen in den Beispielen auf ausgewählten Modellkanten und sichtbaren Flächenübergängen. Auf abgewandten Kanten fallen sie schwächer aus oder fehlen. Das Studio setzt dafür eine richtungsabhängige Aufhellung im Material ein. [Minecraft 1.17](https://www.youtube.com/watch?v=Ho2odABiO7U), [Projektfinale mit 1171 Items](https://www.youtube.com/watch?v=0YXaDo7lm3M), [24-Stunden-Herausforderung](https://www.youtube.com/watch?v=iysv0DYhA6w), [Diamantblock-Herausforderung](https://www.youtube.com/watch?v=451U_iQVgCQ)

Der Vergleich mit weiteren Minecraft-Thumbnails zeigte klare Item-Silhouetten, stärkere Schatten an sichtbaren Überlappungen und weichere Lichtverläufe auf den Blockkanten. Das Studio rendert dafür Eigenschattierung per PCF-Schattenkarte und modelliert schmale Kantenlichter direkt im Material. [Craft Attack 13](https://www.youtube.com/watch?v=pl2moQii4FE), [Craft Attack 11](https://www.youtube.com/watch?v=1pg7Ib41NLc), [Schwertduell](https://www.youtube.com/watch?v=zVCs9Cug_qM)

Die Creator-Presets verwenden eigene Kompositionen. Die öffentliche Thumbnail-Referenz von AiroKun diente für blau-violettes Gegenlicht und die getrennten Silhouetten von Waffe und Schild. Mino inspirierte das kühle Rüstungslicht und die frei platzierten Ausrüstungsstücke. Die Looks für Elemental SMP und School SMP greifen Türkis beziehungsweise Blauviolett aus den jeweiligen Thumbnails auf. [AiroKun](https://www.youtube.com/watch?v=URTAQmYd_gw), [Mino](https://www.youtube.com/watch?v=8XOeemMN-QQ), [Redish](https://www.youtube.com/watch?v=wdo3wwuS_4Y), [Rappture](https://www.youtube.com/watch?v=hkABEfKy8FE)

Der Username-Abruf verwendet die öffentlichen Java-Profilendpunkte von Mojang und lädt die referenzierte PNG ausschließlich von textures.minecraft.net. [Mojang API im Minecraft Wiki](https://minecraft.wiki/w/Mojang_API)

| Projekt | Lizenz und Befund für diese Basisversion |
|---|---|
| [skinview3d](https://github.com/bs-community/skinview3d) und [skinview-utils](https://github.com/bs-community/skinview-utils) | MIT. Integriert für Classic/Slim, UV, Normalisierung und Außenlayer. Gemeinsame Three.js-Version anhand des Builds und der Browser-Tests geprüft. |
| [Three.js](https://github.com/mrdoob/three.js) | MIT. Integriert für WebGL 2, Licht, Kameras, Auswahl per Raycast, Orbit und Rotationsgizmo. |
| [MC Poser](https://github.com/PckyDev/MC-Poser) | MIT für eigenen Code. Referenz für Skin- und Avatar-Workflows. Die dort gebündelten Minecraft-Texturen sind laut Projekt von der MIT-Freigabe ausgenommen. |
| [sammwyy/mcrender](https://github.com/sammwyy/mcrender) | MIT. Öffentliches Projekt zu Minecraft-Posing, UV und Renderings. Separate Referenz vom gehosteten kommerziellen Dienst. |
| [React Three Fiber](https://github.com/pmndrs/react-three-fiber), [Drei](https://github.com/pmndrs/drei) | MIT. Deklarative React-Integration und Helfer. Diese Ausgabe verwendet direkte Three.js-Kontrolle über Renderzustand und Kachelausgabe. |
| [postprocessing](https://github.com/pmndrs/postprocessing), [react-postprocessing](https://github.com/pmndrs/react-postprocessing) | MIT. Kandidaten für spätere Post-Effekte. Der ausgelieferte Freisteller komponiert die GPU-Ausgabe lokal als PNG mit Alpha. |
| [Blockbench](https://github.com/JannisX11/blockbench), [Blender](https://github.com/blender/blender), [FFmpeg](https://ffmpeg.org/legal.html) | Externe Kandidaten für spätere Formate und Video. Blockbench GPL-3.0, Blender GPL, FFmpeg je nach Konfiguration LGPL oder GPL. |
| [Prismarine Viewer](https://github.com/PrismarineJS/prismarine-viewer), [Schematic Viewer](https://github.com/Davide0995/schematic.viewer), [Three GPU Path Tracer](https://github.com/gkjohnson/three-gpu-pathtracer) | Kandidaten für spätere Welten, Strukturen und Path Tracing. Kein Bestandteil des Basis-Builds. |

## Thumbnail-Studio

Für den Creator-Abgleich wurden die Referenzen als Vorschaubilder betrachtet. Pose, Licht und Bildkomposition wurden mit eigenen Szenen, bearbeitbaren Ebenen und Texturen aus der lokalen Minecraft-Installation umgesetzt.

| Creator | Visuelle Referenzen und umgesetzte Motive |
|---|---|
| BastiGHG | Drei vom Nutzer bereitgestellte Bilder mit Item-Ring, Quizpulten und Zeitvergleich |
| AiroKun | [Strength SMP](https://www.youtube.com/watch?v=URTAQmYd_gw), [Portal](https://www.youtube.com/watch?v=IXyaLfvidog), [Duell](https://www.youtube.com/watch?v=47nh0cxLsqM) |
| Mino | Ausrüstungs-Showcase aus der Nutzerreferenz mit Cyanlicht, Untersicht und schwebenden Items |
| Redish | [Elemental SMP](https://www.youtube.com/watch?v=wdo3wwuS_4Y), [Gruppenaufstellung](https://www.youtube.com/watch?v=rZpcERbELhw) |
| Rappture | [Mondlicht](https://www.youtube.com/watch?v=hkABEfKy8FE), [PvP-Duell](https://www.youtube.com/watch?v=QLmkJ8F_F-M), [Flug](https://www.youtube.com/watch?v=9IOAgkivoP4) |
| Wemmbu | [Schlossallee](https://www.youtube.com/watch?v=u2CxccaHBhM), [Lavafächer](https://www.youtube.com/watch?v=rRcSULCJcAI), [Ausbruch](https://www.youtube.com/watch?v=76GgWa0Lb-E) |
| sharkilz | [Rotes Herzmuster](https://www.youtube.com/watch?v=eNKEDMnq-xs), [Effektkarte](https://www.youtube.com/watch?v=BiKGYW-4Ga8) |
| Justerrorz | [Schwerkraft-Glitch](https://www.youtube.com/watch?v=maND1jNLNNA), zwei freie Varianten |
| flamefrags | [Kämpfer vor Herzmuster](https://www.youtube.com/watch?v=1zaoCECm97o), [Armee](https://www.youtube.com/watch?v=41LpV4EqkoA) |
| creditmc | [Steckbriefe](https://www.youtube.com/watch?v=GnKOaySetYI), [Kopfgeldjäger](https://www.youtube.com/watch?v=oV8C7wQQJmA) |
| Mugm_ | [Feuerlicht](https://www.youtube.com/watch?v=5AQTDOOUEC8), [Violettes Porträt](https://www.youtube.com/watch?v=rH3nU3F1oF8), [Rüstungsduell](https://www.youtube.com/watch?v=Hze2fLx2ws0) |

Die frei anpassbaren Vorlagen orientieren sich am Arbeitsablauf von [Adobe Express](https://www.adobe.com/express/create/thumbnail/youtube). Die getrennte Ebenenliste und Zeichenreihenfolge orientieren sich an [Photopea](https://www.photopea.com/learn/layers). Die fünf Layouts, die Canvas-Komposition und die Bearbeitungswerkzeuge sind eigene Implementierungen. Keine fremden Vorlagendateien oder Schriftdateien sind enthalten. Die Textdarstellung verwendet lokal verfügbare Schriften.
