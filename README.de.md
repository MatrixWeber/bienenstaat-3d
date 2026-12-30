# Bienenstaat 3D – Die Hierarchie des Stocks

[English](README.md) · **Deutsch**

Ein aufgeschnittener Bienenstock zum Entdecken: Diese interaktive 3D-Simulation zeigt im Browser, wie ein Honigbienenvolk zusammenlebt. Hunderte Bienen putzen, füttern, bauen, bewachen und sammeln, und jede lässt sich anklicken und begleiten. Gemacht für Kinder und alle, die wissen wollen, wer im Bienenstock eigentlich bestimmt. (Niemand, auch nicht die Königin.)

**[Jetzt im Browser ausprobieren](https://alexander-weber.com/bienenstaat-3d/)**, ohne Installation. Auf Englisch, Deutsch, Spanisch und Russisch, umschaltbar oben links.

![Aufgeschnittener Bienenstock auf einer Blumenwiese](docs/bilder/uebersicht.jpg)

## Was es zu entdecken gibt

- **Ein Bienenleben:** Begleite die Biene Bina in knapp drei Minuten vom Ei bis zu ihrem letzten Flug.
- **Drei Gruppen im Volk:** eine Königin mit Hofstaat, viele Arbeiterinnen und einige Drohnen.
- **Arbeit nach Alter:** Putzbiene, Ammenbiene, Baubiene, Wächterin, Sammlerin. Fehlt irgendwo Hilfe, passt sich das Volk an.
- **Schwänzeltanz:** Folge einer Sammlerin vom Tanz auf der Wabe bis zur Blüte und zurück.
- **Das ganze Jahr:** Frühling, Sommer, Drohnenschlacht, Herbst und Wintertraube, dazu Tag und Nacht.
- **Was passiert, wenn …?** Hornissen, Futtermangel, Verlust der Königin, Gift, Schwarm, Varroamilben und Kalkbrut.
- **Mehr zeigen:** Blendet Zahlen, Verlauf und Fachtexte für alle ein, die es genauer wissen wollen.

| Ein Bienenleben | Nacht am Bienenstock |
| --- | --- |
| ![Bina mit roter Schleife zwischen anderen Bienen auf der Wabe](docs/bilder/bienenleben.jpg) | ![Bienenstock bei Mondschein](docs/bilder/nacht.jpg) |

## Selbst starten

Voraussetzung: [Node.js](https://nodejs.org) 22 (ab 22.12) oder 24 und ein Browser mit WebGL.

```sh
git clone https://github.com/MatrixWeber/bienenstaat-3d.git
cd bienenstaat-3d
npm install
npm run dev
```

Dann http://127.0.0.1:8102 öffnen.

`npm run build` erzeugt `dist/index.html`. Diese eine Datei läuft per Doppelklick, ohne Server und ohne Internet. `npm test` startet die Tests.

## Bedienung

| Eingabe | Wirkung |
| --- | --- |
| Pfeiltasten | Ansicht nach links, rechts, oben und unten verschieben |
| Maus ziehen, Mausrad | drehen und zoomen |
| Touch: ein Finger, zwei Finger | drehen, zoomen und bewegen |
| Klick auf eine Biene | zeigt Alter, Aufgabe und Zustand |
| Esc | Begleiten beenden |

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/modell.js` | Volksmodell: Alter, Aufgaben, Brut, Vorrat, Jahreslauf, Störungen |
| `src/leben.js` | Kapitel des Bienenlebens |
| `src/bewegung.js`, `src/tanz.js` | Laufen, Fliegen, Schwänzeltanz |
| `src/wabe.js`, `src/wiese.js` | Lage der Zellen und Blumen |
| `src/bienen.js`, `src/beute.js`, `src/natur.js`, `src/szene.js` | Darstellung mit Three.js |
| `src/main.js`, `src/style.css` | Oberfläche und Hauptschleife |
| `src/texte.js`, `src/sprache.js` | Übersetzungen und Sprachwahl |

Der Code ist auf Deutsch geschrieben. Jeder deutsche Satz ist zugleich der Schlüssel seiner Übersetzungen in `src/texte.js`. Verbesserungen an den Übersetzungen sind willkommen.

Begriffe erklärt das [Glossar](GLOSSARY.md), die wichtigste Entwurfsentscheidung steht in [docs/adr](docs/adr/0001-individuen-statt-bestaende.md).

## Grenzen

- Lernmodell, keine Vorhersage. Eine sichtbare Biene steht für etwa 50 echte.
- Vom Schwarm wird nur der Auszug gezeigt, die Suche nach einer neuen Wohnung nicht. Von den Brutkrankheiten gibt es nur Kalkbrut.
- Die Nacht ist ein Schalter. Sie wechselt nicht von selbst mit dem Tag, weil ein Tag im Modell nur fünf Sekunden dauert.
- Die Bienen folgen Wegpunkten und halten auf der Wabe Abstand. Es sind keine echten Boids.
- Bei niedriger Bildrate verringert die App selbst Auflösung, Gras und Schatten.

## Lizenz

[MIT](LICENSE). Three.js steht ebenfalls unter MIT, die Schriften Gabarito, Atkinson Hyperlegible und Nunito unter der SIL Open Font License 1.1.
