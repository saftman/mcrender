# Mitmachen

Danke fürs Interesse. Das Projekt ist ein lokales Windows-Werkzeug, die
Oberfläche ist deutsch. Fehlerberichte und Pull Requests sind willkommen.

## Bevor du einen Pull Request öffnest

```powershell
npm ci
npm run build
npx playwright install chromium
npm test
```

`npm run build` prüft die Typen und baut `dist/`. `npm test` startet den
lokalen Server auf Port 47831 und führt die Playwright-Tests aus. Beides muss
grün sein.

## Stil

- **Einrückung bleibt bei einem Leerzeichen.** Der Code ist bewusst kompakt
  geschrieben. Bitte nicht umformatieren, sonst wird der Diff unlesbar.
- Kein Prettier und kein ESLint: Die Formatierung ist von Hand vereinheitlicht.
- Neue Bedienelemente brauchen ein deutsches Label, damit die Tests sie über
  `getByRole` oder `getByLabel` finden.
- Bestehende Labels nicht umbenennen. Zahlreiche Tests hängen daran.
- Neue öffentliche Typen und Funktionen kurz dokumentieren, der Rest bleibt
  ohne Kommentar.

## Tests

| Datei | Inhalt |
|---|---|
| `tests/studio.spec.ts` | Studio, Exporte, Kamera, Items, Rüstung |
| `tests/thumbnail.spec.ts` | Thumbnail-Export, Ebenen, Projekt-Restore |
| `tests/creator.spec.ts` | Creator-Vorlagen und lokale Texturen |
| `tests/thumbnail-fx.spec.ts` | Atmosphäre, Kino-FX, Canvas-Griffe |
| `tests/preferences.spec.ts` | Einstellungen und Speicherung |
| `tests/portable.spec.ts` | Projektdateien und Formate |

Tests, die eine lokale Minecraft-Installation brauchen, überspringen sich
selbst, wenn `/api/item` nichts liefert.

## Vor dem Veröffentlichen

1. `version` in `package.json` erhöhen und Eintrag in `CHANGELOG.md` ergänzen.
2. `npm run build`, `npm test`, `node tools/package-windows.mjs`,
   `node tools/check-release.mjs`.
3. ZIP und `.sha256` aus `release/` an das GitHub-Release anhängen. Beide
   Dateien gehören nicht ins Repository.
4. Im README `OWNER/REPO` durch den tatsächlichen Repository-Pfad ersetzen,
   damit das CI-Abzeichen lädt.

## Rechte

Beiträge stehen unter der GPL-3.0-or-later, siehe [LICENSE](LICENSE).
Minecraft-Texturen werden zur Laufzeit aus der lokalen Installation gelesen
und sind nicht Teil des Projekts.
