import { Vector3 } from 'three';
import { BAUZONE, BRUTMITTE, BRUTZONE, DROHNENPLATZ, HONIGZONE, TANZBODEN, ZELLEN } from './wabe.js';
import { brutstadium } from './modell.js';
import { FELDER, FLUGLOCH, tanzdauer, tanzschritt } from './tanz.js';
import { BLUETEN } from './wiese.js';

const BODEN = FLUGLOCH.y;
const VOR = new Vector3(0, 0, 1);
const HOCH = new Vector3(0, 1, 0);
const ABSTAND = 0.44;
const HOFSTAAT = 9;
const TANZENDE_MAX = 4;
const KUGEL_BIENEN = 45;
export const KUGELORT = new Vector3(14, 2.5, 0.7);
// Ast des Apfelbaums, an dem ein ausgezogener Schwarm Rast macht
export const SCHWARMAST = { x: 21.6, y: 6.6, z: -11 };

const zwischen = (a, b) => a + Math.random() * (b - a);
const aus = liste => liste[Math.floor(Math.random() * liste.length)];
const punkt = (x, y, z, ort) => ({ x, y, z, ort });
const wabe = (x, y) => punkt(x, y, 0.03, 'wabe');
// Bienen verlassen die Wabe über ihre Unterkante und laufen am Boden zum Flugloch.
const kante = () => { const x = zwischen(8, 10.8); return [wabe(x, 2.75), punkt(x + 0.4, BODEN, zwischen(0.3, 0.9), 'brett')]; };
const hinaus = () => [...kante(), punkt(13, BODEN, zwischen(0.1, 1.1), 'brett')];
const hinein = () => [punkt(12.6, BODEN, zwischen(0.1, 1.1), 'brett'), ...kante().reverse()];
const anflug = () => [punkt(zwischen(17, 20), zwischen(3.5, 6), zwischen(-1.5, 3), 'luft'), punkt(zwischen(13.4, 14.6), BODEN, zwischen(-0.4, 1.6), 'brett')];

const zielpunkt = new Vector3();
const richtung = new Vector3();

/** Bewegt die sichtbaren Körper. Alter, Aufgabe und Tod bestimmt allein das Modell. */
/** Hält einen Punkt im Bereich, den diese Biene betreten darf. Laufziele müssen darin liegen, sonst kommt sie nie an. */
const aufWabe = (k, p) => {
    const rand = k.takt * 0.12;
    p.x = Math.min(10.9 - rand, Math.max(-10.9 + rand, p.x));
    p.y = Math.min(14.7 - rand, Math.max(2.6 + rand, p.y));
    return p;
};

export class Schwarm
{
    constructor()
    {
        this.koerper = new Map();
        this.geister = [];
        this.zeit = 0;
        this.nacht = false;
        this.kugel = null;
        // Um diesen Punkt der Wabe machen die Bienen Platz, damit man hineinsehen kann.
        this.frei = null;
        this.hornissen = [0, 1, 2].map(i => ({ p: new Vector3(30, 12, i * 4), f: new Vector3(-1, 0, 0), u: HOCH.clone(), beute: null, i }));
    }

    setze(volk)
    {
        this.koerper.clear();
        this.geister = [];
        this.kugel = this.frei = null;
        this.volk = volk;
        for (const b of volk.bienen) this.platziere(this.neuerKoerper(b));
    }

    neuerKoerper(biene)
    {
        const k = {
            biene, p: new Vector3(BRUTMITTE.x, BRUTMITTE.y, 0.03), f: new Vector3(Math.random() - 0.5, Math.random() - 0.5, 0).normalize(), u: VOR.clone(), v: new Vector3(),
            weg: [], rest: zwischen(0, 2), status: 'ist gerade geschlüpft', ort: 'wabe', phase: 'heim', feld: Math.floor(Math.random() * FELDER.length),
            flug: 0, lauf: 0, pollen: 0, gross: 1, takt: Math.random() * 6.3, tanz: null, hof: -1, blick: null,
        };
        this.koerper.set(biene.id, k);
        return k;
    }

