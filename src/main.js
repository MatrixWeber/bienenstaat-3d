import './style.css';
import { AUFGABEN, MASSSTAB, SCHRITT, SPRUENGE, STOERUNGEN, Volk } from './modell.js';
import { FARBEN, uniforms } from './bienen.js';
import { KUGELORT, Schwarm, SCHWARMAST } from './bewegung.js';
import { KAPITEL, kapitelAm, SCHLUPFTAG } from './leben.js';
import { Szene } from './szene.js';
import { aktuelleSprache, setzeSprache, SPRACHEN, t, tage, zahl } from './sprache.js';
import { TEXTE } from './texte.js';
import { ZELLEN } from './wabe.js';
import { Vector3 } from 'three';

const TAGESDAUER = 5;
const BREMSE = 12;
const TEMPI = [[0, 'Pause'], [1, '1×'], [3, '3×'], [10, '10×']];
const NAMEN = {
    putzen: 'Putzbiene', ammen: 'Ammenbiene', bauen: 'Baubiene', wache: 'Wächterin', sammeln: 'Sammlerin', winter: 'Winterbiene',
    drohn: 'Drohn', koenigin: 'Königin', arbeiterin: 'Arbeiterin',
};
const MEHRZAHL = { putzen: 'Putzbienen', ammen: 'Ammenbienen', bauen: 'Baubienen', wache: 'Wächterinnen', sammeln: 'Sammlerinnen', winter: 'Winterbienen', drohn: 'Drohnen', koenigin: 'Königin' };
const TAGE = { putzen: [1, 3], ammen: [4, 11], bauen: [12, 17], wache: [18, 19], sammeln: [20, 40] };
const TODESURSACHEN = {
    alter: 'Sie hat ihr natürliches Lebensende erreicht.', hornisse: 'Eine Hornisse hat sie erbeutet.', pestizid: 'Sie ist am Gift auf der Wiese gestorben.',
    hunger: 'Sie ist verhungert.', kaelte: 'Die Traube war zu klein, um sie zu wärmen.', vertrieben: 'Die Arbeiterinnen haben ihn aus dem Stock gedrängt. Vor dem Winter brauchen sie keine Drohnen mehr.', verlust: 'Die Königin ist verschwunden.',
    varroa: 'Die Varroamilbe hat sie so geschwächt, dass sie zu früh gestorben ist.', schwarm: 'Lebt weiter: Diese Biene ist mit dem Schwarm ausgezogen und sucht ein neues Zuhause.',
};
const ENDE = {
    koenigin: 'Es gab keine Königin mehr, die Eier legt. Ohne neue Eier wächst niemand nach, und nach einigen Wochen stirbt die letzte Generation.',
    hunger: 'Der Honigvorrat war aufgebraucht. Ein großes Volk braucht jeden Tag Futter, auch wenn draußen nichts blüht. Rechtzeitiges Füttern hätte geholfen.',
    pestizid: 'Zu viele Sammlerinnen und Larven sind durch das Gift gestorben.',
    hornisse: 'Die Hornissen haben zu viele Sammlerinnen erbeutet und den Rest am Sammeln gehindert.',
    varroa: 'Die Milben haben zu viele junge Bienen geschwächt. Imker behandeln ihre Völker deshalb jedes Jahr, am besten im Spätsommer.',
    krankheit: 'Zu viele Larven sind an der Krankheit gestorben.',
    kaelte: 'Das Volk war zu klein für den Winter. Eine kleine Traube kann sich nicht warm halten.',
    alter: 'Es sind mehr Bienen gestorben als nachgewachsen.',
};
const STOERTEXTE = {
    hornisse: 'Hornissen fangen Bienen vor dem Eingang.',
    trachtmangel: 'Alle Blumen verwelken. Reicht der Honig?',
    pestizid: 'Jemand sprüht Gift gegen Insekten.',
    krankheit: 'Ein Pilz befällt die Larven: Kalkbrut.',
    varroa: 'Winzige Milben saugen an den Bienen. Das ist die größte Gefahr für Honigbienen bei uns.',
    koenigin: 'Schaffen es die Bienen, eine neue Königin aufzuziehen?',
    schwarm: 'Es ist eng im Stock. Das halbe Volk zieht aus.',
};
const TOURTEXTE = {
    suche: 'Diese Sammlerin hat ein gutes Blumenfeld gefunden. Sie sucht sich einen Platz zum Tanzen.',
    tanz: 'Schwänzeltanz: Der blaue Balken zeigt ihre Richtung, der gelbe steht für die Sonne. Draußen gilt derselbe Winkel.',
    hin: 'Jetzt fliegt sie selbst wieder los, an den Wächterinnen vorbei zum Blumenfeld.',
    bluete: 'Sie saugt Nektar und sammelt Pollen. Nebenbei bestäubt sie die Blüte.',
    zurueck: 'Mit gelben Pollenpaketen an den Hinterbeinen geht es heim.',
    abladen: 'Im Stock gibt sie den Nektar an jüngere Bienen weiter. Sie machen daraus Honig.',
};
const AUFTAKT = {
    Frühling: 'Es ist Frühling. Die Blumen blühen, und die Königin legt viele Eier.',
    Sommer: 'Es ist Sommer. Der Stock ist voll, und die Bienen sammeln Vorrat für den Winter.',
    Herbst: 'Es ist Herbst. Jetzt schlüpfen Winterbienen. Sie leben viel länger als Sommerbienen.',
    Winter: 'Es ist Winter. Die Bienen kuscheln sich zusammen und essen ihren Honig.',
};
// Antwort auf „Wer hat das bestimmt?“ für jede Biene
const WARUM = {
    koenigin: 'Als Larve bekam sie nur Königinnenfutter (Gelée royale). Die Arbeiterinnen haben sie so aufgezogen.',
    drohn: 'Er schlüpfte aus einem unbefruchteten Ei. Er hat also keinen Vater.',
    putzen: 'Niemand. Junge Bienen putzen zuerst, weil ihr Körper noch keinen Futtersaft machen kann.',
    ammen: 'Niemand. In diesem Alter macht ihr Kopf Futtersaft, und die Larven riechen hungrig.',
    bauen: 'Niemand. In diesem Alter kommt Wachs aus ihrem Bauch.',
    wache: 'Niemand. Ihr Giftstachel ist jetzt voll bereit, und sie bleibt am Eingang.',
    sammeln: 'Niemand. Ältere Bienen fliegen aus, denn sie kennen den Weg. Tänze zeigen ihnen, wo es Futter gibt.',
    winter: 'Niemand. Sie schlüpfte im Herbst, als es kaum noch Larven zu füttern gab.',
};

