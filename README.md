# Bienenstaat 3D – Die Hierarchie des Stocks

Interaktives 3D-Lernmodell eines Honigbienenvolks: Königin, Arbeiterinnen und Drohnen, Arbeitsteilung nach Alter, Jahreslauf und Störungen. Läuft offline im Browser und startet in einer einfachen Ansicht für Kinder. „Mehr zeigen“ blendet Zahlen, Verlauf und Fachtexte ein.

## Start

- Ohne Installation: `dist/index.html` im Browser öffnen (vorher einmal `npm install && npm run build`).
- Entwicklung: `npm run dev`, dann http://127.0.0.1:8102
- Tests: `npm test`

## Bedienung

- Pfeiltasten: Ansicht nach links, rechts, oben und unten verschieben. Maus: ziehen zum Drehen, Rad zum Zoomen, Klick auf eine Biene für ihre Karte.
- „Ein Bienenleben“: begleitet die Biene Bina vom Ei bis zum Tod (knapp drei Minuten).
- „Wer bestimmt hier?“: erklärt, warum niemand die Bienen ernennt.
- „Was passiert, wenn …?“: Hornissen, Futtermangel, Verlust der Königin, Gift, Schwarm, Varroamilben, Kalkbrut.
- „Nacht machen“: hält die Volkszeit an und lässt das Volk schlafen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/modell.js` | Volksmodell: Alter, Aufgaben, Brut, Vorrat, Jahreslauf, Störungen |
| `src/leben.js` | Kapitel des Bienenlebens |
| `src/bewegung.js`, `src/tanz.js` | Laufen, Fliegen, Schwänzeltanz |
| `src/wabe.js`, `src/wiese.js` | Lage der Zellen und Blumen |
| `src/bienen.js`, `src/beute.js`, `src/natur.js`, `src/szene.js` | Darstellung mit Three.js |
| `src/main.js`, `src/style.css` | Oberfläche und Hauptschleife |

Begriffe stehen in `GLOSSARY.md`, die wichtigste Entscheidung in `docs/adr/`.

## Grenzen

- Lernmodell, keine Vorhersage. Eine sichtbare Biene steht für etwa 50 echte.
- Vom Schwarm wird nur der Auszug gezeigt, die Suche nach einer neuen Wohnung nicht. Von den Brutkrankheiten gibt es nur Kalkbrut.
- Die Nacht ist ein Schalter. Sie wechselt nicht von selbst mit dem Tag, weil ein Tag im Modell nur fünf Sekunden dauert.
- Die Bienen folgen Wegpunkten und halten auf der Wabe Abstand. Es sind keine echten Boids.
- Bei niedriger Bildrate verringert die App selbst Auflösung, Gras und Schatten.
