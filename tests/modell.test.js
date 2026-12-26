import { describe, expect, it } from 'vitest';
import { regelaufgabe, SPRUENGE, Volk } from '../src/modell.js';

const laufe = (v, tage) => { for (let i = 0; i < tage * 4; i++) v.schritt(); return v; };
const drohnen = v => v.statistik().drohn;
const texte = v => v.ereignisse.map(e => e.text).join('\n');

describe('Altersstufen', () => {
    it.each([[1, 'putzen'], [3, 'putzen'], [4, 'ammen'], [11, 'ammen'], [12, 'bauen'], [17, 'bauen'], [18, 'wache'], [19, 'wache'], [20, 'sammeln'], [38, 'sammeln']])(
        'Tag %i: %s', (tag, aufgabe) => expect(regelaufgabe(tag - 1)).toBe(aufgabe));

    it('im Sommer folgen fast alle dem Regelfall', () => {
        const v = Volk.am(SPRUENGE.sommer);
        expect(v.zaehle(b => b.abweichend)).toBeLessThan(v.arbeiterinnen * 0.1);
        for (const a of ['putzen', 'ammen', 'bauen', 'wache', 'sammeln']) expect(v.statistik()[a]).toBeGreaterThan(5);
    });

    it('fehlen alle Sammlerinnen, rücken jüngere nach', () => {
        const v = Volk.am(SPRUENGE.sommer);
        v.bienen = v.bienen.filter(b => b.aufgabe !== 'sammeln');
        v.schritt();
        expect(v.zaehle(b => b.aufgabe === 'sammeln' && b.abweichend)).toBeGreaterThan(20);
        expect(texte(v)).toContain('früher aus');
    });
});

describe('Jahreslauf', () => {
    it('bleibt über drei ungestörte Jahre stabil', () => {
        const v = Volk.am(1);
        for (let jahr = 0; jahr < 3; jahr++) {
            laufe(v, 170);
            expect(v.arbeiterinnen).toBeGreaterThan(450);
            expect(drohnen(v)).toBeGreaterThan(5);
            laufe(v, 175);
            expect(v.arbeiterinnen).toBeGreaterThan(150);
            expect(v.arbeiterinnen).toBeLessThan(320);
            expect(drohnen(v)).toBe(0);
            expect(v.brut.length).toBe(0);
            laufe(v, 20);
        }
        expect(v.zusammenbruch).toBeNull();
    });

    it('die Drohnenschlacht vertreibt alle Drohnen', () => {
        const v = Volk.am(SPRUENGE.drohnenschlacht);
        expect(drohnen(v)).toBeGreaterThan(5);
        laufe(v, 25);
        expect(drohnen(v)).toBe(0);
        expect(v.abgaenge.some(a => a.ursache === 'vertrieben')).toBe(true);
    });

    it('jede Brutzelle ist nur einmal belegt', () => {
        const v = laufe(Volk.am(SPRUENGE.sommer), 30);
        expect(new Set(v.brut.map(b => b.zelle)).size).toBe(v.brut.length);
        expect(v.belegt.size).toBe(v.brut.length);
    });
});

describe('Störungen', () => {
    it.each(['hornisse', 'trachtmangel', 'pestizid'])('%s allein schwächt, tötet ein Sommervolk aber nicht', art => {
        const ruhig = laufe(Volk.am(SPRUENGE.sommer), 12);
        const v = Volk.am(SPRUENGE.sommer);
        expect(v.stoere(art)).toBe(true);
        laufe(v, 12);
        expect(v.arbeiterinnen + v.brut.length + v.honig * 10).toBeLessThan(ruhig.arbeiterinnen + ruhig.brut.length + ruhig.honig * 10);
        laufe(v, 60);
        expect(v.stoerungen).toEqual({});
        expect(v.zusammenbruch).toBeNull();
    });

    it('sind im Winter gesperrt', () => {
        const v = Volk.am(SPRUENGE.winter);
        expect(v.stoere('hornisse')).toBe(false);
    });

    it('ohne Vorrat verhungert das Volk, Füttern verhindert es', () => {
        const hungrig = Volk.am(SPRUENGE.fruehling);
        const gefuettert = Volk.am(SPRUENGE.fruehling);
        for (const v of [hungrig, gefuettert]) { v.honig = 0.5; v.stoere('trachtmangel'); }
        gefuettert.fuettere();
        gefuettert.fuettere();
        laufe(hungrig, 21);
        laufe(gefuettert, 21);
        expect(hungrig.zusammenbruch).toBe('hunger');
        expect(gefuettert.zusammenbruch).toBeNull();
    });
});

