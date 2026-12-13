# Drittanbieter-Lizenzen

Die folgende Software ist in der Basisversion integriert. Vollständige Lizenztexte und Copyright-Vermerke der Laufzeitkomponenten stehen in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).

| Projekt | Lizenz | Nutzung |
|---|---|---|
| [Three.js](https://github.com/mrdoob/three.js) | MIT | WebGL-Renderer, Kameras, Licht, OrbitControls, TransformControls |
| [skinview3d](https://github.com/bs-community/skinview3d) | MIT | Klassisches Charaktermodell und Skin-UV-Mapping |
| [skinview-utils](https://github.com/bs-community/skinview-utils) | MIT | Normalisierung klassischer und moderner PNG-Skins sowie Slim-Erkennung |
| [React und React DOM](https://github.com/facebook/react) | MIT | Lokale Benutzeroberfläche |
| [Scheduler](https://github.com/facebook/react/tree/main/packages/scheduler) | MIT | Transitive React-Abhängigkeit |
| [Zustand](https://github.com/pmndrs/zustand) | MIT | Zustand und Verlauf der UI |
| [Lucide](https://github.com/lucide-icons/lucide) | ISC und MIT für Teile | Bedienungssymbole |
| [fflate](https://github.com/101arrowz/fflate) | MIT | ZIP-Dateien lokaler Minecraft-Java-Client-JARs lesen |
| [Press Start 2P](https://github.com/google/fonts/tree/main/ofl/pressstart2p) | [SIL OFL 1.1](public/fonts/PressStart2P-OFL.txt) | Unveränderte Pixelschrift für Thumbnails, © 2012 The Press Start 2P Project Authors, reservierter Schriftname „Press Start 2P“. |
| [Anton](https://github.com/google/fonts/tree/main/ofl/anton) | [SIL OFL 1.1](public/fonts/Anton-OFL.txt) | Unveränderte Titelschrift für Thumbnails, © 2020 The Anton Project Authors. |
| [Bebas Neue](https://github.com/google/fonts/tree/main/ofl/bebasneue) | [SIL OFL 1.1](public/fonts/BebasNeue-OFL.txt) | Unveränderte Titelschrift für Thumbnails, © 2010 Dharma Type. |
| [Rust](https://github.com/rust-lang/rust) | MIT oder Apache-2.0 samt Drittanbieterhinweisen | Windows-Launcher mit Standardbibliothek, ohne weitere Crates. Siehe `runtime/RUST_COPYRIGHT-library.html` und `runtime/licenses/`. |
| [Node.js](https://nodejs.org/) | MIT und weitere enthaltene Komponentenlizenzen | Die portable Windows-Ausgabe enthält Node.js 24 LTS. Die vollständigen Hinweise stehen im Paket unter `runtime/NODE_LICENSE.txt`. |

Entwicklung und Tests verwenden [Vite](https://github.com/vitejs/vite) unter MIT, [TypeScript](https://github.com/microsoft/TypeScript) unter Apache-2.0 und [Playwright](https://github.com/microsoft/playwright) unter Apache-2.0. Die exakten installierten Versionen und transitiven Metadaten stehen in `package-lock.json`.

Aster und die Posen wurden für das Projekt erstellt. Item-Texturen stammen zur Laufzeit aus der lokal installierten Minecraft-Java-Version. Die Minecraft-Spieltexturen gehören Mojang Studios beziehungsweise Microsoft und sind kein Bestandteil der App-Dateien. Importierte Skins bleiben im lokalen Browser-Projekt.