    platziere(k)
    {
        const { biene } = k;
        if (biene.kaste === 'koenigin') return;
        const z = biene.kaste === 'drohn' ? { x: DROHNENPLATZ.x + zwischen(-2.5, 2.5), y: DROHNENPLATZ.y + zwischen(-2.5, 2.5) }
            : biene.aufgabe === 'sammeln' ? { x: TANZBODEN.x + zwischen(-4, 3), y: TANZBODEN.y + zwischen(-1.5, 3) }
            : biene.aufgabe === 'bauen' ? aus(BAUZONE) : aus(BRUTZONE);
        k.p.set(z.x, z.y, 0.03);
        if (this.volk.kalt) { this.traubenplatz(k, zwischen(0, 1), 1); return; }
        if (biene.aufgabe === 'wache') this.wachposten(k, true);
        if (biene.aufgabe === 'sammeln' && this.volk.flugwetter && Math.random() < 0.45 * this.volk.tracht) {
            const b = aus(BLUETEN[k.feld]);
            k.p.set(b.x, b.y + 0.05, b.z);
            k.u.copy(HOCH);
            k.ort = 'bluete';
            k.phase = 'bluete';
            k.status = 'sammelt Nektar und Pollen';
            k.rest = zwischen(0, 6);
            if (Math.random() < 0.4) this.flugHeim(k);
        }
    }

    abgleichen()
    {
        const { volk } = this;
        for (const { biene, ursache } of volk.abgaenge) {
            const k = this.koerper.get(biene.id);
            if (!k) continue;
            this.koerper.delete(biene.id);
            Object.assign(k, { ursache, zeit: 0, weg: [], tanz: null, hof: -1, blick: null });
            if (ursache === 'vertrieben' && k.ort !== 'luft') {
                k.weg = [...(k.ort === 'wabe' ? hinaus() : []), punkt(zwischen(14.4, 15), BODEN, zwischen(-0.8, 1.8), 'brett')];
                k.status = 'wird aus der Beute gedrängt';
                k.treiber = this.naechste(k, b => b.aufgabe === 'bauen' || b.aufgabe === 'wache', 2);
            }
            if (ursache === 'schwarm') {
                const w = Math.random() * 6.3, h = Math.random(), r = Math.sqrt(Math.random()) * 0.85 * Math.sin(Math.PI * (0.15 + 0.8 * h));
                k.kugel = null;
                k.status = 'zieht mit dem Schwarm aus';
                k.weg = [...(k.ort === 'wabe' ? hinaus() : []), punkt(zwischen(15, 22), zwischen(5, 11), zwischen(-6, 4), 'luft'),
                    punkt(SCHWARMAST.x + Math.cos(w) * r, SCHWARMAST.y - h * 2.3, SCHWARMAST.z + Math.sin(w) * r, 'bluete')];
                if (k.biene.kaste === 'koenigin') this.schwarmEnde = this.zeit + 42;
            }
            if (this.geister.length < 150 || ursache === 'schwarm') this.geister.push(k);
        }
        volk.abgaenge = [];
        for (const b of volk.bienen) {
            if (this.koerper.has(b.id)) continue;
            const k = this.neuerKoerper(b);
            const zelle = ZELLEN[b.zelle];
            if (zelle) k.p.set(zelle.x, zelle.y, 0.03);
        }
    }

    naechste(k, pruefung, anzahl)
    {
        return [...this.koerper.values()]
            .filter(x => x.ort === 'wabe' && x.hof < 0 && !x.tanz && !x.biene.begleitet && !x.kugel && x.biene.kaste === 'arbeiterin' && pruefung(x.biene))
            .sort((a, b) => a.p.distanceToSquared(k.p) - b.p.distanceToSquared(k.p)).slice(0, anzahl);
    }

    geheZu(k, x, y, status, rest = zwischen(2, 5))
    {
        k.weg = [...(k.ort === 'wabe' ? [] : hinein()), aufWabe(k, wabe(x, y))];
        k.status = status;
        k.rest = rest;
        k.blick = null;
    }

    wachposten(k, sofort = false)
    {
        const aussen = this.volk.stoerungen.hornisse || k.biene.id % 2;
        const ziel = aussen ? punkt(zwischen(13, 15), BODEN, zwischen(-1.1, 2.1), 'brett') : wabe(zwischen(8.4, 10.7), zwischen(2.9, 4.4));
        k.status = this.volk.stoerungen.hornisse ? 'verteidigt das Flugloch gegen Hornissen' : 'kontrolliert Heimkehrerinnen am Flugloch';
        k.rest = zwischen(3, 8);
        if (sofort) {
            k.p.copy(ziel);
            k.ort = ziel.ort;
            k.u.copy(aussen ? HOCH : VOR);
            k.f.set(1, 0, 0);
            return;
        }
        if (aussen) k.weg = [...(k.ort === 'wabe' ? hinaus() : []), ziel];
        else this.geheZu(k, ziel.x, ziel.y, k.status, k.rest);
    }

    flugHeim(k)
    {
        k.phase = 'zurueck';
        k.status = k.pollen || k.ort === 'bluete' ? 'fliegt beladen zum Stock zurück' : 'fliegt zum Stock zurück';
        k.weg = [...anflug(), ...hinein()];
    }

