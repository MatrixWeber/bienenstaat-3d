// Lage der Umgebung: x nach rechts, z zum Betrachter. Azimut im Uhrzeigersinn von oben gesehen.
export const FLUGLOCH = { x: 12.3, y: 1.72, z: 0.6 };
export const SONNE = { x: 0.5, y: 0.62, z: 0.6 };
// meter ist die erzählte Entfernung, in der Szene liegen die Felder viel näher.
export const FELDER = [
    { name: 'Mohnfeld', x: 27, z: -5, meter: 400 },
    { name: 'Kornblumenfeld', x: 38, z: -21, meter: 1500 },
    { name: 'Margeritenfeld', x: 31, z: 13, meter: 800 },
];

export const azimut = (x, z) => Math.atan2(x, -z);

/** Winkel zwischen Sonne und Feld, zugleich Winkel des Tanzes zur Senkrechten (Uhrzeigersinn positiv, −π bis π). */
export function tanzwinkel(feld, sonne = SONNE)
{
    const w = azimut(feld.x - FLUGLOCH.x, feld.z - FLUGLOCH.z) - azimut(sonne.x, sonne.z);
    return Math.atan2(Math.sin(w), Math.cos(w));
}

export const schwaenzeldauer = feld => 0.7 + feld.meter / 1000;
const RUECKWEG = 1.7;
export const RUNDEN = 6;
export const tanzdauer = feld => RUNDEN * (schwaenzeldauer(feld) + RUECKWEG);

/** Ort und Blickrichtung relativ zum Beginn der Schwänzelstrecke, t in Sekunden. */
export function tanzschritt(feld, t)
{
    const w = tanzwinkel(feld);
    const vor = [Math.sin(w), Math.cos(w)];
    const seite = [vor[1], -vor[0]];
    const dauer = schwaenzeldauer(feld);
    const strecke = 0.55 + 0.45 * dauer;
    const runde = Math.floor(t / (dauer + RUECKWEG));
    const s = t - runde * (dauer + RUECKWEG);
    let laengs, quer, dl, dq;
    const schwaenzelt = s < dauer;
    if (schwaenzelt) {
        const zittern = Math.sin(t * 42);
        laengs = strecke * s / dauer;
        quer = zittern * 0.05;
        dl = 1;
        dq = zittern * 0.28;
    } else {
        // Rückweg im Bogen, abwechselnd rechts und links herum
        const u = (s - dauer) / RUECKWEG * Math.PI;
        const richtung = runde % 2 ? -1 : 1;
        laengs = strecke * (1 + Math.cos(u)) / 2;
        quer = richtung * Math.sin(u) * strecke * 0.55;
        dl = -Math.sin(u) / 2;
        dq = richtung * Math.cos(u) * 0.55;
    }
    const n = Math.hypot(dl, dq);
    return {
        x: vor[0] * laengs + seite[0] * quer,
        y: vor[1] * laengs + seite[1] * quer,
        fx: (vor[0] * dl + seite[0] * dq) / n,
        fy: (vor[1] * dl + seite[1] * dq) / n,
        schwaenzelt,
    };
}
