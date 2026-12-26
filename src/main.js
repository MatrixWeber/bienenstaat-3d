import './style.css';
import { AUFGABEN, MASSSTAB, SCHRITT, SPRUENGE, STOERUNGEN, Volk } from './modell.js';
import { FARBEN, uniforms } from './bienen.js';
import { Schwarm } from './bewegung.js';
import { Szene } from './szene.js';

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
    alter: 'Sie hat ihr natürliches Lebensende erreicht.', hornisse: 'Eine Hornisse hat sie erbeutet.', pestizid: 'Sie ist am Insektizid gestorben.',
    hunger: 'Sie ist verhungert.', kaelte: 'Die Traube war zu klein, um sie zu wärmen.', vertrieben: 'Er wurde in der Drohnenschlacht aus der Beute gedrängt.', verlust: 'Die Königin ist verschwunden.',
};
const ENDE = {
    koenigin: 'Es gab keine begattete Königin mehr. Ohne neue Eier wächst niemand nach, und nach einigen Wochen stirbt die letzte Generation.',
    hunger: 'Der Honigvorrat war aufgebraucht. Ein großes Volk braucht jeden Tag Futter, auch wenn draußen nichts blüht. Rechtzeitiges Füttern hätte geholfen.',
    pestizid: 'Zu viele Sammlerinnen und Larven sind durch das Insektizid gestorben.',
    hornisse: 'Die Hornissen haben zu viele Sammlerinnen erbeutet und den Rest am Sammeln gehindert.',
    kaelte: 'Das Volk war zu klein für den Winter. Eine kleine Traube kann sich nicht warm halten.',
    alter: 'Es sind mehr Bienen gestorben als nachgewachsen.',
};
const STOERTEXTE = {
    hornisse: 'Asiatische Hornissen fangen Sammlerinnen vor dem Flugloch ab.',
    trachtmangel: 'Die Wiese verblüht, es gibt weder Nektar noch Pollen.',
    pestizid: 'Ein Insektizid trifft Sammlerinnen und Larven.',
    koenigin: 'Gelingt die Notzucht? Das hängt von Larven und Drohnen ab.',
};
const TOURTEXTE = {
    suche: 'Diese Sammlerin hat ein gutes Blumenfeld gefunden. Sie sucht sich einen Platz zum Tanzen.',
    tanz: 'Schwänzeltanz: Der blaue Balken zeigt ihre Richtung, der gelbe steht für die Sonne. Draußen gilt derselbe Winkel.',
    hin: 'Jetzt fliegt sie selbst wieder los, an den Wächterinnen vorbei zum Blumenfeld.',
    bluete: 'Sie saugt Nektar und sammelt Pollen. Nebenbei bestäubt sie die Blüte.',
    zurueck: 'Mit gelben Pollenpaketen an den Hinterbeinen geht es heim.',
    abladen: 'Im Stock gibt sie den Nektar an jüngere Bienen weiter. Sie machen daraus Honig.',
};
const MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

const $ = id => document.getElementById(id);
const zahl = n => Math.round(n).toLocaleString('de-DE');
const kg = n => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const datum = tag => new Date(2025, 0, Math.floor(tag)).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
const saison = t => t < 60 || t >= 335 ? 'Winter' : t < 152 ? 'Frühling' : t < 244 ? 'Sommer' : 'Herbst';
const kasteVon = b => b.kaste === 'arbeiterin' ? b.aufgabe : b.kaste;

function element(typ, text, klasse)
{
    const e = document.createElement(typ);
    if (text !== undefined) e.textContent = text;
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

let tempo = 1, offen = 0, auswahl = null, tour = false, meldung = null;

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
    if (u.textContent !== text || u.hidden) { u.textContent = text; u.hidden = false; }
    if (dauer) untertitelUhr = setTimeout(() => { u.hidden = true; }, dauer);
}

