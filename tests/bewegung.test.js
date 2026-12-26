import { expect, it } from 'vitest';
import { Schwarm } from '../src/bewegung.js';
import { SPRUENGE, Volk } from '../src/modell.js';

const starte = tag => { const s = new Schwarm(); s.setze(Volk.am(tag)); return s; };
const laufe = (s, sekunden) => { for (let i = 0; i < sekunden * 30; i++) s.bewege(1 / 30); };
const gueltig = s => [...s.koerper.values()].every(k => [...k.p.toArray(), ...k.f.toArray(), ...k.u.toArray()].every(Number.isFinite));

it.each(Object.entries(SPRUENGE))('%s: alle Körper bleiben gültig und passen zum Volk', (_, tag) => {
    const s = starte(tag);
    for (let i = 0; i < 40; i++) { s.volk.schritt(); s.abgleichen(); laufe(s, 1); }
    expect(s.koerper.size).toBe(s.volk.bienen.length);
    expect(gueltig(s)).toBe(true);
});

it('eine Tour-Sammlerin durchläuft Tanz, Flug, Blüte, Rückkehr und Abladen', () => {
    const s = starte(SPRUENGE.sommer);
    const k = s.starteTour();
    const phasen = [];
    for (let i = 0; i < 120 * 30 && k.tour; i++) {
        if (phasen.at(-1) !== k.phase) phasen.push(k.phase);
        s.bewege(1 / 30);
    }
    expect(k.tour).toBe(false);
    expect(phasen).toEqual(['tanz', 'hin', 'bluete', 'zurueck', 'abladen']);
});

it('Laufziele am Wabenrand sind für jede Biene erreichbar', () => {
    const s = starte(SPRUENGE.sommer);
    const k = [...s.koerper.values()].find(x => x.biene.aufgabe === 'putzen' && x.ort === 'wabe');
    k.takt = 6;
    s.geheZu(k, 10.8, 2.7, 'Test', 1000);
    laufe(s, 60);
    expect(k.weg).toHaveLength(0);
});

it('die Königin hat im Sommer einen Hofstaat, im Winter eine Traube', () => {
    const sommer = starte(SPRUENGE.sommer);
    laufe(sommer, 8);
    const koenigin = sommer.koerper.get(sommer.volk.koenigin.id);
    const nah = [...sommer.koerper.values()].filter(k => k.hof >= 0 && k.p.distanceTo(koenigin.p) < 1.6);
    expect(nah.length).toBeGreaterThanOrEqual(7);
    const winter = starte(SPRUENGE.winter);
    laufe(winter, 5);
    expect([...winter.koerper.values()].every(k => Math.hypot(k.p.x + 0.5, k.p.y - 7.4) < 4.5)).toBe(true);
});