    rundflug(k, status)
    {
        k.status = status;
        k.rest = zwischen(4, 10);
        k.weg = [...hinaus(), ...Array.from({ length: 5 }, () => punkt(zwischen(20, 40), zwischen(11, 17), zwischen(-18, 6), 'luft')), ...anflug(), ...hinein()];
    }

    fliegtAus(k, status = 'fliegt zur Blüte')
    {
        const b = aus(BLUETEN[k.feld]);
        const mitte = punkt((FLUGLOCH.x + b.x) / 2 + zwischen(-2, 2), zwischen(4.5, 8), b.z / 2 + zwischen(-2.5, 2.5), 'luft');
        k.phase = 'hin';
        k.status = status;
        k.weg = [...(k.ort === 'wabe' ? hinaus() : []), mitte, punkt(b.x, b.y + 1.2, b.z, 'luft'), punkt(b.x, b.y + 0.05, b.z, 'bluete')];
    }

    tanze(k, x = TANZBODEN.x + zwischen(-2.2, 2), y = TANZBODEN.y + zwischen(-0.6, 2.4))
    {
        k.phase = 'tanz';
        k.tanz = { t: 0, x, y, laeuft: false };
        this.geheZu(k, x, y, 'sucht auf der Wabe einen Platz zum Tanzen', 0);
    }

    get flugzeit() { return this.volk.flugwetter && !this.nacht; }

    /** Abends kommen alle heim, morgens wachen die Sammlerinnen nach und nach auf. */
    setzeNacht(an)
    {
        this.nacht = an;
        for (const k of this.koerper.values()) {
            if (!an) { k.rest = Math.min(k.rest, zwischen(0, 6)); continue; }
            if (k.ort === 'luft' || k.ort === 'bluete') {
                if (k.biene.kaste === 'arbeiterin') this.flugHeim(k);
                else { k.weg = [...anflug(), ...hinein()]; k.status = 'fliegt nach Hause'; }
            } else if (k.phase === 'hin' || k.phase === 'tanz' || k.weg.some(w => w.ort === 'luft')) {
                k.tanz = null;
                k.phase = 'heim';
                this.geheZu(k, TANZBODEN.x + zwischen(-3, 3), TANZBODEN.y + zwischen(-1.5, 3), 'sucht einen Schlafplatz', 0);
            }
        }
    }

    /** Viele Arbeiterinnen umschließen eine Hornisse und erhitzen sie. */
    starteHitzekugel()
    {
        const h = this.hornissen.find(x => !x.tot);
        if (!this.volk.stoerungen.hornisse || this.kugel || !h) return false;
        this.kugel = { h, zeit: 0 };
        const helfer = [...this.koerper.values()]
            .filter(k => k.biene.kaste === 'arbeiterin' && !k.biene.begleitet && k.hof < 0 && k.ort !== 'luft' && k.ort !== 'bluete')
            .sort((a, b) => a.p.distanceToSquared(KUGELORT) - b.p.distanceToSquared(KUGELORT)).slice(0, KUGEL_BIENEN);
        helfer.forEach((k, i) => {
            const y = 1 - 2 * (i + 0.5) / helfer.length, w = i * 2.39996, r = Math.sqrt(1 - y * y);
            k.kugel = new Vector3(Math.cos(w) * r, y, Math.sin(w) * r);
            k.weg = k.ort === 'wabe' ? hinaus() : [];
            k.tanz = k.blick = null;
            k.phase = 'heim';
            k.eile = true;
            k.status = 'heizt in der Hitzekugel mit ihren Flugmuskeln';
        });
        return true;
    }

    bewegeKugel(dt)
    {
        if (!this.kugel || (this.kugel.zeit += dt) < 22) return;
        this.kugel.h.tot = true;
        this.kugel = null;
        for (const k of this.koerper.values()) {
            if (!k.kugel) continue;
            k.kugel = null;
            k.eile = false;
            k.ort = 'brett';
            this.geheZu(k, TANZBODEN.x + zwischen(-3, 3), TANZBODEN.y + zwischen(-1.5, 3), 'ruht sich von der Hitzekugel aus');
        }
        if (this.hornissen.every(h => h.tot)) this.volk.beende('hornisse');
    }

    get tanzende() { return [...this.koerper.values()].filter(k => k.tanz); }

