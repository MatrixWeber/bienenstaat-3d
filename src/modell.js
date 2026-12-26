import { BRUTZONE } from './wabe.js';

export const MASSSTAB = 50;
export const SCHRITT = 0.25;
export const HONIG_MAX = 30;
export const POLLEN_MAX = 2;

export const AUFGABEN = ['putzen', 'ammen', 'bauen', 'wache', 'sammeln', 'winter'];
export const STOERUNGEN = {
    hornisse: { name: 'Hornissen-Angriff', tage: 10 },
    trachtmangel: { name: 'Trachtmangel', tage: 21 },
    pestizid: { name: 'Pestizide', tage: 7 },
};
// Starttag für die Sprungtasten, 1 = 1. Januar
export const SPRUENGE = { fruehling: 105, sommer: 160, drohnenschlacht: 216, herbst: 265, winter: 345 };

const DROHN_AB = 95, DROHN_BIS = 190;
const SCHLACHT_AB = 217, SCHLACHT_BIS = 235;
const WINTERBIENEN_AB = 248;
const KAELTE_AB = 309, KAELTE_BIS = 51;
const SCHLUPF = { arbeiterin: 21, drohn: 24 };

// Eiablage je Tag in sichtbaren Eiern (1 = 50 echte)
const LEGEN = [[0, 0], [35, 0], [50, 3], [75, 7], [100, 13], [130, 20], [170, 20], [200, 17], [225, 9], [250, 5], [275, 2], [295, 0], [366, 0]];
// Angebot an Nektar und Pollen, 0 bis 1
const TRACHT = [[0, 0], [62, 0], [80, 0.4], [110, 0.8], [135, 1], [190, 1], [215, 0.6], [245, 0.4], [275, 0.15], [295, 0], [366, 0]];

export function verlauf(punkte, t)
{
    const i = Math.max(1, punkte.findIndex(p => p[0] >= t));
    const [a, b] = [punkte[i - 1], punkte[i]];
    return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
}

export function regelaufgabe(alter)
{
    const tag = Math.floor(alter) + 1;
    if (tag <= 3) return 'putzen';
    if (tag <= 11) return 'ammen';
    if (tag <= 17) return 'bauen';
    if (tag <= 19) return 'wache';
    return 'sammeln';
}

export const istKalt = tag => tag >= KAELTE_AB || tag < KAELTE_BIS;
export const brutstadium = b => b.alter < 3 ? 'ei' : b.alter < 9 ? 'larve' : 'puppe';

