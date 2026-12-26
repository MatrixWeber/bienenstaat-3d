import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Schwarm } from '../src/bewegung.js';
import { KAPITEL } from '../src/leben.js';
import { SPRUENGE, STOERUNGEN, Volk } from '../src/modell.js';
import { setzeSprache, SPRACHEN, t } from '../src/sprache.js';
import { TEXTE } from '../src/texte.js';

const platzhalter = satz => (satz.match(/\{\w+\}|<\/?strong>/g) ?? []).sort();

describe('Übersetzungen', () => {
    it('jeder Satz steht in allen Sprachen mit denselben Platzhaltern', () => {
        for (const [satz, fassungen] of Object.entries(TEXTE)) {
            expect(fassungen, satz).toHaveLength(Object.keys(SPRACHEN).length - 1);
            for (const f of fassungen) {
                expect(f.trim(), satz).not.toBe('');
                expect(platzhalter(f), satz).toEqual(platzhalter(satz));
            }
        }
    });

    it('jeder deutsche Satz in Seite und Oberfläche hat eine Übersetzung', () => {
        const seite = readFileSync('index.html', 'utf8').split('<body')[1];
        const saetze = [
            ...[...seite.matchAll(/<(p|li|h1|h2|h3|summary|span|b)\b[^>]*>(.*?)<\/\1>/g)].map(m => m[2]),
            ...[...seite.matchAll(/<button[^>]*>([^<]+)</g), ...seite.matchAll(/aria-label="([^"]+)"/g)].map(m => m[1]),
            ...[...readFileSync('src/main.js', 'utf8').matchAll(/'([^'\n]*)'/g)].map(m => m[1]).filter(s => /^[A-ZÄÖÜ][a-zäöüß]+[ .:]/.test(s)),
        ].filter(s => /\p{L}{2}/u.test(s.replace(/<(?!\/?strong)[^>]*>/g, '')) && !/<(output|kbd|svg|i)\b/.test(s));
        expect(saetze.length).toBeGreaterThan(120);
        expect(saetze.filter(s => !(s in TEXTE))).toEqual([]);
    });

    it('jedes Ereignis und jede Tätigkeit aus der Simulation hat eine Übersetzung', () => {
        const gesehen = new Set([...KAPITEL.flatMap(k => [k.name, k.text]), ...Object.values(STOERUNGEN).map(s => s.name)]);
        for (const [tag, arten] of [[SPRUENGE.fruehling, ['schwarm']], [SPRUENGE.sommer, ['hornisse', 'krankheit', 'varroa', 'koenigin']], [SPRUENGE.sommer, ['trachtmangel', 'pestizid']], [SPRUENGE.herbst, ['koenigin']], [SPRUENGE.winter, []]]) {
            const volk = Volk.am(tag);
            const schwarm = new Schwarm();
            schwarm.setze(volk);
            volk.fuettere();
            for (let i = 0; i < 400; i++) {
                if (i === 20) for (const art of arten) volk.stoere(art);
                if (i === 30) schwarm.starteHitzekugel();
                if (i === 60) for (const art of arten) volk.beende(art);
                if (i === 80 || i === 90) schwarm.setzeNacht(i === 80);
                volk.schritt();
                schwarm.abgleichen();
                for (let j = 0; j < 10; j++) schwarm.bewege(0.05);
                for (const k of schwarm.koerper.values()) if (k.status) gesehen.add(k.status);
            }
            for (const e of volk.ereignisse) gesehen.add(e.text);
        }
        expect(gesehen.size).toBeGreaterThan(50);
        expect([...gesehen].filter(s => !(s in TEXTE))).toEqual([]);
    }, 60000);

    it('beugt Tage in jeder Sprache richtig', () => {
        const satz = (kuerzel, tage) => { setzeSprache(kuerzel); return t('Beenden (noch {tage})', { tage }); };
        expect([satz('en', 1), satz('de', 2), satz('es', 2)]).toEqual(['Stop (1 day left)', 'Beenden (noch 2 Tage)', 'Terminar (quedan 2 días)']);
        expect([1, 3, 5].map(n => satz('ru', n))).toEqual(['Закончить (ещё 1 день)', 'Закончить (ещё 3 дня)', 'Закончить (ещё 5 дней)']);
    });
});

describe('Sprachwahl', () => {
    afterEach(() => vi.unstubAllGlobals());

    async function lade(search, gemerkt = null)
    {
        const speicher = { getItem: () => gemerkt, setItem: vi.fn() };
        const history = { replaceState: vi.fn() };
        vi.stubGlobal('location', { search });
        vi.stubGlobal('localStorage', speicher);
        vi.stubGlobal('history', history);
        vi.resetModules();
        return { ...await import('../src/sprache.js'), speicher, history };
    }

    it('?lang= geht vor der gemerkten Sprache und wird gemerkt, Unbekanntes zählt nicht', async () => {
        const { aktuelleSprache, speicher } = await lade('?lang=de', 'es');
        expect(aktuelleSprache()).toBe('de');
        expect(speicher.setItem).toHaveBeenCalledWith('bienenstaat-sprache', 'de');
        expect((await lade('?lang=xx', 'es')).aktuelleSprache()).toBe('es');
        expect((await lade('')).aktuelleSprache()).toBe('en');
    });

    it('ein Wechsel in der App ersetzt ?lang= in der Adresse', async () => {
        const { setzeSprache, history } = await lade('?lang=de');
        setzeSprache('ru');
        expect(history.replaceState).toHaveBeenCalledWith(null, '', '?lang=ru');
    });
});