describe('Verlust der Königin', () => {
    it('im Sommer gelingt die Notzucht nach etwa 25 Tagen', () => {
        const v = Volk.am(SPRUENGE.sommer);
        v.stoere('koenigin');
        laufe(v, 5);
        expect(v.notzucht.phase).toBe('weiselzellen');
        expect(v.pheromon).toBeLessThan(0.1);
        laufe(v, 9);
        expect(v.koenigin.alter).toBeLessThan(2);
        expect(v.brut.some(b => b.alter < 3)).toBe(false);
        laufe(v, 13);
        expect(v.notzucht).toBeNull();
        expect(v.brut.some(b => b.alter < 3)).toBe(true);
        laufe(v, 60);
        expect(v.zusammenbruch).toBeNull();
    });

    it('im Winter fehlen junge Larven, das Volk stirbt aus', () => {
        const v = Volk.am(SPRUENGE.winter);
        v.stoere('koenigin');
        laufe(v, 3);
        expect(v.notzucht.phase).toBe('gescheitert');
        expect(v.notzucht.grund).toContain('Larven');
        laufe(v, 200);
        expect(v.zusammenbruch).toBe('koenigin');
    });

    it('ohne Drohnen bleibt die junge Königin unbegattet', () => {
        const v = Volk.am(SPRUENGE.herbst - 10);
        v.stoere('koenigin');
        laufe(v, 23);
        expect(v.notzucht.phase).toBe('gescheitert');
        expect(v.notzucht.grund).toContain('Drohnen');
    });
});

describe('Schwarm, Milben und Krankheit', () => {
    it('ein Schwarm nimmt Königin und etwa die Hälfte mit, das alte Volk erholt sich', () => {
        const v = Volk.am(140);
        const vorher = v.arbeiterinnen;
        expect(v.stoere('schwarm')).toBe(true);
        expect(v.koenigin).toBeNull();
        expect(v.arbeiterinnen / vorher).toBeGreaterThan(0.4);
        expect(v.arbeiterinnen / vorher).toBeLessThan(0.6);
        expect(v.stoere('schwarm')).toBe(false);
        laufe(v, 22);
        expect(v.notzucht).toBeNull();
        laufe(v, 330);
        expect(v.zusammenbruch).toBeNull();
    });

    it('außerhalb der Schwarmzeit bleibt das Volk zusammen', () => {
        expect(Volk.am(SPRUENGE.herbst).stoere('schwarm')).toBe(false);
    });

    it('unbehandelte Milben töten das Volk im Winter, Behandlung im August rettet es', () => {
        const krank = Volk.am(SPRUENGE.sommer);
        const behandelt = Volk.am(SPRUENGE.sommer);
        for (const v of [krank, behandelt]) { v.stoere('varroa'); laufe(v, 55); }
        behandelt.beende('varroa');
        for (const v of [krank, behandelt]) laufe(v, 260);
        expect(krank.zusammenbruch).toBe('varroa');
        expect(behandelt.zusammenbruch).toBeNull();
    });

    it('Kalkbrut kostet Larven, das Volk überlebt', () => {
        const v = Volk.am(SPRUENGE.sommer);
        const vorher = v.statistik().larve;
        v.stoere('krankheit');
        laufe(v, 13);
        expect(v.statistik().larve).toBeLessThan(vorher * 0.8);
        laufe(v, 60);
        expect(v.zusammenbruch).toBeNull();
    });
});