    sammlerin(k)
    {
        const { volk } = this;
        const { biene } = k;
        switch (k.phase) {
        case 'hin':
            k.phase = 'bluete';
            k.rest = zwischen(4, 7);
            k.status = volk.tracht > 0.05 ? 'sammelt Nektar und Pollen' : 'sucht vergeblich nach Futter';
            return;
        case 'bluete':
            k.pollen = volk.tracht > 0.05 ? 1 : 0;
            return this.flugHeim(k);
        case 'zurueck':
            if (k.pollen && volk.tracht > 0.2 && !this.nacht && !k.tour && (k.biene.begleitet ? !k.hatGetanzt : Math.random() < 0.3 && this.tanzende.length < TANZENDE_MAX)) {
                k.hatGetanzt = true;
                return this.tanze(k);
            }
            // Ohne Tanz geht es direkt zum Abladen.
        case 'tanz': {
            const getanzt = k.tanz;
            k.tanz = null;
            if (k.tour && getanzt) return this.fliegtAus(k);
            k.phase = 'abladen';
            const z = aus(HONIGZONE.filter(h => h.x > 3 && h.y < 9));
            return this.geheZu(k, z.x, z.y, k.pollen ? 'übergibt Nektar und lagert Pollen ein' : 'kehrt ohne Futter heim', 3);
        }
        default:
            if (k.tour && k.phase === 'abladen') k.tour = false;
            k.phase = 'heim';
            k.pollen = 0;
        }
        if (this.nacht) return this.geheZu(k, TANZBODEN.x + zwischen(-4.5, 3), TANZBODEN.y + zwischen(-1.6, 3.5), 'schläft', zwischen(15, 40));
        if (biene.begleitet && this.flugzeit) return this.fliegtAus(k);
        const lust = volk.flugwetter ? Math.max(0.08, 0.3 + 0.6 * volk.tracht) * (volk.stoerungen.hornisse ? 0.25 : 1) * (volk.tracht > 0.05 ? 1 : 0.2) : 0;
        if (Math.random() < lust * 0.55) return this.fliegtAus(k);
        const taenzerin = aus(this.tanzende.filter(t => t.tanz.laeuft));
        if (taenzerin && Math.random() < 0.6) {
            const w = Math.random() * 6.3;
            this.geheZu(k, taenzerin.tanz.x + Math.cos(w) * 1.05, taenzerin.tanz.y + 0.4 + Math.sin(w) * 1.05, 'folgt einem Schwänzeltanz und lernt den Weg', zwischen(4, 8));
            k.blick = taenzerin;
            k.feld = taenzerin.feld;
            return;
        }
        this.geheZu(k, TANZBODEN.x + zwischen(-4.5, 3), TANZBODEN.y + zwischen(-1.6, 3.5),
            volk.stoerungen.hornisse ? 'bleibt wegen der Hornissen im Stock' : volk.tracht > 0.05 ? 'wartet auf den nächsten Ausflug' : 'wartet, draußen blüht nichts', zwischen(2, 7));
    }

    drohn(k)
    {
        const wurf = this.nacht ? 1 : Math.random();
        if (this.volk.flugwetter && this.volk.tag > 115 && wurf < 0.3) return this.rundflug(k, 'sucht auf dem Hochzeitsflug nach Königinnen');
        if (wurf < 0.65) {
            const [amme] = this.naechste(k, b => b.aufgabe === 'ammen', 1);
            if (amme && k.ort === 'wabe') {
                k.status = 'lässt sich von einer Ammenbiene füttern';
                k.rest = 8;
                k.blick = amme;
                this.geheZu(amme, k.p.x + k.f.x * 0.68, k.p.y + k.f.y * 0.68, 'füttert einen Drohn', 5);
                amme.blick = k;
                return;
            }
        }
        this.geheZu(k, DROHNENPLATZ.x + zwischen(-2.6, 2.6), DROHNENPLATZ.y + zwischen(-3, 3), this.nacht ? 'schläft' : 'ruht und wartet auf den Hochzeitsflug', this.nacht ? zwischen(15, 40) : zwischen(4, 10));
    }

    koenigin(k)
    {
        const { volk } = this;
        if (volk.notzucht) {
            if (!volk.notzucht.begattet && volk.notzucht.tage > 18 && this.flugzeit) return this.rundflug(k, 'ist auf Hochzeitsflug');
            const z = aus(BRUTZONE);
            return this.geheZu(k, z.x, z.y, volk.notzucht.begattet ? 'legt bald ihre ersten Eier' : 'wächst heran und wartet auf ihren Hochzeitsflug');
        }
        const zelle = ZELLEN[volk.letzteZelle];
        const legt = zelle && volk.statistik().ei > 0;
        const z = legt ? zelle : aus(BRUTZONE.slice(0, 200));
        this.geheZu(k, z.x, z.y, legt ? 'legt Eier und verströmt ihren Duft' : 'pausiert mit der Eiablage', 2.2);
    }

