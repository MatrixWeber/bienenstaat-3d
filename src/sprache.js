import { TEXTE } from './texte.js';

export const SPRACHEN = { en: 'English', de: 'Deutsch', es: 'Español', ru: 'Русский' };
const SPALTE = { en: 0, es: 1, ru: 2 };
const SPEICHER = 'bienenstaat-sprache';

let sprache = 'en';
try {
    const gemerkt = localStorage.getItem(SPEICHER);
    if (Object.hasOwn(SPRACHEN, gemerkt)) sprache = gemerkt;
} catch { /* gesperrter Speicher: dann eben Englisch */ }

export const aktuelleSprache = () => sprache;

export function setzeSprache(neu)
{
    sprache = neu;
    try { localStorage.setItem(SPEICHER, neu); } catch { /* gilt dann nur bis zum Neuladen */ }
}

export const zahl = (n, wie) => n.toLocaleString(sprache, wie);
export const tage = n => zahl(n, { style: 'unit', unit: 'day', unitDisplay: 'long' });

/** Übersetzt einen deutschen Satz in die gewählte Sprache. {tage} erwartet eine Zahl und bekommt die richtige Mehrzahl. */
export const t = (satz, werte = {}) =>
    (TEXTE[satz]?.[SPALTE[sprache]] ?? satz).replace(/\{(\w+)\}/g, (_, name) => name === 'tage' ? tage(werte.tage) : werte[name]);