export function zufallsquelle(saat)
{
    let a = saat;
    return () => {
        a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

let naechsteId = 1;

export class Volk
{
    /** Typisches, ungestörtes Volk an diesem Tag: Es wird ab Neujahr bis dahin durchgerechnet. */
    static am(tag, saat = 7)
    {
        const v = new Volk(saat);
        while (v.tag < tag) v.schritt();
        v.ereignisse = [];
        v.abgaenge = [];
        return v;
    }

    constructor(saat)
    {
        this.zufall = zufallsquelle(saat);
        this.tag = 1;
        this.jahr = 1;
        this.honig = 17;
        this.pollen = 1.2;
        this.bienen = [];
        this.brut = [];
        this.belegt = new Set();
        this.eiVorrat = { arbeiterin: 0, drohn: 0 };
        this.stoerungen = {};
        this.notzucht = null;
        this.pheromon = 1;
        this.ereignisse = [];
        this.abgaenge = [];
        this.verluste = {};
        this.kurve = [];
        this.zusammenbruch = null;
        this.koenigin = this.neueBiene('koenigin', 400);
        for (let i = 0; i < 235; i++) this.neueBiene('arbeiterin', 60 + this.zufall() * 60, { winter: true });
        this.verteileAufgaben();
    }

    neueBiene(kaste, alter = 0, extra = {})
    {
        const b = { id: naechsteId++, kaste, alter, winter: false, aufgabe: null, abweichend: false, ...extra };
        if (kaste === 'arbeiterin') b.rest = b.winter ? this.tageBisFruehjahr() : 35 + this.zufall() * 7 - alter;
        if (kaste === 'drohn') b.rest = 30 + this.zufall() * 16;
        this.bienen.push(b);
        return b;
    }

    tageBisFruehjahr()
    {
        const ende = 62 + this.zufall() * 58;
        return this.tag > 150 ? 365 - this.tag + ende : ende - this.tag;
    }

    get kalt() { return istKalt(this.tag); }
    get tracht() { return this.stoerungen.trachtmangel ? 0 : verlauf(TRACHT, this.tag); }
    get flugwetter() { return !this.kalt && this.tag > 60 && this.tag < 300; }
    get drohnenschlacht() { return this.bienen.some(b => b.kaste === 'drohn') && this.drohnenUnerwuenscht(); }

    zaehle(pruefung) { return this.bienen.reduce((n, b) => n + (pruefung(b) ? 1 : 0), 0); }
    get arbeiterinnen() { return this.zaehle(b => b.kaste === 'arbeiterin'); }

    statistik()
    {
        const s = { arbeiterinnen: 0, drohn: 0, ei: 0, larve: 0, puppe: 0 };
        for (const a of AUFGABEN) s[a] = 0;
        for (const b of this.bienen) {
            if (b.kaste === 'drohn') s.drohn++;
            if (b.kaste === 'arbeiterin') { s.arbeiterinnen++; s[b.aufgabe]++; }
        }
        for (const b of this.brut) s[brutstadium(b)]++;
        return s;
    }

    melde(text, art = 'info') { this.ereignisse.push({ tag: this.tag, jahr: this.jahr, text, art }); }

    entferne(biene, ursache)
    {
        this.bienen.splice(this.bienen.indexOf(biene), 1);
        this.abgaenge.push({ biene, ursache });
        this.verluste[ursache] = (this.verluste[ursache] ?? 0) + 1;
    }

    /** Entfernt jede passende Biene mit der Tageswahrscheinlichkeit p. */
    verliere(pruefung, p, ursache)
    {
        for (const b of this.bienen.filter(pruefung)) if (this.zufall() < p * SCHRITT) this.entferne(b, ursache);
    }

    stoere(art)
    {
        if (this.zusammenbruch) return false;
        if (art === 'koenigin') {
            if (!this.koenigin) return false;
            this.entferne(this.koenigin, 'verlust');
            this.koenigin = null;
            this.notzucht = { phase: 'unbemerkt', tage: 0 };
            this.melde('Die Königin ist verschwunden. Ihr Pheromon lässt nach.', 'warnung');
            return true;
        }
        if (this.kalt || this.stoerungen[art]) return false;
        this.stoerungen[art] = STOERUNGEN[art].tage;
        this.melde({
            hornisse: 'Asiatische Hornissen lauern vor dem Flugloch. Viele Sammlerinnen bleiben im Stock.',
            trachtmangel: 'Die Wiese verblüht. Es kommen weder Nektar noch Pollen herein.',
            pestizid: 'Auf der Wiese wurde ein bienengefährliches Insektizid ausgebracht.',
        }[art], 'warnung');
        return true;
    }

    beende(art)
    {
        if (!this.stoerungen[art]) return;
        delete this.stoerungen[art];
        this.melde(`${STOERUNGEN[art].name}: vorbei.`, 'gut');
    }

    fuettere()
    {
        if (this.zusammenbruch) return;
        this.honig = Math.min(HONIG_MAX, this.honig + 3);
        this.melde(this.kalt
            ? 'Futter gegeben. Im Winter nehmen Imker dafür festen Futterteig statt Zuckerwasser.'
            : 'Zuckerwasser gefüttert. Die Bienen lagern es wie Nektar ein.', 'gut');
    }

    schritt()
    {
        if (this.zusammenbruch) return;
        const warKalt = this.kalt;
        const vortag = Math.floor(this.tag);
        this.tag += SCHRITT;
        if (this.tag >= 366) { this.tag -= 365; this.jahr++; }
        if (this.kalt && !warKalt) {
            for (const art of Object.keys(this.stoerungen)) this.beende(art);
            this.melde('Es wird kalt. Die Bienen rücken zur Wintertraube zusammen.');
        }
        if (!this.kalt && warKalt) this.melde('Die Wintertraube löst sich, das Volk wird wieder aktiv.');

        for (const art of Object.keys(this.stoerungen)) {
            this.stoerungen[art] -= SCHRITT;
            if (this.stoerungen[art] <= 0) this.beende(art);
        }
        this.altern();
        this.wirkeStoerungen();
        this.pflegeBrut();
        this.legeEier();
        this.ersetzeKoenigin();
        this.vertreibeDrohnen();
        this.verteileAufgaben();
        this.wirtschafte();
        this.pruefeUeberleben();

        if (Math.floor(this.tag) !== vortag) {
            for (const u in this.verluste) this.verluste[u] *= 0.97;
            this.kurve.push({ tag: this.tag, bienen: this.arbeiterinnen, brut: this.brut.length, honig: this.honig });
            if (this.kurve.length > 365) this.kurve.shift();
        }
    }

    altern()
    {
        for (const b of [...this.bienen]) {
            b.alter += SCHRITT;
            if (b.kaste === 'koenigin') continue;
            b.rest -= SCHRITT;
            if (b.rest <= 0) this.entferne(b, 'alter');
        }
        this.verliere(b => b.winter, 0.0018, 'alter');
        if (this.kalt && this.arbeiterinnen < 60) this.verliere(b => b.kaste === 'arbeiterin', 0.03, 'kaelte');
    }

    wirkeStoerungen()
    {
        const sammelt = b => b.aufgabe === 'sammeln';
        if (this.stoerungen.hornisse) this.verliere(sammelt, 0.03, 'hornisse');
        if (this.stoerungen.pestizid) {
            this.verliere(sammelt, 0.1, 'pestizid');
            this.verliereLarven(0.06);
        }
    }

    verliereLarven(p)
    {
        this.brut = this.brut.filter(b => {
            const stirbt = brutstadium(b) === 'larve' && this.zufall() < p * SCHRITT;
            if (stirbt) this.belegt.delete(b.zelle);
            return !stirbt;
        });
    }

    pflegeBrut()
    {
        const larven = this.brut.filter(b => brutstadium(b) === 'larve').length;
        if (larven) {
            const ammen = this.zaehle(b => b.aufgabe === 'ammen');
            const versorgt = Math.min(1, ammen * 3 / larven, this.pollen > 0 ? 1 : 0.6, this.honig > 0 ? 1 : 0.2);
            this.verliereLarven((1 - versorgt) * 0.35);
        }
        const bleibt = [];
        for (const b of this.brut) {
            b.alter += SCHRITT;
            if (b.alter < SCHLUPF[b.kaste]) { bleibt.push(b); continue; }
            this.belegt.delete(b.zelle);
            if (b.kaste === 'drohn' && !this.zaehle(x => x.kaste === 'drohn')) this.melde('Die ersten Drohnen des Jahres sind geschlüpft.');
            this.neueBiene(b.kaste, 0, { zelle: b.zelle, winter: b.kaste === 'arbeiterin' && this.tag >= WINTERBIENEN_AB });
        }
        this.brut = bleibt;
    }

    legeEier()
    {
        if (!this.koenigin || this.notzucht || this.honig <= 0) return;
        // Ein kleines Volk kann nur wenig Brut wärmen und füttern.
        let rate = Math.min(verlauf(LEGEN, this.tag), this.arbeiterinnen * 0.07);
        if (this.stoerungen.trachtmangel) rate *= 0.4;
        if (this.pollen <= 0) rate *= 0.4;
        this.eiVorrat.arbeiterin += rate * SCHRITT;
        if (this.tag > DROHN_AB && this.tag < DROHN_BIS && !this.stoerungen.trachtmangel && this.arbeiterinnen > 150) {
            this.eiVorrat.drohn += 0.45 * SCHRITT;
        }
        for (const kaste of ['arbeiterin', 'drohn']) {
            while (this.eiVorrat[kaste] >= 1) {
                this.eiVorrat[kaste]--;
                // Drohnenbrut liegt am Rand des Brutnests.
                const zelle = kaste === 'drohn'
                    ? BRUTZONE.findLast(z => !this.belegt.has(z.nr) && z.y < 6)
                    : BRUTZONE.find(z => !this.belegt.has(z.nr));
                if (!zelle) continue;
                this.belegt.add(zelle.nr);
                this.brut.push({ zelle: zelle.nr, alter: 0, kaste });
                this.letzteZelle = zelle.nr;
            }
        }
    }

    ersetzeKoenigin()
    {
        const n = this.notzucht;
        const ziel = !this.koenigin ? 0 : n ? 0.4 : 1;
        this.pheromon += (ziel - this.pheromon) * SCHRITT * 0.9;
        if (!n || n.phase === 'gescheitert') return;
        n.tage += SCHRITT;
        const scheitern = grund => {
            n.phase = 'gescheitert';
            n.grund = grund;
            this.melde(`Die Notzucht ist gescheitert: ${grund} Ohne Nachwuchs stirbt das Volk langsam aus.`, 'gefahr');
        };
        if (n.phase === 'unbemerkt' && n.tage >= 1) {
            // Eier werden rechtzeitig zu jungen Larven, deshalb zählen sie mit.
            const jung = this.brut.filter(b => b.kaste === 'arbeiterin' && b.alter <= 6);
            if (!jung.length) return scheitern('Es gibt keine jungen Larven, aus denen eine Königin werden könnte.');
            n.phase = 'weiselzellen';
            n.zellen = jung.filter((_, i) => i % Math.ceil(jung.length / 4) === 0).map(b => b.zelle);
            this.melde('Notzucht: Die Arbeiterinnen füttern junge Larven mit Gelée royale und bauen Weiselzellen.', 'warnung');
        }
        if (n.phase === 'weiselzellen' && n.tage >= 13) {
            n.phase = 'jung';
            this.koenigin = this.neueBiene('koenigin', 0, { zelle: n.zellen[0] });
            this.melde('Eine neue Königin ist geschlüpft. Sie muss noch auf Hochzeitsflug gehen.', 'gut');
        }
        if (n.phase === 'jung' && n.tage >= 21 && !n.begattet) {
            if (!this.flugwetter || !this.zaehle(b => b.kaste === 'drohn')) return scheitern('Zur Zeit des Hochzeitsflugs gibt es keine Drohnen, die Königin bleibt unbegattet.');
            n.begattet = true;
            this.melde('Die junge Königin kehrt begattet vom Hochzeitsflug zurück.', 'gut');
        }
        if (n.phase === 'jung' && n.tage >= 25) {
            this.notzucht = null;
            this.melde('Die neue Königin legt Eier. Die Notzucht ist gelungen.', 'gut');
        }
    }

    drohnenUnerwuenscht()
    {
        // Ohne begattete Königin behält ein Volk seine Drohnen länger.
        if (this.notzucht && this.notzucht.phase !== 'gescheitert') return false;
        return this.tag >= SCHLACHT_AB || STOERUNGEN.trachtmangel.tage - (this.stoerungen.trachtmangel ?? 99) > 7;
    }

    vertreibeDrohnen()
    {
        if (!this.drohnenschlacht) { this.schlachtGemeldet = false; return; }
        if (!this.schlachtGemeldet) {
            this.schlachtGemeldet = true;
            this.melde(this.tag >= SCHLACHT_AB
                ? 'Drohnenschlacht: Die Arbeiterinnen drängen die Drohnen aus der Beute.'
                : 'Das Futter ist knapp. Die Arbeiterinnen vertreiben die Drohnen vorzeitig.', 'warnung');
        }
        this.verliere(b => b.kaste === 'drohn', this.tag > SCHLACHT_BIS ? 2 : 0.22, 'vertrieben');
        if (!this.zaehle(b => b.kaste === 'drohn')) this.melde('Kein Drohn ist mehr im Volk. Das spart Vorrat für den Winter.');
    }

    verteileAufgaben()
    {
        const arbeiterinnen = this.bienen.filter(b => b.kaste === 'arbeiterin');
        for (const b of arbeiterinnen) {
            b.aufgabe = this.kalt || b.winter ? 'winter' : regelaufgabe(b.alter);
            b.abweichend = false;
        }
        if (this.kalt) return;
        // Fehlt eine Gruppe, springen Winterbienen ein, danach die im Alter nächsten Arbeiterinnen.
        const ergaenze = (aufgabe, soll, darf, ordnung) => {
            let fehlt = Math.ceil(soll) - arbeiterinnen.filter(b => b.aufgabe === aufgabe).length;
            if (fehlt <= 0) return 0;
            const reserve = arbeiterinnen.filter(b => b.aufgabe === 'winter' || darf(b))
                .sort((a, b) => (b.aufgabe === 'winter') - (a.aufgabe === 'winter') || ordnung(a, b));
            let regulaer = 0;
            for (const b of reserve.slice(0, fehlt)) {
                if (!b.winter) regulaer++;
                b.aufgabe = aufgabe;
                b.abweichend = true;
            }
            return regulaer;
        };
        const larven = this.brut.filter(b => brutstadium(b) === 'larve').length;
        const n = arbeiterinnen.length;
        ergaenze('ammen', larven / 3, b => ['bauen', 'wache', 'sammeln'].includes(b.aufgabe), (a, b) => a.alter - b.alter);
        const frueh = this.flugwetter
            ? ergaenze('sammeln', n * 0.25, b => ['bauen', 'wache'].includes(b.aufgabe) || b.aufgabe === 'ammen' && b.alter > 7 && !b.abweichend, (a, b) => b.alter - a.alter)
            : 0;
        ergaenze('wache', n * (this.stoerungen.hornisse ? 0.08 : 0.015), b => b.aufgabe === 'bauen', (a, b) => b.alter - a.alter);
        if (frueh > 5 && !this.fruehGemeldet) this.melde('Es fehlen Sammlerinnen. Jüngere Bienen fliegen früher aus als üblich.');
        this.fruehGemeldet = frueh > 5 || this.fruehGemeldet && frueh > 0;
    }

    wirtschafte()
    {
        const s = this.statistik();
        const brut = s.ei + s.larve + s.puppe;
        const fliegend = this.flugwetter ? s.sammeln * (this.stoerungen.hornisse ? 0.35 : 1) : 0;
        this.sammelerfolg = fliegend * this.tracht;
        const verbrauch = (s.arbeiterinnen + s.drohn * 3) * (this.kalt ? 0.00032 : 0.00042) + brut * 0.0003;
        const vorher = this.honig;
        this.honig = Math.min(HONIG_MAX, Math.max(0, this.honig + (this.sammelerfolg * 0.0042 - verbrauch) * SCHRITT));
        this.pollen = Math.min(POLLEN_MAX, Math.max(0, this.pollen + (this.sammelerfolg * 0.0015 - s.larve * 0.0011) * SCHRITT));
        if (this.honig < 3 && vorher >= 3) this.melde('Der Vorrat wird knapp: weniger als 3 kg Honig.', 'warnung');
        if (this.honig <= 0) {
            if (vorher > 0) this.melde('Der Vorrat ist aufgebraucht. Das Volk hungert.', 'gefahr');
            this.verliere(b => b.kaste !== 'koenigin', 0.4, 'hunger');
        }
    }

    pruefeUeberleben()
    {
        if (this.arbeiterinnen >= 12) return;
        const [staerkste] = Object.entries(this.verluste).filter(([u]) => !['alter', 'vertrieben', 'verlust'].includes(u)).sort((a, b) => b[1] - a[1]);
        this.zusammenbruch = this.notzucht ? 'koenigin' : staerkste?.[0] ?? 'alter';
        this.melde('Das Volk ist zusammengebrochen.', 'gefahr');
    }
}
