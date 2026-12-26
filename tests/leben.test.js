import { expect, it } from 'vitest';
import { Schwarm } from '../src/bewegung.js';
import { KAPITEL, kapitelAm, SCHLUPFTAG } from '../src/leben.js';
import { brutstadium, Volk } from '../src/modell.js';

it('eine begleitete Biene durchläuft alle Kapitel passend zu Modell und Alter, trotz Störungen', () => {
    const v = Volk.am(130);
    const ei = v.brut.find(b => b.kaste === 'arbeiterin' && b.alter < 1);
    ei.begleitet = true;
    v.stoere('pestizid');
    const kapitel = new Set();
    for (let i = 0; i < 70 * 4; i++) {
        v.schritt();
        const brut = v.brut.find(b => b.id === ei.id);
        const biene = v.bienen.find(b => b.id === ei.id);
        if (!brut && !biene) break;
        const k = kapitelAm(brut ? brut.alter : SCHLUPFTAG + biene.alter);
        expect(k.id).toBe(brut ? brutstadium(brut) : biene.aufgabe);
        kapitel.add(k.id);
    }
    expect([...kapitel]).toEqual(KAPITEL.map(k => k.id));
    expect(v.abgaenge.find(a => a.biene.id === ei.id).ursache).toBe('alter');
});

it('nachts sind alle Bienen daheim, morgens fliegen sie wieder', () => {
    const s = new Schwarm();
    s.setze(Volk.am(160));
    const laufe = sekunden => { for (let i = 0; i < sekunden * 30; i++) s.bewege(1 / 30); };
    const draussen = () => [...s.koerper.values()].filter(k => k.ort === 'luft' || k.ort === 'bluete').length;
    laufe(10);
    expect(draussen()).toBeGreaterThan(20);
    s.setzeNacht(true);
    laufe(40);
    expect(draussen()).toBe(0);
    s.setzeNacht(false);
    laufe(20);
    expect(draussen()).toBeGreaterThan(5);
});

it('die Hitzekugel tötet eine Hornisse, danach gehen alle Bienen heim', () => {
    const s = new Schwarm();
    s.setze(Volk.am(160));
    expect(s.starteHitzekugel()).toBe(false);
    s.volk.stoere('hornisse');
    for (let i = 0; i < 300; i++) s.bewege(1 / 30);
    expect(s.starteHitzekugel()).toBe(true);
    for (let i = 0; i < 24 * 30; i++) s.bewege(1 / 30);
    expect(s.hornissen.filter(h => h.tot)).toHaveLength(1);
    expect([...s.koerper.values()].some(k => k.kugel)).toBe(false);
});

it('ein Schwarm sammelt sich am Ast und verschwindet dann', () => {
    const s = new Schwarm();
    s.setze(Volk.am(150));
    s.volk.stoere('schwarm');
    s.abgleichen();
    const n = s.geister.length;
    for (let i = 0; i < 38 * 30; i++) s.bewege(1 / 30);
    expect(s.geister.filter(g => !g.weg.length).length).toBeGreaterThan(n * 0.9);
    for (let i = 0; i < 60 * 30; i++) s.bewege(1 / 30);
    expect(s.geister).toHaveLength(0);
});