const $ = id => document.getElementById(id);
const ganz = n => zahl(n, { maximumFractionDigits: 0 });
const kg = n => zahl(n, { style: 'unit', unit: 'kilogram', minimumFractionDigits: 1, maximumFractionDigits: 1 });
const datum = tag => new Date(2025, 0, Math.floor(tag)).toLocaleDateString(aktuelleSprache(), { day: 'numeric', month: 'long' });
const saison = tag => tag < 60 || tag >= 335 ? 'Winter' : tag < 152 ? 'Frühling' : tag < 244 ? 'Sommer' : 'Herbst';
const kasteVon = b => b.kaste === 'arbeiterin' ? b.aufgabe : b.kaste;

/** Zeigt einen deutschen Satz übersetzt an und merkt ihn sich für den Sprachwechsel. */
function setze(e, satz, werte)
{
    e.satz = satz;
    e.werte = werte;
    const text = t(satz, werte);
    if (text.includes('<strong>')) e.innerHTML = text;
    else if (e.textContent !== text) e.textContent = text;
}
for (const e of document.body.querySelectorAll('*')) {
    if (Object.hasOwn(TEXTE, e.innerHTML)) e.satz = e.innerHTML;
    e.beschriftung = e.getAttribute('aria-label');
}

function element(typ, text, klasse)
{
    const e = document.createElement(typ);
    if (text !== undefined) setze(e, text);
    if (klasse) e.className = klasse;
    return e;
}
function knopf(text, tun, ziel)
{
    const k = element('button', text);
    k.type = 'button';
    k.addEventListener('click', tun);
    ziel.append(k);
    return k;
}

let volk = Volk.am(SPRUENGE.sommer);
const schwarm = new Schwarm();
schwarm.setze(volk);
const szene = new Szene($('szene'), schwarm);
// Zum Nachsehen in der Browserkonsole
window.bienenstaat = { get volk() { return volk; }, schwarm, szene };

let tempo = 1, offen = 0, auswahl = null, tour = false, meldung = null, leben = null;
const einfach = () => document.body.classList.contains('einfach');

// --- Auswahl und Folgen ---

function waehle(k)
{
    meldung = null;
    auswahl = k;
    beendeFolgen();
    zeichneKarte();
}

function beendeFolgen()
{
    if (tour) { tour = false; if (auswahl) auswahl.tour = false; $('z-tanz').checked = szene.zeigeTanz = false; }
    szene.folge(null);
    $('untertitel').hidden = true;
}

function folge()
{
    szene.folge(auswahl, auswahl.biene.kaste === 'koenigin' ? 8 : 6);
    zeichneKarte();
}