function pruefeAuswahl()
{
    if (!auswahl) return;
    if (auswahl.ursache) {
        const b = auswahl.biene;
        meldung = { titel: NAMEN[kasteVon(b)], text: `${TODESURSACHEN[auswahl.ursache]} Alter: ${b.kaste === 'koenigin' ? 'über ein Jahr' : `${Math.floor(b.alter) + 1} Tage`}.` };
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
    if (b.kaste !== 'koenigin') return `Tag ${Math.floor(b.alter) + 1}`;
    return b.alter < 200 ? `Tag ${Math.floor(b.alter) + 1}` : b.alter < 730 ? 'über 1 Jahr' : `über ${Math.floor(b.alter / 365)} Jahre`;
}

function zeichneKarte()
{
    const karte = $('karte');
    karte.hidden = !auswahl && !meldung;
    karte.replaceChildren();
    if (karte.hidden) return;
    const kopf = element('div', undefined, 'kopf');
    const titel = element('h2', meldung?.titel ?? NAMEN[kasteVon(auswahl.biene)]);
    kopf.append(titel);
    const zu = knopf('×', () => waehle(null), kopf);
    zu.setAttribute('aria-label', 'Karte schließen');
    karte.append(kopf);
    if (meldung) { karte.append(element('p', meldung.text)); return; }
    const b = auswahl.biene;
    kopf.style.setProperty('--f', FARBEN[kasteVon(b)]);
    const liste = element('dl');
    for (const [name, feld] of [['Kaste', 'kaste'], ['Alter', 'alter'], ['Aufgabe', 'aufgabe'], ['Status', 'status']]) {
        const wert = element('dd');
        wert.dataset.feld = feld;
        liste.append(element('dt', name), wert);
    }
    karte.append(liste, element('p', '', 'hinweis'));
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
        kaste: b.kaste === 'drohn' ? 'Drohn (Männchen)' : NAMEN[b.kaste],
        alter: altertext(b),
        aufgabe: { koenigin: 'Eier legen', drohn: 'Eine Königin begatten' }[b.kaste] ?? `${NAMEN[b.aufgabe]}${b.abweichend ? ' (Aushilfe)' : ''}`,
        status: auswahl.status,
    };
    for (const dd of $('karte').querySelectorAll('dd')) if (dd.textContent !== werte[dd.dataset.feld]) dd.textContent = werte[dd.dataset.feld];
    $('karte').querySelector('h2').textContent = NAMEN[kasteVon(b)];
    $('karte').querySelector('.kopf').style.setProperty('--f', FARBEN[kasteVon(b)]);
    const hinweis = b.kaste === 'koenigin' ? 'Der blaue Punkt stammt vom Imker. Blau steht für Geburtsjahre, die auf 0 oder 5 enden.'
        : b.kaste === 'drohn' ? 'Drohnen haben keinen Stachel und riesige Augen, um Königinnen im Flug zu entdecken.'
        : b.winter ? 'Winterbiene: im Herbst geschlüpft, lebt mehrere Monate.'
        : b.abweichend ? 'Sie übernimmt diese Aufgabe außerhalb des üblichen Alters, weil hier Bienen fehlen.' : '';
    const p = $('karte').querySelector('.hinweis');
    if (p.textContent !== hinweis) p.textContent = hinweis;
}

// --- Dashboard ---

const zeilen = {};
for (const g of ['koenigin', ...AUFGABEN, 'drohn']) {
    const li = element('li');
    const k = knopf('', () => {
        const passend = [...schwarm.koerper.values()].filter(x => kasteVon(x.biene) === g);
        if (!passend.length) return;
        waehle(passend[Math.floor(Math.random() * passend.length)]);
        folge();
    }, li);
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
    $('gesamt').textContent = zahl((s.arbeiterinnen + s.drohn) * MASSSTAB + anzahl.koenigin);
    const groesste = Math.max(...AUFGABEN.map(a => s[a]), 1);
    for (const [g, z] of Object.entries(zeilen)) {
        z.wert.textContent = g === 'koenigin' ? (volk.koenigin ? volk.notzucht ? 'jung' : '1' : 'fehlt') : zahl(anzahl[g] * MASSSTAB);
        z.balken.style.setProperty('--w', g === 'koenigin' ? 0 : anzahl[g] / groesste);
        z.k.disabled = !anzahl[g];
    }
    for (const [stadium, w] of Object.entries(brutfelder)) w.textContent = zahl(s[stadium] * MASSSTAB);
    for (const [name, v] of Object.entries(vorrat)) {
        v.w.textContent = `${kg(volk[name])} kg`;
        v.i.style.setProperty('--w', volk[name] / v.max);
    }
    $('datum').textContent = datum(volk.tag);
    $('jahr').textContent = `${saison(volk.tag)}, Jahr ${volk.jahr}${szene.folgt && tempo ? ' · Zeit gebremst' : ''}`;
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
        li.append(element('time', datum(e.tag)), element('span', e.text));
        $('log').prepend(li);
    }
    volk.ereignisse = [];
    while ($('log').children.length > 30) $('log').lastChild.remove();
}

// --- Steuerung ---

const tempoKnoepfe = TEMPI.map(([t, name]) => knopf(name, () => setzeTempo(t), $('tempo')));
function setzeTempo(t)
{
    tempo = t;
    tempoKnoepfe.forEach((k, i) => k.setAttribute('aria-pressed', TEMPI[i][0] === t));
}
setzeTempo(1);

function neuesVolk(tag)
{
    waehle(null);
    volk = Volk.am(tag);
    schwarm.setze(volk);
    szene.beute.aktualisiere(volk);
    $('log').replaceChildren();
    volk.melde(`Neues, ungestörtes Volk am ${datum(tag)}.`);
    offen = 0;
    zeichneLog();
    zeichneDashboard();
    zeichneKurve();
}
for (const [s, name] of Object.entries({ fruehling: 'Frühling', sommer: 'Sommer', drohnenschlacht: 'Drohnenschlacht', herbst: 'Herbst', winter: 'Winter' })) {
    knopf(name, () => neuesVolk(SPRUENGE[s]), $('spruenge'));
}
$('jahresband').append(...MONATE.map(m => element('span', m)));