    /** Entscheidet, was eine Biene tut, sobald Weg und Verweildauer abgelaufen sind. */
    entscheide(k)
    {
        const { biene } = k;
        if (biene.kaste === 'drohn') return this.drohn(k);
        if (biene.kaste === 'koenigin') return this.koenigin(k);
        if (biene.aufgabe === 'sammeln' || k.phase !== 'heim') return this.sammlerin(k);
        if (biene.aufgabe === 'wache') return this.wachposten(k);
        if (biene.aufgabe === 'bauen') {
            const z = aus(BAUZONE);
            return this.geheZu(k, z.x + zwischen(-0.7, 0.1), z.y + zwischen(-0.6, 0.1), 'schwitzt Wachs aus und baut Zellen', zwischen(4, 9));
        }
        if (biene.aufgabe === 'ammen') {
            const larve = aus(this.volk.brut.filter(b => brutstadium(b) === 'larve'));
            const z = larve ? ZELLEN[larve.zelle] : aus(BRUTZONE);
            return this.geheZu(k, z.x, z.y, larve ? 'füttert eine Larve' : 'wärmt das Brutnest');
        }
        const z = aus(BRUTZONE);
        this.geheZu(k, z.x, z.y, biene.aufgabe === 'putzen' ? 'putzt eine Zelle für das nächste Ei' : 'schont ihre Kräfte für den Winter', biene.aufgabe === 'putzen' ? zwischen(2, 5) : zwischen(6, 14));
    }

    traubenplatz(k, i, n, dt = 0)
    {
        const radius = Math.sqrt(this.volk.arbeiterinnen * 0.13 / Math.PI) + 0.4;
        const anteil = (i + 0.5) / n;
        const r = radius * Math.sqrt(anteil);
        const w = i * 2.39996 * (n === 1 ? 40 : 1) + this.zeit * 0.015;
        const schicht = (i * 0.618) % 1;
        const koenigin = k.biene.kaste === 'koenigin';
        zielpunkt.set(BRUTMITTE.x + (koenigin ? 0 : Math.cos(w) * r), BRUTMITTE.y + (koenigin ? 0 : Math.sin(w) * r), 0.03 + (koenigin ? 1.02 : (1 - anteil) * 0.85 * schicht));
        if (!dt) k.p.copy(zielpunkt);
        const weg = zielpunkt.distanceTo(k.p);
        k.p.lerp(zielpunkt, Math.min(1, dt * 1.1 / Math.max(weg, 0.3)));
        k.lauf = weg > 0.3 ? 1 : 0;
        richtung.set(BRUTMITTE.x - k.p.x + Math.sin(k.takt) * 1.5, BRUTMITTE.y - k.p.y + Math.cos(k.takt * 3) * 1.5, 0);
        this.drehe(k, richtung, VOR, dt || 1, 2);
        k.weg = [];
        k.rest = zwischen(0, 4);
        k.status = koenigin ? 'sitzt warm in der Mitte der Wintertraube' : 'zittert mit den Flugmuskeln und wärmt die Traube';
    }

    drehe(k, ziel, hoch, dt, tempo = 7)
    {
        const a = Math.min(1, dt * tempo);
        if (ziel.lengthSq() > 1e-6) {
            k.f.addScaledVector(richtung.copy(ziel).normalize(), a);
            if (k.f.lengthSq() < 0.01) k.f.set(k.u.y, k.u.z, 0.01);
            k.f.normalize();
        }
        k.u.lerp(hoch, a).normalize();
    }

    /** Ein Schritt entlang des Wegs, liefert true am Ziel. */
    folge(k, dt)
    {
        const w = k.weg[0];
        zielpunkt.copy(w);
        const strecke = zielpunkt.distanceTo(k.p);
        const fliegt = w.ort === 'luft' || k.ort === 'luft' || k.ort === 'bluete' || w.ort === 'bluete';
        if (fliegt) {
            // Vor Wegpunkten bremsen, sonst ist der Wendekreis größer als der Ankunftsradius.
            const tempo = w.ort === 'luft' ? Math.min(7, 2 + strecke * 1.4) : Math.min(6, 0.5 + strecke * 1.6);
            richtung.subVectors(zielpunkt, k.p).multiplyScalar(tempo / Math.max(strecke, 0.01));
            if (strecke > 2) richtung.y += Math.sin(this.zeit * 5 + k.takt) * 0.9;
            k.v.lerp(richtung, Math.min(1, dt * (w.ort === 'luft' ? 4 : 6)));
            k.p.addScaledVector(k.v, dt);
            k.ort = 'luft';
            k.flug = Math.min(1, k.flug + dt * 5);
            k.lauf = 0;
            // Beim Landen richtet sich der Körper waagerecht aus.
            this.drehe(k, richtung.set(k.v.x, k.v.y * (strecke < 1.5 ? 0.15 : 0.6), k.v.z), HOCH, dt, 5);
        } else {
            const tempo = k.biene.kaste === 'koenigin' ? 0.7 : k.biene.begleitet ? 2.6 : k.ursache || k.eile ? 1.7 : 1.15;
            richtung.subVectors(zielpunkt, k.p);
            k.p.addScaledVector(richtung, Math.min(1, tempo * dt / Math.max(strecke, 0.001)));
            k.lauf = 1;
            k.flug = Math.max(0, k.flug - dt * 5);
            this.drehe(k, richtung, w.ort === 'wabe' ? VOR : HOCH, dt);
        }
        if (strecke > (w.ort === 'luft' ? 1.6 : 0.16)) return false;
        k.ort = w.ort;
        k.weg.shift();
        if (k.ort !== 'luft') k.v.set(0, 0, 0);
        return true;
    }