function starteTour()
{
    $('stoerungen').hidePopover();
    setzeNacht(false);
    const k = schwarm.starteTour();
    if (!k) {
        zeigeUntertitel(volk.stoerungen.hornisse ? 'Wegen der Hornissen fliegt gerade kaum eine Sammlerin aus.' : 'Gerade blüht nichts, deshalb wird nicht getanzt. Spring in den Frühling oder Sommer.', 6000);
        return;
    }
    waehle(k);
    if (!tempo) setzeTempo(1);
    tour = true;
    $('z-tanz').checked = szene.zeigeTanz = true;
    szene.folge(k, 5.5);
    zeichneKarte();
}

let untertitelUhr;
function zeigeUntertitel(text, dauer)
{
    clearTimeout(untertitelUhr);
    const u = $('untertitel');
    setze(u, text);
    u.hidden = false;
    if (dauer) untertitelUhr = setTimeout(() => { u.hidden = true; }, dauer);
}

function setzeNacht(an)
{
    if (an === szene.nacht) return;
    szene.nacht = an;
    schwarm.setzeNacht(an);
    setze($('nacht'), an ? 'Tag machen' : 'Nacht machen');
    $('nacht').setAttribute('aria-pressed', an);
    if (an) zeigeUntertitel(volk.kalt ? 'Nacht im Winter. Die Bienen wärmen sich in der Traube.' : 'Gute Nacht! Die Sammlerinnen schlafen. Im Stock füttern die Ammenbienen im Dunkeln weiter.', 7000);
}

// --- Ein Bienenleben ---

function starteLeben()
{
    neuesVolk(135);
    const [ei] = volk.brut.filter(b => b.kaste === 'arbeiterin' && b.alter < 1)
        .sort((a, b) => Math.hypot(ZELLEN[a.zelle].x, ZELLEN[a.zelle].y - 8) - Math.hypot(ZELLEN[b.zelle].x, ZELLEN[b.zelle].y - 8));
    ei.begleitet = true;
    const { x, y } = ZELLEN[ei.zelle];
    leben = { id: ei.id, kapitel: null, zeit: 0, ruhe: 0, k: { p: new Vector3(x, y, 0), brut: true, biene: ei } };
    schwarm.frei = leben.k.p;
    $('leben-tafel').hidden = false;
    document.body.classList.add('erzaehlt');
    setzeTempo(1);
    folgeLeben();
    $('leben-pause').focus();
}

const folgeLeben = () => szene.folge(leben.k, { ei: 2.6, larve: 3, puppe: 2.6 }[leben.kapitel?.id ?? 'ei'] ?? 4.2);

function beendeLeben()
{
    if (!leben) return;
    leben = null;
    schwarm.frei = null;
    szene.folge(null);
    $('leben-tafel').hidden = true;
    document.body.classList.remove('erzaehlt');
    setzeTempo(1);
}

function naechstesKapitel()
{
    const { kapitel, id } = leben;
    const gleich = () => {
        const b = [...volk.brut, ...volk.bienen].find(x => x.id === id);
        return b && kapitelAm(lebenstag(b)) === kapitel;
    };
    while (gleich()) volk.schritt();
    schwarm.abgleichen();
    szene.beute.aktualisiere(volk);
    if (!tempo) setzeTempo(1);
}

const lebenstag = b => b.zelle !== undefined && volk.brut.includes(b) ? b.alter : SCHLUPFTAG + b.alter;

function erzaehle(dt)
{
    if (!leben) return;
    const { k } = leben;
    if (k.brut && !volk.brut.includes(k.biene)) {
        leben.k = schwarm.koerper.get(leben.id) ?? k;
        schwarm.frei = leben.k.p;
        folgeLeben();
        if (leben.k.brut) return;
    }
    if (leben.k.ursache) {
        setze($('leben-text'), 'Bina ist alt und müde. Ihr Leben geht zu Ende.');
        if ((leben.ende = (leben.ende ?? 0) + dt) < 4) return;
        setze($('lebensende-tage'), 'Vom Ei bis zum letzten Flug: {tage}.', { tage: Math.round(SCHLUPFTAG + leben.k.biene.alter) });
        beendeLeben();
        $('lebensende').showModal();
        return;
    }
    const tag = lebenstag(leben.k.biene);
    const kapitel = kapitelAm(tag);
    if (kapitel !== leben.kapitel) {
        leben.kapitel = kapitel;
        leben.zeit = 0;
        folgeLeben();
        [...$('leben-weg').children].forEach((li, i) => {
            const jetzt = KAPITEL.indexOf(kapitel);
            li.className = i < jetzt ? 'fertig' : i === jetzt ? 'jetzt' : '';
            if (i === jetzt) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
        });
        setze($('leben-titel'), kapitel.name);
    }
    if (tempo) leben.zeit += dt;
    // Wer sich mit Pfeiltasten oder Maus umsieht, kehrt nach kurzer Ruhe zu Bina zurück.
    leben.ruhe = szene.folgt || szene.tasten.size ? 0 : leben.ruhe + dt;
    if (leben.ruhe > 5) folgeLeben();
    if (!leben.k.brut) szene.abstand += ((leben.k.ort === 'luft' ? 8 : 4.2) - szene.abstand) * Math.min(1, dt);
    const { phase } = leben.k;
    const unterwegs = kapitel.id === 'sammeln' && leben.zeit > 7 && TOURTEXTE[phase === 'tanz' && !leben.k.tanz?.laeuft ? 'suche' : phase];
    setze($('leben-text'), unterwegs || kapitel.text);
    setze($('leben-tag'), 'Tag {n}', { n: Math.floor(tag) + 1 });
    $('leben-weg').style.setProperty('--w', (KAPITEL.indexOf(kapitel) + Math.min(1, (tag - kapitel.von) / (kapitel.bis - kapitel.von))) / KAPITEL.length);
}

