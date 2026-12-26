import { FELDER } from './tanz.js';
import { zufallsquelle } from './modell.js';

const zufall = zufallsquelle(21);

/** Blüten je Feld, y ist die Höhe der Blütenmitte. */
export const BLUETEN = FELDER.map((feld, i) => Array.from({ length: 190 }, () => {
    const w = zufall() * Math.PI * 2;
    const r = Math.sqrt(zufall()) * 7.5;
    return { x: feld.x + Math.cos(w) * r * 1.25, y: [1.7, 1.5, 1.35][i] * (0.8 + zufall() * 0.45), z: feld.z + Math.sin(w) * r, dreh: zufall() * 6.3, gross: 0.85 + zufall() * 0.4 };
}));
