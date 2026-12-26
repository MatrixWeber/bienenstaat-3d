import { expect, it } from 'vitest';
import { schwaenzeldauer, tanzschritt, tanzwinkel, FLUGLOCH } from '../src/tanz.js';

const sued = { x: 0, z: 1 };
const feld = (dx, dz, meter = 500) => ({ x: FLUGLOCH.x + dx, z: FLUGLOCH.z + dz, meter });

it('Feld in Sonnenrichtung: Tanz senkrecht nach oben, Gegenrichtung nach unten', () => {
    expect(tanzwinkel(feld(0, 10), sued)).toBeCloseTo(0);
    expect(Math.abs(tanzwinkel(feld(0, -10), sued))).toBeCloseTo(Math.PI);
});

it('Feld 90° rechts der Sonne: Tanz 90° rechts der Senkrechten', () => {
    // Blick nach Süden, rechts liegt Westen
    expect(tanzwinkel(feld(-10, 0), sued)).toBeCloseTo(Math.PI / 2);
});

it('die Schwänzelstrecke zeigt im Tanzwinkel und dauert bei größerer Entfernung länger', () => {
    const nah = feld(14, -5, 400), fern = feld(14, -5, 1500);
    expect(schwaenzeldauer(fern)).toBeGreaterThan(schwaenzeldauer(nah));
    const ende = tanzschritt(nah, schwaenzeldauer(nah));
    expect(Math.atan2(ende.x, ende.y)).toBeCloseTo(tanzwinkel(nah), 1);
});
