// Geometrie der Wabe. Vorderseite liegt bei z = 0, die Bienen laufen davor.
export const ZELLBREITE = 0.42;
export const BRUTMITTE = { x: -0.5, y: 7.4 };
export const TANZBODEN = { x: 7.6, y: 4.6 };
export const DROHNENPLATZ = { x: 7.8, y: 10.6 };
export const WABE = { links: -11, rechts: 11, unten: 2.6, oben: 14.8 };

const SPALTEN = 52;
const REIHEN = 34;
const BRUTZELLEN = 540;
const POLLENZELLEN = 150;

// Unten links fehlt ein Stück Wabe, dort bauen die Baubienen.
export function baurand(x, y)
{
    return ((x + 11.2) / 5.2) ** 2 + ((y - 2.6) / 4.6) ** 2;
}

export const ZELLEN = [];
for (let r = 0; r < REIHEN; r++) {
    for (let s = 0; s < SPALTEN; s++) {
        const x = (s - SPALTEN / 2 + 0.25 + (r % 2) / 2) * ZELLBREITE;
        const y = WABE.unten + 0.1 + r * ZELLBREITE * 0.866;
        const rand = baurand(x, y);
        if (rand >= 1) ZELLEN.push({ nr: ZELLEN.length, x, y, neu: rand < 1.45, zone: 'honig' });
    }
}

const abstand = z => ((z.x - BRUTMITTE.x) / 1.35) ** 2 + (z.y - BRUTMITTE.y) ** 2;
const vonInnen = ZELLEN.filter(z => !z.neu).sort((a, b) => abstand(a) - abstand(b));

export const BRUTZONE = vonInnen.slice(0, BRUTZELLEN);
export const POLLENZONE = vonInnen.slice(BRUTZELLEN, BRUTZELLEN + POLLENZELLEN);
BRUTZONE.forEach(z => { z.zone = 'brut'; });
POLLENZONE.forEach(z => { z.zone = 'pollen'; });
// Honig füllt die Wabe von oben und von den Seiten.
export const HONIGZONE = ZELLEN.filter(z => z.zone === 'honig' && !z.neu)
    .sort((a, b) => (b.y + Math.abs(b.x) * 0.35) - (a.y + Math.abs(a.x) * 0.35));
export const BAUZONE = ZELLEN.filter(z => z.neu);