const stoerknoepfe = Object.fromEntries([...Object.keys(STOERUNGEN), 'koenigin'].map(art => {
    const d = element('div', undefined, 'stoerung');
    const text = element('p', STOERTEXTE[art]);
    d.append(element('h3', STOERUNGEN[art]?.name ?? 'Verlust der Königin'), text);
    const k = knopf('Auslösen', () => {
        if (volk.stoerungen[art]) volk.beende(art); else volk.stoere(art);
        schwarm.abgleichen();
        pruefeAuswahl();
        zeichneLog();
        zeichneDashboard();
    }, d);
    $('stoerliste').append(d);
    return [art, k];
}));
const PHASEN = { unbemerkt: 'Königin fehlt', weiselzellen: 'Notzucht läuft', jung: 'Junge Königin reift', gescheitert: 'Notzucht gescheitert' };
function zeichneStoerungen()
{
    let aktiv = volk.notzucht ? 1 : 0;
    for (const [art, k] of Object.entries(stoerknoepfe)) {
        if (art === 'koenigin') {
            k.disabled = !volk.koenigin;
            k.textContent = PHASEN[volk.notzucht?.phase] ?? 'Auslösen';
            continue;
        }
        const rest = volk.stoerungen[art];
        if (rest) aktiv++;
        k.textContent = rest ? `Beenden (noch ${Math.ceil(rest)} T.)` : volk.kalt ? 'Im Winter ohne Wirkung' : 'Auslösen';
        k.disabled = !rest && volk.kalt;
        k.setAttribute('aria-pressed', Boolean(rest));
    }
    $('stoerknopf').textContent = aktiv ? `Störungen (${aktiv})` : 'Störungen';
}
$('fuettern').addEventListener('click', () => { volk.fuettere(); szene.beute.aktualisiere(volk); zeichneLog(); zeichneDashboard(); });
$('tour').addEventListener('click', starteTour);
$('uebersicht').addEventListener('click', () => { waehle(null); szene.zeigeUebersicht(); });
$('z-farben').addEventListener('change', e => { uniforms.uMarken.value = Number(e.target.checked); });
$('z-duft').addEventListener('change', e => { szene.zeigePheromon = e.target.checked; });
$('z-tanz').addEventListener('change', e => { szene.zeigeTanz = e.target.checked; });

let gedrueckt = null;
$('szene').addEventListener('pointerdown', e => { gedrueckt = { x: e.clientX, y: e.clientY }; szene.fahrt = null; });
$('szene').addEventListener('pointermove', e => {
    if (gedrueckt && Math.hypot(e.clientX - gedrueckt.x, e.clientY - gedrueckt.y) > 5) {
        gedrueckt = null;
        if (szene.folgt) { beendeFolgen(); zeichneKarte(); }
    }
});
$('szene').addEventListener('pointerup', e => {
    if (!gedrueckt) return;
    gedrueckt = null;
    const k = szene.treffer(e.clientX, e.clientY);
    if (k || !szene.folgt) waehle(k);
});
addEventListener('keydown', e => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open], :popover-open')) return;
    if (szene.folgt) { beendeFolgen(); zeichneKarte(); } else waehle(null);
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
if (innerWidth < 1100) for (const id of ['wissen', 'ereignisse']) $(id).open = false;
if (innerWidth < 700) $('volk').open = false;

$('start').addEventListener('close', () => { if ($('start').returnValue === 'tour') starteTour(); });
$('ende').addEventListener('close', () => neuesVolk(SPRUENGE.sommer));

// --- Hauptschleife ---

volk.melde('Es ist Frühsommer. Das Volk ist gesund und wächst.');
szene.beute.aktualisiere(volk);
zeichneLog();
zeichneDashboard();
zeichneKurve();
$('start').showModal();

let vorher = performance.now(), anzeigeUhr = 0, kurvenUhr = 0;
function bild(jetzt)
{
    requestAnimationFrame(bild);
    const roh = (jetzt - vorher) / 1000;
    vorher = jetzt;
    const dt = Math.min(roh, 0.05);
    offen += dt / TAGESDAUER * tempo / (szene.folgt ? BREMSE : 1);
    let neu = false;
    while (offen >= SCHRITT) { offen -= SCHRITT; volk.schritt(); neu = true; }
    if (neu) {
        schwarm.abgleichen();
        szene.beute.aktualisiere(volk);
        zeichneLog();
        if (volk.zusammenbruch && !$('ende').open) {
            beendeFolgen();
            $('ende-text').textContent = ENDE[volk.zusammenbruch];
            $('ende').showModal();
            setzeTempo(1);
        }
    }
    if (tempo) schwarm.bewege(dt);
    pruefeAuswahl();
    szene.zeichne(volk, dt, auswahl);
    szene.pruefeTempo(roh);
    if ((anzeigeUhr += dt) > 0.25) { anzeigeUhr = 0; zeichneDashboard(); }
    if ((kurvenUhr += dt) > 1) { kurvenUhr = 0; zeichneKurve(); }
}
requestAnimationFrame(bild);