    ruhe(k, dt)
    {
        k.lauf = 0;
        k.flug = Math.max(0, k.flug - dt * 5);
        const hoch = k.ort === 'wabe' ? VOR : HOCH;
        if (k.blick) richtung.subVectors(k.blick.p, k.p);
        else richtung.set(0, 0, 0);
        if (hoch === VOR) richtung.z = 0;
        this.drehe(k, zielpunkt.copy(richtung), hoch, dt, 4);
        k.rest -= dt;
    }

    bewege(dt)
    {
        this.zeit += dt;
        const { volk } = this;
        const koenigin = volk.koenigin && this.koerper.get(volk.koenigin.id);
        this.waehleHofstaat(koenigin, dt);
        let platz = 0;
        for (const k of this.koerper.values()) {
            if (volk.kalt && k.ort === 'wabe' && k.biene.kaste !== 'drohn' && !k.weg.some(w => w.ort !== 'wabe')) {
                k.tanz = null;
                k.phase = 'heim';
                k.flug = 0;
                k.pollen = 0;
                this.traubenplatz(k, platz++, volk.arbeiterinnen, dt);
            } else if (volk.kalt && !k.weg.length && k.ort !== 'wabe') {
                if (k.ort === 'bluete') this.flugHeim(k); else this.geheZu(k, BRUTMITTE.x, BRUTMITTE.y, 'sucht die Wintertraube');
            } else if (k.kugel && !k.weg.length) this.heize(k, dt);
            else if (k.hof >= 0) this.umringe(k, koenigin, dt);
            else if (k.weg.length) this.folge(k, dt);
            else if (k.tanz) this.tanzschritt(k, dt);
            else {
                this.ruhe(k, dt);
                if (k.rest <= 0) this.entscheide(k);
            }
        }
        if (!volk.kalt) this.halteAbstand(dt);
        this.bewegeKugel(dt);
        this.bewegeGeister(dt);
        this.bewegeHornissen(dt);
    }

    heize(k, dt)
    {
        const { h } = this.kugel;
        // Die Bienen warten auf dem Brett, bis die Hornisse nah genug ist.
        const nah = h.p.distanceTo(KUGELORT) < 0.5;
        zielpunkt.copy(k.kugel).multiplyScalar(nah ? 0.62 : 1.3).add(KUGELORT);
        if (!nah) zielpunkt.y = BODEN;
        k.p.lerp(zielpunkt, Math.min(1, dt * 3));
        k.p.x += Math.sin(this.zeit * 45 + k.takt) * 0.012;
        k.lauf = 0.5;
        k.flug = 0;
        k.ort = 'brett';
        this.drehe(k, new Vector3(-k.kugel.z, 0.2, k.kugel.x), nah ? k.kugel : HOCH, dt, 6);
    }

    tanzschritt(k, dt)
    {
        const feld = FELDER[k.feld];
        const t = k.tanz;
        t.laeuft = true;
        t.t += dt;
        if (t.t >= tanzdauer(feld)) return this.sammlerin(k);
        const s = tanzschritt(feld, t.t);
        zielpunkt.set(t.x + s.x, t.y + s.y, 0.05);
        k.p.lerp(zielpunkt, Math.min(1, dt * 25));
        this.drehe(k, new Vector3(s.fx, s.fy, 0), VOR, dt, 25);
        k.lauf = 1;
        k.flug = s.schwaenzelt ? 0.25 : 0;
        k.schwaenzelt = s.schwaenzelt;
        k.status = `tanzt: ${feld.name}, etwa ${feld.meter} m entfernt`;
    }