function pruefeAuswahl()
{
    if (!auswahl) return;
    if (auswahl.ursache) {
        meldung = { b: auswahl.biene, ursache: auswahl.ursache };
        beendeFolgen();
        auswahl = null;
        zeichneKarte();
    } else if (tour) {
        if (!auswahl.tour) {
            beendeFolgen();
            zeigeUntertitel('Ende der Tour. Als Nächstes ruht sie sich aus oder fliegt wieder los.', 6000);
            zeichneKarte();
            return;
        }
        const p = auswahl.phase;
        zeigeUntertitel(TOURTEXTE[p === 'tanz' && !auswahl.tanz?.laeuft ? 'suche' : p] ?? '');
        szene.abstand += ((p === 'hin' || p === 'zurueck') && auswahl.ort === 'luft' ? 9 : 5.5) > szene.abstand ? 0.12 : -0.12;
    }
}

function altertext(b)
{
    if (b.kaste !== 'koenigin' || b.alter < 200) return t('Tag {n}', { n: Math.floor(b.alter) + 1 });
    return b.alter < 730 ? t('über 1 Jahr') : t('über {n} Jahre', { n: Math.floor(b.alter / 365) });
}

function zeichneKarte()
{
    const karte = $('karte');
    karte.hidden = !auswahl && !meldung;
    karte.replaceChildren();
    if (karte.hidden) return;
    const kopf = element('div', undefined, 'kopf');
    const titel = element('h2', NAMEN[kasteVon(meldung?.b ?? auswahl.biene)]);
    kopf.append(titel);
    const zu = knopf('×', () => waehle(null), kopf);
    zu.setAttribute('aria-label', t('Karte schließen'));
    karte.append(kopf);
    if (meldung) {
        const alter = meldung.b.kaste === 'koenigin' ? altertext(meldung.b) : tage(Math.floor(meldung.b.alter) + 1);
        karte.append(element('p', `${t(TODESURSACHEN[meldung.ursache])} ${t('Alter: {alter}.', { alter })}`));
        return;
    }
    const b = auswahl.biene;
    kopf.style.setProperty('--f', FARBEN[kasteVon(b)]);
    const liste = element('dl');
    for (const [name, feld] of [['Kaste', 'kaste'], ['Alter', 'alter'], ['Aufgabe', 'aufgabe'], ['Gerade', 'status']]) {
        const wert = element('dd');
        wert.dataset.feld = feld;
        const titel = element('dt', name);
        if (feld === 'kaste' || feld === 'aufgabe') titel.className = wert.className = 'profi';
        liste.append(titel, wert);
    }
    const warum = element('p', undefined, 'warum');
    warum.append(element('strong', 'Wer hat das bestimmt?'), element('span'));
    karte.append(liste, warum, element('p', '', 'hinweis'));
    knopf(szene.folgt ? 'Folgen beenden' : 'Dieser Biene folgen', () => {
        if (szene.folgt) { beendeFolgen(); zeichneKarte(); } else folge();
    }, karte).classList.add('haupt');
    fuelleKarte();
}

