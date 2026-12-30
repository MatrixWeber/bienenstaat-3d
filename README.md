# Bienenstaat 3D – Life in the Beehive

**English** · [Deutsch](README.de.md)

A beehive cut open for you to explore: this interactive 3D simulation shows in the browser how a honeybee colony lives together. Hundreds of bees clean, feed, build, guard and forage, and you can click on any of them and follow it. Made for children and anyone who wonders who is actually in charge of a beehive. (Nobody, not even the queen.)

**[Try it in your browser](https://alexander-weber.com/bienenstaat-3d/)**, no installation needed. Available in English, German, Spanish and Russian; switch at the top left.

![A beehive cut open on a flower meadow](docs/bilder/uebersicht.jpg)

## What there is to discover

- **Life of a bee:** follow Bina the bee from egg to last flight in just under three minutes.
- **Three groups in the colony:** one queen with her attendants, many workers and some drones.
- **Work by age:** cleaner, nurse, builder, guard, forager. If help is missing somewhere, the colony adapts.
- **Waggle dance:** follow a forager from her dance on the comb to the flower and back.
- **The whole year:** spring, summer, drone eviction, autumn and winter cluster, plus day and night.
- **What happens if …?** Hornets, lack of food, loss of the queen, poison, a swarm, varroa mites and chalkbrood.
- **Show more:** adds numbers, charts and background texts for anyone who wants the details.

| Life of a bee | Night at the hive |
| --- | --- |
| ![Bina with a red bow among other bees on the comb](docs/bilder/bienenleben.jpg) | ![The beehive by moonlight](docs/bilder/nacht.jpg) |

## Run it yourself

You need [Node.js](https://nodejs.org) 22 (22.12 or later) or 24 and a browser with WebGL.

```sh
git clone https://github.com/MatrixWeber/bienenstaat-3d.git
cd bienenstaat-3d
npm install
npm run dev
```

Then open http://127.0.0.1:8102.

`npm run build` creates `dist/index.html`. This single file opens with a double click, without a server or internet access. `npm test` runs the tests.

## Controls

| Input | Effect |
| --- | --- |
| Arrow keys | move the view left, right, up and down |
| Drag with the mouse, mouse wheel | turn and zoom |
| Touch: one finger, two fingers | turn, zoom and move |
| Click on a bee | shows age, job and current activity |
| Esc | stop following |

## Structure

| File | Contents |
| --- | --- |
| `src/modell.js` | colony model: age, jobs, brood, stores, seasons, disturbances |
| `src/leben.js` | chapters of the life of a bee |
| `src/bewegung.js`, `src/tanz.js` | walking, flying, waggle dance |
| `src/wabe.js`, `src/wiese.js` | positions of cells and flowers |
| `src/bienen.js`, `src/beute.js`, `src/natur.js`, `src/szene.js` | rendering with Three.js |
| `src/main.js`, `src/style.css` | user interface and main loop |
| `src/texte.js`, `src/sprache.js` | translations and language selection |

The code is written in German, and each German sentence is also the key to its translations in `src/texte.js`. Improvements to the translations are welcome.

The [glossary](GLOSSARY.md) explains the terms, and the main design decision is recorded in [docs/adr](docs/adr/0001-individuen-statt-bestaende.md) (both in German).

## Limits

- A learning model, not a forecast. One visible bee stands for about 50 real ones.
- A swarm is only shown moving out, not searching for a new home. Chalkbrood is the only brood disease.
- Night is a switch. It does not follow the day by itself, because a day in the model lasts only five seconds.
- The bees follow waypoints and keep their distance on the comb. They are not true boids.
- If the frame rate is low, the app reduces resolution, grass and shadows by itself.

## License

[MIT](LICENSE). Three.js is also MIT licensed. The fonts Gabarito, Atkinson Hyperlegible and Nunito are under the SIL Open Font License 1.1.