    waehleHofstaat(koenigin, dt)
    {
        this.hofUhr = (this.hofUhr ?? 0) - dt;
        if (this.hofUhr > 0) return;
        this.hofUhr = 0.7;
        const bisher = [...this.koerper.values()].filter(k => k.hof >= 0);
        const besteht = koenigin && !this.volk.kalt && koenigin.ort === 'wabe' && (!this.volk.notzucht || this.volk.notzucht.begattet);
        const belegt = new Set();
        for (const k of bisher) {
            // Der Hofstaat wechselt laufend.
            if (besteht && k.biene.aufgabe === 'ammen' && Math.random() > 0.04 && !belegt.has(k.hof)) belegt.add(k.hof);
            else { k.hof = -1; k.rest = 0; }
        }
        if (!besteht) return;
        const neue = this.naechste(koenigin, b => b.aufgabe === 'ammen', HOFSTAAT - belegt.size);
        for (let i = 0; i < HOFSTAAT; i++) {
            if (belegt.has(i)) continue;
            const k = neue.pop();
            if (!k) break;
            Object.assign(k, { hof: i, weg: [], blick: null, status: 'gehört gerade zum Hofstaat, füttert und putzt die Königin' });
        }
    }

    umringe(k, koenigin, dt)
    {
        if (!koenigin) { k.hof = -1; return; }
        const w = (k.hof + 0.5) / HOFSTAAT * Math.PI * 2;
        const laengs = Math.cos(w) * 0.98, quer = Math.sin(w) * 0.68;
        const { f, p } = koenigin;
        zielpunkt.set(p.x + f.x * laengs - f.y * quer, p.y + f.y * laengs + f.x * quer, 0.03);
        const weg = zielpunkt.distanceTo(k.p);
        k.p.lerp(zielpunkt, Math.min(1, dt * 1.5 / Math.max(weg, 0.35)));
        k.lauf = weg > 0.12 ? 1 : 0;
        k.flug = 0;
        this.drehe(k, new Vector3(p.x - k.p.x, p.y - k.p.y, 0), VOR, dt, 6);
    }

