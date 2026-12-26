# Bienenstaat 3D – Die Hierarchie des Stocks

Interaktives 3D-Lernmodell eines Honigbienenvolks: Königin, Arbeiterinnen und Drohnen, Arbeitsteilung nach Alter, Jahreslauf und Störungen. Läuft offline im Browser.

## Start

- Ohne Installation: `dist/index.html` im Browser öffnen (vorher einmal `npm install && npm run build`).
- Entwicklung: `npm run dev`, dann http://127.0.0.1:8102
- Tests: `npm test`

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/modell.js` | Volksmodell: Alter, Aufgaben, Brut, Vorrat, Jahreslauf, Störungen |
| `src/bewegung.js`, `src/tanz.js` | Laufen, Fliegen, Schwänzeltanz |
| `src/wabe.js`, `src/wiese.js` | Lage der Zellen und Blumen |
| `src/bienen.js`, `src/beute.js`, `src/natur.js`, `src/szene.js` | Darstellung mit Three.js |
| `src/main.js`, `src/style.css` | Oberfläche und Hauptschleife |

Begriffe stehen in `GLOSSARY.md`, die wichtigste Entscheidung in `docs/adr/`.

## Grenzen

- Lernmodell, keine Vorhersage. Eine sichtbare Biene steht für etwa 50 echte.
- Schwärmen, Varroa, Krankheiten sowie Tag und Nacht fehlen.
- Die Bienen folgen Wegpunkten und halten auf der Wabe Abstand. Es sind keine echten Boids.
- Bei niedriger Bildrate verringert die App selbst Auflösung, Gras und Schatten.