function fuelleKarte()
{
    if (!auswahl) return;
    const b = auswahl.biene;
    const werte = {
        kaste: t(b.kaste === 'drohn' ? 'Drohn (Männchen)' : NAMEN[b.kaste]),
        alter: altertext(b),
        aufgabe: b.kaste === 'arbeiterin' ? t(b.abweichend ? '{name} (Aushilfe)' : '{name}', { name: t(NAMEN[b.aufgabe]) }) : t({ koenigin: 'Eier legen', drohn: 'Eine Königin begatten' }[b.kaste]),
        status: t(auswahl.status),
    };
    for (const dd of $('karte').querySelectorAll('dd')) if (dd.textContent !== werte[dd.dataset.feld]) dd.textContent = werte[dd.dataset.feld];
    setze($('karte').querySelector('h2'), NAMEN[kasteVon(b)]);
    $('karte').querySelector('.kopf').style.setProperty('--f', FARBEN[kasteVon(b)]);
    const hinweis = einfach() ? '' : b.kaste === 'koenigin' ? 'Der blaue Punkt stammt vom Imker. Blau steht für Geburtsjahre, die auf 0 oder 5 enden.'
        : b.kaste === 'drohn' ? 'Drohnen haben keinen Stachel und riesige Augen, um Königinnen im Flug zu entdecken.'
        : b.winter ? 'Winterbiene: im Herbst geschlüpft, lebt mehrere Monate.'
        : b.abweichend ? 'Sie übernimmt diese Aufgabe außerhalb des üblichen Alters, weil hier Bienen fehlen.' : '';
    setze($('karte').querySelector('.hinweis'), hinweis);
    setze($('karte').querySelector('.warum span'), WARUM[kasteVon(b)]);
}

// --- Dashboard ---

function zeigeEine(passt)
{
    const passend = [...schwarm.koerper.values()].filter(k => passt(k.biene));
    if (!passend.length) return;
    waehle(passend[Math.floor(Math.random() * passend.length)]);
    folge();
}

const bewohner = Object.fromEntries([['koenigin', 'Königin', 'legt alle Eier'], ['arbeiterin', 'Arbeiterinnen', 'machen fast alles'], ['drohn', 'Drohnen', 'die Männchen']].map(([kaste, name, text]) => {
    const k = knopf('', () => zeigeEine(b => b.kaste === kaste), $('bewohner'));
    k.className = kaste;
    const wert = element('b');
    k.append(element('strong', name), wert, element('small', text));
    return [kaste, { k, wert }];
}));

const zeilen = {};
for (const g of ['koenigin', ...AUFGABEN, 'drohn']) {
    const li = element('li');
    const k = knopf('', () => zeigeEine(b => kasteVon(b) === g), li);
    k.style.setProperty('--f', FARBEN[g]);
    const wert = element('b');
    const balken = element('i');
    k.append(element('span', MEHRZAHL[g]), wert, balken);
    $('gruppen').append(li);
    zeilen[g] = { k, wert, balken };
}
const brutfelder = Object.fromEntries([['ei', 'Eier'], ['larve', 'Larven'], ['puppe', 'Puppen']].map(([s, name]) => {
    const d = element('div');
    const w = element('b');
    d.append(w, element('span', name));
    $('brut').append(d);
    return [s, w];
}));
const vorrat = Object.fromEntries([['honig', 'Honig', 30, '#ffd21f'], ['pollen', 'Pollen', 2, '#ff9d5c']].map(([s, name, max, f]) => {
    const d = element('div', undefined, 'balkenzeile');
    d.style.setProperty('--f', f);
    const w = element('b'), i = element('i');
    d.append(element('span', name), w, i);
    $('vorrat').append(d);
    return [s, { w, i, max }];
}));

function zeichneDashboard()
{
    const s = volk.statistik();
    const anzahl = { ...s, koenigin: volk.koenigin ? 1 : 0 };
    $('gesamt').textContent = ganz((s.arbeiterinnen + s.drohn) * MASSSTAB + anzahl.koenigin);
    for (const [kaste, { k, wert }] of Object.entries(bewohner)) {
        const n = kaste === 'arbeiterin' ? s.arbeiterinnen : anzahl[kaste];
        wert.textContent = kaste === 'koenigin' ? n : ganz(n * MASSSTAB);
        k.disabled = !n;
    }
    const groesste = Math.max(...AUFGABEN.map(a => s[a]), 1);
    for (const [g, z] of Object.entries(zeilen)) {
        setze(z.wert, g === 'koenigin' ? (volk.koenigin ? volk.notzucht ? 'jung' : '1' : 'fehlt') : ganz(anzahl[g] * MASSSTAB));
        z.balken.style.setProperty('--w', g === 'koenigin' ? 0 : anzahl[g] / groesste);
        z.k.disabled = !anzahl[g];
    }
    for (const [stadium, w] of Object.entries(brutfelder)) w.textContent = ganz(s[stadium] * MASSSTAB);
    for (const [name, v] of Object.entries(vorrat)) {
        v.w.textContent = kg(volk[name]);
        v.i.style.setProperty('--w', volk[name] / v.max);
    }
    $('datum').textContent = datum(volk.tag);
    const zusatz = szene.nacht ? 'nachts steht die Zeit' : szene.folgt && tempo ? 'Zeit gebremst' : '';
    $('jahr').textContent = `${t(saison(volk.tag))}, ${t('Jahr {n}', { n: volk.jahr })}${zusatz && ` · ${t(zusatz)}`}`;
    $('zeiger').style.left = `${(volk.tag - 1) / 3.65}%`;
    fuelleKarte();
    zeichneStoerungen();
}