    /** Bienen auf der Wabe weichen einander aus. Ein Raster hält die Nachbarsuche billig. */
    halteAbstand(dt)
    {
        const raster = new Map();
        const auf = [];
        for (const k of this.koerper.values()) {
            // Wer zum Flugloch unterwegs ist, klettert über die anderen hinweg.
            if (k.ort !== 'wabe' || k.tanz || k.weg.length > 1) continue;
            const s = Math.floor(k.p.x / ABSTAND) * 1000 + Math.floor(k.p.y / ABSTAND);
            if (raster.has(s)) raster.get(s).push(k); else raster.set(s, [k]);
            auf.push([k, s]);
        }
        const druck = Math.min(1, dt * 5);
        for (const [k, s] of auf) {
            if (this.frei && k.biene.kaste !== 'koenigin' && !k.biene.begleitet) {
                const x = k.p.x - this.frei.x, y = k.p.y - this.frei.y, d = Math.hypot(x, y) || 1;
                if (d < 1) { k.p.x += x / d * dt * 2.5; k.p.y += (y / d + 0.1) * dt * 2.5; }
            }
            if (k.hof >= 0 || k.biene.kaste === 'koenigin') continue;
            for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
                for (const n of raster.get(s + dx * 1000 + dy) ?? []) {
                    if (n === k) continue;
                    const x = k.p.x - n.p.x, y = k.p.y - n.p.y;
                    const d = Math.hypot(x, y);
                    if (d >= ABSTAND || d < 1e-4) continue;
                    const schub = (ABSTAND - d) / d * (k.weg.length ? 0.2 : 0.5) * druck;
                    k.p.x += x * schub;
                    k.p.y += y * schub;
                }
            }
            // Jede hält etwas anderen Randabstand, sonst stehen sie an der Kante in Reih und Glied.
            aufWabe(k, k.p);
        }
    }

    bewegeGeister(dt)
    {
        for (const g of this.geister) {
            if (g.weg.length) {
                this.folge(g, dt);
                for (const [i, t] of (g.treiber ?? []).entries()) {
                    if (!this.koerper.has(t.biene.id) || t.ort !== 'wabe' || g.ort !== 'wabe') continue;
                    t.weg = [wabe(g.p.x - g.f.x * 0.5 + (i - 0.5) * 0.4, g.p.y - g.f.y * 0.5)];
                    t.status = 'drängt einen Drohn hinaus';
                    t.rest = 0.5;
                    t.blick = g;
                    t.eile = true;
                }
                if (!g.weg.length || g.ort !== 'wabe') for (const t of g.treiber ?? []) t.eile = false;
                continue;
            }
            g.zeit += dt;
            if (g.ursache === 'schwarm') {
                if (g.fort) { g.gross = 0; continue; }
                if (this.zeit > this.schwarmEnde) {
                    g.fort = true;
                    g.status = 'fliegt zum neuen Zuhause';
                    g.weg = [punkt(zwischen(10, 24), zwischen(13, 18), zwischen(-30, -22), 'luft'), punkt(zwischen(-75, -60), zwischen(30, 40), -130, 'luft')];
                    continue;
                }
                g.flug = Math.max(0, g.flug - dt * 4);
                g.lauf = 0.3;
                this.drehe(g, new Vector3(Math.sin(g.takt) * 0.6, 1, Math.cos(g.takt) * 0.6), new Vector3(g.p.x - SCHWARMAST.x, 0.05, g.p.z - SCHWARMAST.z).normalize(), dt, 4);
                continue;
            }
            const draussen = g.p.x > 12.2;
            if (g.ursache === 'hornisse' && draussen && g.p.x < 24) {
                g.jaeger ??= this.hornissen.find(h => !h.beute && !h.tot && this.kugel?.h !== h) ?? this.hornissen[2];
                if (g.zeit < 2.5 && g.jaeger.p.distanceTo(g.p) > 0.7) g.jaeger.beute = g;
                else { g.p.copy(g.jaeger.p).y -= 0.35; g.zeit = Math.max(g.zeit, 2.5); g.jaeger.beute = null; }
            } else {
                const grund = draussen && !(g.p.x < 15.2 && g.p.y > 1.6 && Math.abs(g.p.z - 0.5) < 1.9 && g.ursache !== 'vertrieben') ? 0.12 : BODEN;
                if (g.ursache === 'vertrieben' && draussen && g.p.x < 16) g.p.x += dt * 1.5;
                g.p.y = Math.max(Math.min(grund, g.p.y), g.p.y - dt * (1 + g.zeit * 6));
                if (!draussen && g.p.y > BODEN) g.p.z = Math.min(1.1, g.p.z + dt);
                this.drehe(g, new Vector3(Math.cos(g.takt), 0, Math.sin(g.takt)), new Vector3(0.3, -1, 0.2), dt, 4);
                g.flug = Math.max(0, g.flug - dt * 2);
                g.lauf = 0.4;
            }
            g.gross = Math.min(1, Math.max(0, (4.5 - g.zeit) / 1.2));
        }
        this.geister = this.geister.filter(g => g.gross > 0 || g.weg.length);
    }

    bewegeHornissen(dt)
    {
        const da = this.volk.stoerungen.hornisse && !this.nacht;
        for (const h of this.hornissen) {
            if (h.beute && !this.geister.includes(h.beute)) h.beute = null;
            const t = this.zeit * 0.6 + h.i * 2.1;
            if (!da && h.tot) { h.tot = false; h.p.set(60, 25, -30); }
            if (h.tot) { h.p.y = Math.max(0.25, h.p.y - dt * 4); h.p.x = Math.min(16.2, h.p.x + dt * 1.5); continue; }
            if (this.kugel?.h === h) zielpunkt.copy(KUGELORT);
            else if (h.beute) zielpunkt.copy(h.beute.p);
            else if (da) zielpunkt.set(17.6 + Math.sin(t) * 1.2 + h.i * 0.8, 3 + Math.sin(t * 1.7) * 0.7 + h.i * 0.6, (h.i - 1) * 2.6 + Math.cos(t * 1.3) + 0.6);
            else zielpunkt.set(60, 25, -30 + h.i * 5);
            richtung.subVectors(zielpunkt, h.p);
            h.p.addScaledVector(richtung, Math.min(1, dt * (h.beute ? 5 : 1.4)));
            this.drehe(h, new Vector3(FLUGLOCH.x - h.p.x, (FLUGLOCH.y - h.p.y) * 0.4, FLUGLOCH.z - h.p.z), HOCH, dt, 4);
        }
    }

    /** Sammlerin für die geführte Tour, möglichst jung und schon auf der Wabe. */
    starteTour()
    {
        const { volk } = this;
        if (!this.flugzeit || volk.tracht <= 0.2 || volk.stoerungen.hornisse) return null;
        const [k] = [...this.koerper.values()].filter(x => x.biene.aufgabe === 'sammeln' && x.ort === 'wabe' && x.biene.rest > 3)
            .sort((a, b) => a.p.distanceTo(TANZBODEN_V) - b.p.distanceTo(TANZBODEN_V));
        if (!k) return null;
        k.tour = true;
        k.pollen = 1;
        k.blick = null;
        this.tanze(k, TANZBODEN.x - 0.4, TANZBODEN.y + 0.8);
        return k;
    }
}

const TANZBODEN_V = new Vector3(TANZBODEN.x, TANZBODEN.y, 0);
