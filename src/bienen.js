import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const FARBEN = {
    putzen: '#ffffff', ammen: '#ff7ab8', bauen: '#ffd21f', wache: '#ff4b2b', sammeln: '#37c6ff', winter: '#b7a3ff',
    drohn: '#2ff0b0', koenigin: '#2f6bff',
};
const MARKEN = Object.fromEntries(Object.entries(FARBEN).map(([k, f]) => [k, new THREE.Color(f)]));

const MARKE = 1, POLLEN = 2;
export const uniforms = { uZeit: { value: 0 }, uMarken: { value: 1 } };

// Ein Körperteil mit Vertexfarbe. farbe darf eine Funktion der Position sein.
function teil(geo, farbe, { art = 0, bein = 0 } = {})
{
    const n = geo.attributes.position.count;
    const farben = new Float32Array(n * 3);
    const c = new THREE.Color();
    const p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
        c.set(typeof farbe === 'function' ? farbe(p.fromBufferAttribute(geo.attributes.position, i)) : farbe);
        c.toArray(farben, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    geo.setAttribute('teil', new THREE.BufferAttribute(new Float32Array(n).fill(art), 1));
    geo.setAttribute('bein', new THREE.BufferAttribute(new Float32Array(n).fill(bein), 1));
    geo.deleteAttribute('uv');
    return geo;
}

function kugel(rx, ry, rz, x, y, z, a = 12, b = 9)
{
    return new THREE.SphereGeometry(1, a, b).rotateX(Math.PI / 2).scale(rx, ry, rz).translate(x, y, z);
}

function stab(von, bis, dicke)
{
    const a = new THREE.Vector3(...von), b = new THREE.Vector3(...bis);
    const g = new THREE.CylinderGeometry(dicke * 0.7, dicke, a.distanceTo(b), 4, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    return g.translate(...a.add(b).multiplyScalar(0.5).toArray());
}

// Maße für eine Körperlänge von etwa 1, danach skaliert.
const GESTALTEN = {
    arbeiterin: { groesse: 0.64, hinten: [0.15, 0.145, 0.29], brust: 0.155, kopf: [0.13, 0.125, 0.105], auge: [0.055, 0.082, 0.065], augeX: 0.095, baender: 5, hell: '#f2a92b', dunkel: '#2e1b0c', pelz: '#e0ac5a', fluegel: 0.5 },
    drohn: { groesse: 0.86, hinten: [0.205, 0.185, 0.29], brust: 0.2, kopf: [0.155, 0.145, 0.11], auge: [0.08, 0.115, 0.08], augeX: 0.075, baender: 4, hell: '#a8702a', dunkel: '#1d130b', pelz: '#8a6c3f', fluegel: 0.6 },
    koenigin: { groesse: 1.12, hinten: [0.13, 0.13, 0.42], brust: 0.135, kopf: [0.112, 0.11, 0.095], auge: [0.044, 0.07, 0.056], augeX: 0.08, baender: 5, hell: '#c96f1e', dunkel: '#6a3512', pelz: '#7d5427', fluegel: 0.38 },
};

function koerperform(g, istKoenigin)
{
    const [bx, by, bz] = g.hinten;
    const mitte = -0.08 - bz;
    const teile = [
        teil(kugel(bx, by, bz, 0, 0.2, mitte, 10, 20), p => {
            const s = (p.z - mitte) / bz;
            return s < -0.8 ? g.dunkel : Math.sin((s + 1) * Math.PI * g.baender) > -0.1 ? g.hell : g.dunkel;
        }),
        teil(kugel(g.brust, g.brust * 0.95, g.brust, 0, 0.215, 0.08), g.pelz, { art: istKoenigin ? 0 : MARKE }),
        teil(kugel(...g.kopf, 0, 0.19, 0.08 + g.brust + g.kopf[2] * 0.75, 10, 7), '#5a3c20'),
    ];
    if (istKoenigin) teile.push(teil(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16).translate(0, 0.215 + g.brust * 0.95, 0.08), FARBEN.koenigin));
    const vorn = 0.08 + g.brust + g.kopf[2];
    for (const s of [-1, 1]) {
        teile.push(teil(kugel(...g.auge, s * g.augeX, 0.205, vorn - 0.01, 8, 6), '#120d0b'));
        // Glanzpunkt, macht den Blick lebendig
        teile.push(teil(kugel(0.017, 0.02, 0.014, s * (g.augeX + g.auge[0] * 0.45), 0.205 + g.auge[1] * 0.45, vorn + g.auge[2] * 0.66, 5, 4), '#ffffff'));
        teile.push(teil(stab([s * 0.04, 0.22, vorn + 0.04], [s * 0.1, 0.27, vorn + 0.14], 0.012), '#1b120c'));
        teile.push(teil(stab([s * 0.1, 0.27, vorn + 0.14], [s * 0.13, 0.17, vorn + 0.22], 0.012), '#1b120c'));
        for (let i = 0; i < 3; i++) {
            // Dreifußgang: Vorder- und Hinterbein einer Seite schwingen mit dem Mittelbein der anderen.
            const bein = s * (i % 2 ? -1 : 1);
            const knie = [s * (0.28 + i * 0.03), 0.22, 0.15 - i * 0.13 - (i === 2 ? 0.06 : 0)];
            const fuss = [s * (0.33 + i * 0.05), 0, 0.27 - i * 0.24];
            teile.push(teil(stab([s * 0.09, 0.14, 0.13 - i * 0.07], knie, 0.024), '#3b2513', { bein: bein * 0.5 }));
            teile.push(teil(stab(knie, fuss, 0.02), '#2a190d', { bein }));
            if (i === 2 && g === GESTALTEN.arbeiterin) teile.push(teil(kugel(0.055, 0.07, 0.085, s * 0.34, 0.13, -0.17, 6, 4), '#ffb21a', { art: POLLEN, bein: bein * 0.5 }));
        }
    }
    return mergeGeometries(teile).scale(g.groesse, g.groesse, g.groesse);
}

function fluegelform(g)
{
    const teile = [];
    for (const s of [-1, 1]) for (const [laenge, breite, z] of [[1, 0.17, 0.1], [0.72, 0.13, 0.02]]) {
        const f = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(g.fluegel * laenge / 2, 1, breite).translate(g.fluegel * laenge / 2, 0, 0);
        const n = f.attributes.position.count;
        // Zur Wurzel hin schmal, zur Spitze hin breit
        const p = f.attributes.position;
        for (let i = 0; i < n; i++) p.setZ(i, p.getZ(i) * (0.4 + 0.85 * p.getX(i) / (g.fluegel * laenge)));
        f.setAttribute('seite', new THREE.BufferAttribute(new Float32Array(n).fill(s), 1));
        f.setAttribute('wurzel', new THREE.BufferAttribute(new Float32Array(n).fill(z), 1));
        teile.push(f);
    }
    return mergeGeometries(teile).scale(g.groesse, g.groesse, g.groesse);
}

function koerperstoff()
{
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = s.vertexShader
            .replace('#include <common>', `#include <common>
                attribute vec3 aMarke; attribute vec4 aZustand; attribute float teil, bein;
                uniform float uZeit; varying vec3 vMarke, vOrt; varying float vTeil, vOben;`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vMarke = aMarke; vTeil = teil; vOrt = position; vOben = normal.y;
                if (teil > 1.5) transformed = mix(vec3(0.0, 0.12, 0.0), transformed, aZustand.z);
                transformed.z += bein * sin(uZeit * 20.0 + aZustand.w) * 0.055 * aZustand.y;
                transformed.y += abs(bein) * aZustand.x * 0.05;`);
        s.fragmentShader = s.fragmentShader
            .replace('#include <common>', `#include <common>
                uniform float uMarken; varying vec3 vMarke, vOrt; varying float vTeil, vOben;
                float streu(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
            .replace('#include <color_fragment>', `#include <color_fragment>
                bool brust = vTeil > 0.5 && vTeil < 1.5;
                if (brust) {
                    // Pelz mit farbigem Rücken. Aus der Ferne verschwindet die Körnung, sonst flimmert sie.
                    diffuseColor.rgb = mix(diffuseColor.rgb, vMarke, 0.95 * uMarken * smoothstep(0.66, 0.84, vOben));
                    float fein = clamp(1.0 - length(fwidth(vOrt)) * 70.0, 0.0, 1.0);
                    diffuseColor.rgb *= mix(1.0, 0.62 + 0.6 * streu(vOrt * vec3(150.0, 60.0, 150.0)), fein);
                }`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
                if (brust) roughnessFactor = 1.0;`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                float rand = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
                totalEmissiveRadiance += diffuseColor.rgb * (rand * rand * (brust ? 0.6 : 0.2) + (brust ? 0.2 * uMarken : 0.0));`);
    };
    return m;
}

function fluegelstoff()
{
    const m = new THREE.MeshPhongMaterial({ color: '#fff6e2', transparent: true, shininess: 90, specular: '#8a8f94', side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false });
    m.onBeforeCompile = s => {
        s.uniforms.uZeit = uniforms.uZeit;
        s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nattribute vec4 aZustand; attribute float seite, wurzel; uniform float uZeit; uniform float uG; varying vec2 vFl; varying float vSchlag;')
            .replace('#include <begin_vertex>', `
                vFl = uv; vSchlag = aZustand.x;
                float a = mix(1.22 - wurzel * 1.5, 0.1, aZustand.x), b = 0.06 + wurzel * 0.3 + aZustand.x * sin(uZeit * 75.0 + aZustand.w) * 0.85;
                vec3 t = vec3(position.x * cos(a) + position.z * sin(a), 0.0, position.z * cos(a) - position.x * sin(a));
                vec3 transformed = vec3(seite * (0.07 * uG + t.x * cos(b)), t.x * sin(b) + 0.36 * uG, t.z + wurzel * uG);`);
        s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vFl; varying float vSchlag;')
            .replace('#include <color_fragment>', `
                // Adern: fächerförmig ab der Wurzel, dazu Queradern und ein fester Rand
                float faecher = abs(fract((vFl.y - 0.5) / (vFl.x + 0.25) * 4.5) - 0.5);
                float quer = abs(fract(vFl.x * 3.2 + abs(vFl.y - 0.5) * 1.6) - 0.5);
                float saum = length(vFl - 0.5) * 2.0;
                float ader = max(max(1.0 - smoothstep(0.03, 0.09, faecher), (1.0 - smoothstep(0.02, 0.06, quer)) * 0.7), smoothstep(0.88, 0.96, saum));
                float nah = clamp(1.0 - length(fwidth(vFl)) * 9.0, 0.0, 1.0);
                ader *= nah * (1.0 - vSchlag);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.11, 0.05), ader);
                diffuseColor.a = 0.15 + ader * 0.5;`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                float streif = 1.0 - abs(dot(normalize(vViewPosition), normal));
                totalEmissiveRadiance += (0.5 + 0.5 * cos(6.28 * (streif * 1.6 + vFl.x + vec3(0.0, 0.33, 0.67)))) * 0.1 * nah * (1.0 - ader);`);
        s.uniforms.uG = m.userData.uG;
    };
    return m;
}

class Gruppe
{
    constructor(szene, gestalt, name, max)
    {
        const koerper = koerperform(gestalt, name === 'koenigin');
        const fluegel = fluegelform(gestalt);
        this.marke = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
        this.zustand = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
        koerper.setAttribute('aMarke', this.marke);
        for (const g of [koerper, fluegel]) g.setAttribute('aZustand', this.zustand);
        const stoff = fluegelstoff();
        stoff.userData.uG = { value: gestalt.groesse };
        this.koerper = new THREE.InstancedMesh(koerper, koerperstoff(), max);
        this.fluegel = new THREE.InstancedMesh(fluegel, stoff, max);
        this.fluegel.instanceMatrix = this.koerper.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        // Den Schatten wirft ein grober Ersatzkörper, das spart fast die halbe Geometrielast.
        const umriss = mergeGeometries([kugel(...gestalt.hinten, 0, 0.2, -0.08 - gestalt.hinten[2], 6, 5), kugel(gestalt.brust, gestalt.brust, 0.24, 0, 0.21, 0.12, 6, 5)])
            .scale(gestalt.groesse, gestalt.groesse, gestalt.groesse);
        this.schatten = new THREE.InstancedMesh(umriss, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), max);
        this.schatten.instanceMatrix = this.koerper.instanceMatrix;
        this.schatten.castShadow = true;
        this.koerper.receiveShadow = true;
        this.max = max;
        for (const m of [this.koerper, this.fluegel, this.schatten]) { m.frustumCulled = false; szene.add(m); }
        this.n = 0;
    }

    fuege(k, marke)
    {
        if (this.n >= this.max) return;
        lage(k, matrix);
        this.koerper.setMatrixAt(this.n, matrix);
        marke.toArray(this.marke.array, this.n * 3);
        this.zustand.setXYZW(this.n, k.flug, k.lauf, k.pollen, k.takt * 5);
        this.n++;
    }

    fertig()
    {
        this.koerper.count = this.fluegel.count = this.schatten.count = this.n;
        this.koerper.instanceMatrix.needsUpdate = this.marke.needsUpdate = this.zustand.needsUpdate = true;
        this.n = 0;
    }
}

const matrix = new THREE.Matrix4();
const rechts = new THREE.Vector3();
const oben = new THREE.Vector3();
const vorn = new THREE.Vector3();

export function lage(k, ziel)
{
    rechts.crossVectors(k.u, k.f);
    if (rechts.lengthSq() < 1e-5) rechts.set(1, 0, 0.01);
    rechts.normalize();
    vorn.crossVectors(rechts, k.u).normalize();
    // Im Flug darf sich der Körper nach oben und unten neigen.
    if (k.flug > 0.5) { vorn.copy(k.f); }
    oben.crossVectors(vorn, rechts);
    ziel.makeBasis(rechts, oben, vorn).setPosition(k.p);
    const gross = (k.gross ?? 1) * (k.biene?.begleitet ? 1.3 : 1);
    if (gross !== 1) ziel.scale(vorn.setScalar(Math.max(gross, 0.001)));
    return ziel;
}

export class Bienenbild
{
    constructor(szene)
    {
        this.gruppen = {
            arbeiterin: new Gruppe(szene, GESTALTEN.arbeiterin, 'arbeiterin', 1300),
            drohn: new Gruppe(szene, GESTALTEN.drohn, 'drohn', 60),
            koenigin: new Gruppe(szene, GESTALTEN.koenigin, 'koenigin', 2),
        };
        // Varroamilben sitzen als rotbraune Schildchen auf befallenen Bienen.
        this.milben = new THREE.InstancedMesh(kugel(0.055, 0.025, 0.04, 0.055, 0.235, 0.01), new THREE.MeshStandardMaterial({ color: '#8a1f0c', roughness: 0.25 }), 700);
        this.milben.frustumCulled = false;
        szene.add(this.milben);
        // Schleife als Erkennungszeichen der begleiteten Biene
        const seite = s => new THREE.ConeGeometry(0.075, 0.15, 10).scale(1, 1, 0.55).rotateZ(s * Math.PI / 2).translate(s * 0.085, 0.24, 0.13);
        this.schleife = new THREE.Mesh(mergeGeometries([seite(1), seite(-1), kugel(0.034, 0.036, 0.034, 0, 0.24, 0.13)]), new THREE.MeshStandardMaterial({ color: '#e8203a', roughness: 0.5, emissive: '#5a0010' }));
        this.schleife.matrixAutoUpdate = false;
        szene.add(this.schleife);
    }

    zeichne(schwarm)
    {
        uniforms.uZeit.value = schwarm.zeit % 1000;
        let milben = 0;
        this.schleife.visible = false;
        for (const liste of [schwarm.koerper.values(), schwarm.geister]) {
            for (const k of liste) {
                this.gruppen[k.biene.kaste].fuege(k, MARKEN[k.biene.aufgabe ?? k.biene.kaste]);
                if (k.biene.begleitet) { this.schleife.visible = true; lage(k, this.schleife.matrix); }
                if (k.biene.milbe && milben < 700) this.milben.setMatrixAt(milben++, lage(k, matrix));
            }
        }
        for (const g of Object.values(this.gruppen)) g.fertig();
        this.milben.count = milben;
        this.milben.instanceMatrix.needsUpdate = true;
    }
}

/** Asiatische Hornisse: dunkel, orange Binde am Hinterleib, gelbe Beine. */
export function hornissenform()
{
    const teile = [
        teil(kugel(0.24, 0.23, 0.42, 0, 0.32, -0.5, 14, 18), p => p.z > -0.66 || p.z < -0.84 ? '#1c120d' : '#e0791c'),
        teil(kugel(0.21, 0.2, 0.24, 0, 0.34, 0.12), '#17100d'),
        teil(kugel(0.18, 0.17, 0.12, 0, 0.3, 0.44), p => p.z > 0.46 ? '#e88a22' : '#17100d'),
    ];
    for (const s of [-1, 1]) {
        teile.push(teil(kugel(0.05, 0.1, 0.07, s * 0.14, 0.33, 0.47, 7, 6), '#3a1c10'));
        for (let i = 0; i < 3; i++) {
            teile.push(teil(stab([s * 0.12, 0.2, 0.2 - i * 0.12], [s * 0.3, 0.12, 0.2 - i * 0.24], 0.028), '#241610'));
            teile.push(teil(stab([s * 0.3, 0.12, 0.2 - i * 0.24], [s * 0.3, -0.2, 0.1 - i * 0.3], 0.026), '#f4c526'));
        }
        const f = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(0.42, 1, 0.13).translate(s * 0.52, 0.52, 0.02);
        teile.push(teil(f, '#8a7a66'));
    }
    return mergeGeometries(teile);
}