function zeichneKurve()
{
    const { kurve } = volk;
    const linie = (feld, max, f) => {
        const p = kurve.map((k, i) => `${((i + 365 - kurve.length) / 364 * 240).toFixed(1)},${(62 - k[feld] / max * 60).toFixed(1)}`).join(' ');
        return `<polyline points="${p}" fill="none" stroke="${f}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    };
    $('kurve').innerHTML = linie('honig', 32, '#ffd21f') + linie('brut', 850, '#ff9d5c') + linie('bienen', 850, '#fff');
}

function zeichneLog()
{
    if (!volk.ereignisse.length) return;
    for (const e of volk.ereignisse) {
        const li = element('li', undefined, e.art);
        const zeit = element('time', datum(e.tag));
        zeit.tag = e.tag;
        li.append(zeit, element('span', e.text));
        $('log').prepend(li);
    }
    // In der einfachen Ansicht gibt es keine Liste, dort steht das Neueste im Bild.
    if (einfach() && !leben && !tour && !$('start').open) zeigeUntertitel(volk.ereignisse.at(-1).text, 8000);
    volk.ereignisse = [];
    while ($('log').children.length > 30) $('log').lastChild.remove();
}

// --- Steuerung ---

const tempoKnoepfe = TEMPI.map(([wert, name]) => knopf(name, () => setzeTempo(wert), $('tempo')));
function setzeTempo(neu)
{
    tempo = neu;
    setze($('leben-pause'), neu ? 'Pause' : 'Weiter');
    tempoKnoepfe.forEach((k, i) => k.setAttribute('aria-pressed', TEMPI[i][0] === neu));
}
setzeTempo(1);

function neuesVolk(tag)
{
    beendeLeben();
    waehle(null);
    setzeNacht(false);
    volk = Volk.am(tag);
    schwarm.setze(volk);
    szene.beute.aktualisiere(volk);
    $('log').replaceChildren();
    volk.melde(AUFTAKT[saison(tag)]);
    offen = 0;
    zeichneLog();
    zeichneDashboard();
    zeichneKurve();
}
for (const [s, name] of Object.entries({ fruehling: 'Frühling', sommer: 'Sommer', drohnenschlacht: 'Drohnenschlacht', herbst: 'Herbst', winter: 'Winter' })) {
    knopf(name, () => { neuesVolk(SPRUENGE[s]); if (szene.fahrt === null) szene.zeigeUebersicht(); }, $('spruenge')).className = s === 'drohnenschlacht' ? 'profi' : s;
}
$('jahresband').append(...Array.from({ length: 12 }, () => element('span')));

let hitzeknopf;
const stoerknoepfe = Object.fromEntries(['schwarm', 'koenigin', ...Object.keys(STOERUNGEN)].map(art => {
    const d = element('div', undefined, 'stoerung');
    const text = element('p', STOERTEXTE[art]);
    d.append(element('h3', STOERUNGEN[art]?.name ?? { koenigin: 'Königin weg', schwarm: 'Schwarm' }[art]), text);
    const k = knopf('Ausprobieren', () => {
        setzeNacht(false);
        if (volk.stoerungen[art]) volk.beende(art); else volk.stoere(art);
        schwarm.abgleichen();
        if (einfach()) $('stoerungen').hidePopover();
        if (art === 'schwarm') { waehle(null); szene.fahre(new Vector3(SCHWARMAST.x - 2, 8.5, 13), new Vector3(SCHWARMAST.x - 2.5, 6, SCHWARMAST.z)); }
        pruefeAuswahl();
        zeichneLog();
        zeichneDashboard();
    }, d);
    $('stoerliste').append(d);
    if (art === 'hornisse') {
        hitzeknopf = knopf('Hitzekugel zeigen', () => {
            if (!schwarm.starteHitzekugel()) return;
            $('stoerungen').hidePopover();
            waehle(null);
            szene.fahre(new Vector3(KUGELORT.x + 3.5, 5, KUGELORT.z + 8), KUGELORT);
            zeigeUntertitel('Hitzekugel: Viele Bienen umringen die Hornisse und zittern mit ihren Flugmuskeln. Innen wird es etwa 46 Grad heiß, zu heiß für die Hornisse. Das können vor allem Honigbienen in Asien. Unsere machen es selten und weniger gut.', 21000);
        }, d);
    }
    return [art, k];
}));
const PHASEN = { unbemerkt: 'Königin fehlt', weiselzellen: 'Neue Königin wächst heran', jung: 'Junge Königin ist da', gescheitert: 'Keine neue Königin' };
function zeichneStoerungen()
{
    let aktiv = volk.notzucht ? 1 : 0;
    for (const [art, k] of Object.entries(stoerknoepfe)) {
        if (art === 'koenigin') {
            k.disabled = !volk.koenigin;
            setze(k, PHASEN[volk.notzucht?.phase] ?? 'Ausprobieren');
            continue;
        }
        if (art === 'schwarm') {
            k.disabled = !volk.schwarmbereit;
            setze(k, k.disabled ? 'Nur im Mai und Juni, mit Königin' : 'Ausprobieren');
            continue;
        }
        const rest = volk.stoerungen[art];
        if (rest) aktiv++;
        setze(k, art === 'varroa' && rest ? 'Imker behandelt die Milben' : rest ? 'Beenden (noch {tage})' : volk.kalt ? 'Nicht im Winter' : 'Ausprobieren', { tage: Math.ceil(rest) });
        k.disabled = !rest && volk.kalt;
        k.setAttribute('aria-pressed', Boolean(rest));
    }
    hitzeknopf.hidden = !volk.stoerungen.hornisse;
    hitzeknopf.disabled = Boolean(schwarm.kugel);
    $('stoerknopf').textContent = `${t('Was passiert, wenn …?')}${aktiv ? ` (${aktiv})` : ''}`;
}
$('fuettern').addEventListener('click', () => { volk.fuettere(); szene.beute.aktualisiere(volk); zeichneLog(); zeichneDashboard(); });
$('tour').addEventListener('click', starteTour);
$('nacht').addEventListener('click', () => setzeNacht(!szene.nacht));
$('leben-knopf').addEventListener('click', starteLeben);
$('leben-pause').addEventListener('click', () => setzeTempo(tempo ? 0 : 1));
$('leben-weiter').addEventListener('click', naechstesKapitel);
$('leben-schluss').addEventListener('click', () => { beendeLeben(); szene.zeigeUebersicht(); });
$('leben-weg').append(...KAPITEL.map(k => element('li', k.name)));
$('wer-knopf').addEventListener('click', () => $('wer').showModal());
$('ansicht').addEventListener('click', () => {
    document.body.classList.toggle('einfach');
    setze($('ansicht'), einfach() ? 'Mehr zeigen' : 'Weniger zeigen');
    if (einfach()) setzeTempo(1);
    zeichneKarte();
});
new ResizeObserver(() => document.body.style.setProperty('--pult', `${$('pult').offsetHeight}px`)).observe($('pult'));
$('uebersicht').addEventListener('click', () => { waehle(null); szene.zeigeUebersicht(); });
$('z-farben').addEventListener('change', e => { uniforms.uMarken.value = Number(e.target.checked); });
$('z-duft').addEventListener('change', e => { szene.zeigePheromon = e.target.checked; });
$('z-tanz').addEventListener('change', e => { szene.zeigeTanz = e.target.checked; });

let gedrueckt = null;
$('szene').addEventListener('pointerdown', e => { gedrueckt = { x: e.clientX, y: e.clientY }; szene.fahrt = null; });
$('szene').addEventListener('pointermove', e => {
    if (gedrueckt && Math.hypot(e.clientX - gedrueckt.x, e.clientY - gedrueckt.y) > 5) {
        gedrueckt = null;
        if (leben) szene.folge(null);
        else if (szene.folgt) { beendeFolgen(); zeichneKarte(); }
    }
});
$('szene').addEventListener('pointerup', e => {
    if (!gedrueckt) return;
    gedrueckt = null;
    if (leben) return;
    const k = szene.treffer(e.clientX, e.clientY);
    if (k || !szene.folgt) waehle(k);
});
addEventListener('keyup', e => szene.tasten.delete(e.key));
addEventListener('blur', () => szene.tasten.clear());
addEventListener('keydown', e => {
    if (document.querySelector('dialog[open], :popover-open')) return;
    if (/^Arrow(Up|Down|Left|Right)$/.test(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        szene.tasten.add(e.key);
        szene.fahrt = null;
        if (leben) szene.folge(null);
        else if (szene.folgt) { beendeFolgen(); zeichneKarte(); }
        return;
    }
    if (e.key !== 'Escape') return;
    if (leben) beendeLeben();
    else if (szene.folgt) { beendeFolgen(); zeichneKarte(); } else waehle(null);
});

// --- Info-Panel ---

for (const [g, text] of [
    ['koenigin', 'Eine einzige. Legt im Frühsommer rund 1.000 Eier am Tag, oft mehr. Ihr Hofstaat füttert und putzt sie.'],
    ['arbeiterin', 'Viele Tausend Weibchen. Sie erledigen alles andere, und ihre Aufgabe wechselt mit dem Alter.'],
    ['drohn', 'Einige Hundert bis wenige Tausend Männchen. Sie werden gefüttert, warten auf den Hochzeitsflug und müssen im Spätsommer gehen.'],
]) {
    const dt = element('dt', NAMEN[g]);
    dt.style.setProperty('--f', FARBEN[g] ?? '#e39a2d');
    $('kasten').append(dt, element('dd', text));
}
for (const [a, [von, bis]] of Object.entries(TAGE)) {
    const d = element('div');
    d.style.setProperty('--f', FARBEN[a]);
    d.style.setProperty('--von', (von - 1) / 40);
    d.style.setProperty('--breite', (bis - von + 1) / 40);
    d.append(element('span', NAMEN[a]), element('small', a === 'sammeln' ? 'ab Tag 20' : `Tag ${von}–${bis}`), element('i'));
    $('leben').append(d);
}
if (innerWidth < 1150) for (const id of ['wissen', 'ereignisse']) $(id).open = false;
if (innerWidth < 700) $('volk').open = false;

$('start').addEventListener('close', () => { if ($('start').returnValue === 'leben') starteLeben(); });
$('lebensende').addEventListener('close', () => { if ($('lebensende').returnValue === 'nochmal') starteLeben(); else szene.zeigeUebersicht(); });
$('wer').addEventListener('close', () => { const kaste = $('wer').returnValue; $('wer').returnValue = ''; if (kaste) zeigeEine(b => b.kaste === kaste); });
$('ende').addEventListener('close', () => neuesVolk(SPRUENGE.sommer));

// --- Sprache ---

const sprachknoepfe = [...document.querySelectorAll('.sprachen')].flatMap(ziel => Object.entries(SPRACHEN).map(([kuerzel, name]) => {
    const k = knopf(kuerzel.toUpperCase(), () => { setzeSprache(kuerzel); uebersetzeSeite(); }, ziel);
    k.lang = kuerzel;
    k.title = name;
    k.setAttribute('aria-label', name);
    return k;
}));

function uebersetzeSeite()
{
    document.documentElement.lang = aktuelleSprache();
    document.title = t('Bienenstaat 3D – Die Hierarchie des Stocks');
    document.querySelector('meta[name=description]').content = t('Interaktives Lernmodell: wie ein Honigbienenvolk sich organisiert.');
    for (const e of document.body.querySelectorAll('*')) {
        if (e.satz) setze(e, e.satz, e.werte);
        if (e.beschriftung) e.setAttribute('aria-label', t(e.beschriftung));
    }
    [...$('jahresband').querySelectorAll('span')].forEach((e, i) => { e.textContent = new Date(2025, i).toLocaleDateString(aktuelleSprache(), { month: 'short' }).replace('.', ''); });
    for (const e of $('log').querySelectorAll('time')) e.textContent = datum(e.tag);
    for (const k of sprachknoepfe) k.setAttribute('aria-pressed', k.lang === aktuelleSprache());
    zeichneKarte();
    zeichneDashboard();
}

// --- Hauptschleife ---

volk.melde('Es ist Frühsommer. Das Volk ist gesund und wächst.');
szene.beute.aktualisiere(volk);
zeichneLog();
uebersetzeSeite();
zeichneKurve();
document.body.style.visibility = '';
$('start').showModal();

let vorher = performance.now(), anzeigeUhr = 0, kurvenUhr = 0;
function bild(jetzt)
{
    requestAnimationFrame(bild);
    const roh = (jetzt - vorher) / 1000;
    vorher = jetzt;
    const dt = Math.min(roh, 0.05);
    if (leben) {
        const { kapitel } = leben;
        offen += tempo && kapitel && !leben.k.ursache ? dt * (kapitel.bis - kapitel.von) / kapitel.dauer : 0;
    } else if (!szene.nacht) offen += dt / TAGESDAUER * tempo / (szene.folgt ? BREMSE : 1);
    let neu = false;
    while (offen >= SCHRITT) { offen -= SCHRITT; volk.schritt(); neu = true; }
    if (neu) {
        schwarm.abgleichen();
        szene.beute.aktualisiere(volk);
        zeichneLog();
        if (volk.zusammenbruch && !$('ende').open) {
            beendeLeben();
            beendeFolgen();
            setze($('ende-text'), ENDE[volk.zusammenbruch]);
            $('ende').showModal();
            setzeTempo(1);
        }
    }
    if (tempo) schwarm.bewege(dt);
    pruefeAuswahl();
    erzaehle(dt);
    szene.zeichne(volk, dt, leben?.k ?? auswahl);
    szene.pruefeTempo(roh);
    if ((anzeigeUhr += dt) > 0.25) { anzeigeUhr = 0; zeichneDashboard(); }
    if ((kurvenUhr += dt) > 1) { kurvenUhr = 0; zeichneKurve(); }
}
requestAnimationFrame(bild);
