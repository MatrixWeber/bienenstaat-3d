# Bienenstaat 3D

Interaktive 3D-Lernsimulation eines Honigbienenvolks (Three.js, Vite, ohne Framework) für Kinder und neugierige Erwachsene. Leitfrage: Wer bestimmt im Stock? Niemand, auch nicht die Königin. Live: https://alexander-weber.com/bienenstaat-3d/

Dateiübersicht, Bedienung und bekannte Grenzen: `README.de.md`.

## Maßstäbe

- **Kinder zuerst:** Die einfache Ansicht (`body.einfach`) ist der Standard. Zahlen und Fachtexte bekommen die Klasse `profi` und erscheinen erst über „Mehr zeigen“.
- **Biologisch richtig:** Jede Vereinfachung steht in der App unter „Was hier vereinfacht ist“ (`index.html`).
- **Ein Tier, eine Wahrheit:** Das Dashboard zählt die simulierten Bienen. Vor Änderungen am Modell `docs/adr/0001-individuen-statt-bestaende.md` lesen.
- Code, Kommentare und Commits sind deutsch. Vor dem Benennen neuer Dinge die Begriffe in `GLOSSARY.md` nachschlagen.

## Texte und Sprachen

- Der deutsche Satz im Code ist der Schlüssel, `src/texte.js` enthält dazu Englisch, Spanisch und Russisch in dieser Reihenfolge. Wer einen deutschen Satz ändert, ändert auch den Schlüssel und alle drei Übersetzungen.
- Modell und Bewegung liefern deutsche Sätze, übersetzt wird erst beim Anzeigen: in `main.js` über `setze(element, satz, werte)`, damit der Text beim Sprachwechsel mitgeht. `t()` nur dort, wo die Anzeige ohnehin neu gezeichnet wird.
- Neuer Text in `index.html` braucht ein eigenes Element. Text neben anderen Elementen in ein `<span>` setzen, sonst bleibt er deutsch.
- Zusammengesetzte Sätze stehen als ganze Sätze im Wörterbuch.
- `README.md` (Englisch) und `README.de.md` gemeinsam ändern.

## Prüfen

- `npm test` und `npm run build`. Die Tests finden auch fehlende Übersetzungen.
- Änderungen an der Oberfläche im Browser ansehen: alle vier Sprachen, einfache und ausführliche Ansicht, Breiten von 1440 bis 360 px. Russisch und Spanisch laufen am ehesten über.
- `window.bienenstaat` gibt in der Konsole Zugriff auf `volk`, `schwarm` und `szene`, zum Beispiel `bienenstaat.volk.stoere('hornisse')`.
- Sieht die Oberfläche sichtbar anders aus, die Bilder in `docs/bilder/` neu aufnehmen (1440×810, Englisch).

## Veröffentlichen

Jeder Push auf `master` geht nach grünen Tests direkt live (`.github/workflows/pages.yml`). Das Repo ist öffentlich. Commits laufen unter `Alexander Weber <software@alexander-weber.com>`.

## Offen

Die Übersetzungen hat noch kein Muttersprachler gegengelesen.
