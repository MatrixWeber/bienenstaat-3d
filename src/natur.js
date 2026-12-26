import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { zufallsquelle } from './modell.js';
import { SCHWARMAST } from './bewegung.js';
import { SONNE } from './tanz.js';
import { BLUETEN } from './wiese.js';

const HALME = 13000;
const FLOCKEN = 1600;
const zufall = zufallsquelle(5);
const c = new THREE.Color();
const APFELBAUM = { x: 25.5, z: -12.5 };
// Laubballen des Apfelbaums: x, Höhe, z, Größe. Der Schwarmast darunter bleibt frei.
const KRONE = [[0, 12.6, 0, 3], [-3, 10.8, 0.4, 2.5], [2.9, 10.6, -0.6, 2.7], [-0.4, 10.4, 2, 2.4], [0.4, 10.6, -2.4, 2.5], [-5, 9.8, 0.8, 1.7], [4.4, 8.9, 1, 1.9]];
const RAUSCHEN = `
    float wuerfel(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float rausch(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(wuerfel(i), wuerfel(i + vec2(1, 0)), f.x), mix(wuerfel(i + vec2(0, 1)), wuerfel(i + vec2(1, 1)), f.x), f.y);
    }`;
// Doppelseitige Blätter und Halme sollen auf beiden Seiten gleich hell sein.
const BEIDSEITIG = ['#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;'];
const d = new THREE.Color();

// Farben über das Jahr, jeweils [Tag, Farbe]
const JAHR = {
    gras: [[1, '#b9bfae'], [55, '#a5a878'], [85, '#7fae46'], [130, '#68b032'], [190, '#7db038'], [235, '#a5a248'], [280, '#a08d4a'], [320, '#a9a287'], [366, '#b9bfae']],
    boden: [[1, '#eef2f5'], [45, '#dfe4e2'], [62, '#7b7a4b'], [90, '#577a34'], [190, '#5f8232'], [250, '#82803a'], [300, '#7c6a3d'], [325, '#c9cbc4'], [340, '#eef2f5'], [366, '#eef2f5']],
    laub: [[1, '#6b5a44'], [80, '#9fbf5b'], [105, '#c7d58a'], [130, '#5f9a3a'], [200, '#4b8236'], [245, '#7d8f38'], [275, '#d98b27'], [300, '#b0561f'], [366, '#6b5a44']],
    himmel: [[1, '#9fb6c6'], [70, '#86b7d8'], [130, '#3f9fe6'], [210, '#3f98de'], [280, '#79a9c9'], [330, '#a3b5c2'], [366, '#9fb6c6']],
    dunst: [[1, '#e3e9ec'], [70, '#dbe9ec'], [130, '#d6ecf0'], [210, '#f0ead2'], [280, '#f1dfc2'], [330, '#dfe4e6'], [366, '#e3e9ec']],
    licht: [[1, '#e9eff6'], [90, '#fff4de'], [170, '#fff0d2'], [270, '#ffdca8'], [330, '#f0eeec'], [366, '#e9eff6']],
};
const BELAUBT = [[1, 0], [82, 0], [118, 1], [283, 1], [312, 0], [366, 0]];

function stelle(punkte, tag)
{
    const i = Math.max(1, punkte.findIndex(p => p[0] >= tag));
    const [a, b] = [punkte[i - 1], punkte[i]];
    return [a[1], b[1], (tag - a[0]) / (b[0] - a[0])];
}
const farbe = (name, tag, ziel) => { const [a, b, t] = stelle(JAHR[name], tag); return ziel.set(a).lerp(d.set(b), t); };
const wert = (punkte, tag) => { const [a, b, t] = stelle(punkte, tag); return a + (b - a) * t; };

function faerbe(geo, f, kopf = 0, verlauf = 0)
{
    const n = geo.attributes.position.count;
    const a = new Float32Array(n * 3);
    const p = geo.attributes.position;
    // Blütenblätter sind zur Mitte hin dunkler, das gibt der Blüte Tiefe.
    for (let i = 0; i < n; i++) c.set(f).multiplyScalar(verlauf ? 0.5 + 0.6 * Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / verlauf) : 1).toArray(a, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    geo.setAttribute('kopf', new THREE.BufferAttribute(new Float32Array(n).fill(kopf), 1));
    geo.deleteAttribute('uv');
    return geo.index ? geo.toNonIndexed() : geo;
}

// Blüte mit Stiel, Blütenmitte bei y = 0. Art: 0 Mohn, 1 Kornblume, 2 Margerite
function bluetenform(art)
{
    const teile = [faerbe(new THREE.CylinderGeometry(0.025, 0.035, 1.7, 5).translate(0, -0.88, 0), '#4f7d33')];
    for (const s of [0, 2.4]) teile.push(faerbe(new THREE.CircleGeometry(1, 6).scale(0.09, 0.4, 1).rotateX(-0.8).translate(0, -0.95 - s * 0.1, 0.24).rotateY(s), '#5f9440'));
    const blatt = (n, laenge, breite, neigung, f, y = 0) => {
        for (let i = 0; i < n; i++) {
            const g = new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2).scale(breite, 1, laenge / 2).translate(0, 0, laenge / 2 + 0.03).rotateX(-neigung).rotateY(i / n * Math.PI * 2 + y * 9).translate(0, y, 0);
            teile.push(faerbe(g, f, 1, laenge));
        }
    };
    const mitte = (r, h, f) => teile.push(faerbe(new THREE.SphereGeometry(r, 10, 6).scale(1, h, 1), f, 1));
    if (art === 0) { blatt(4, 0.62, 0.36, 0.42, '#e2341d'); blatt(4, 0.5, 0.3, 0.7, '#f0492b', 0.02); mitte(0.11, 0.7, '#20151c'); }
    if (art === 1) { blatt(11, 0.55, 0.1, 0.3, '#3f63e0'); blatt(8, 0.38, 0.08, 0.75, '#6a5be6', 0.03); mitte(0.13, 0.7, '#4a2f8f'); }
    if (art === 2) { blatt(15, 0.52, 0.085, 0.06, '#ffffff'); mitte(0.17, 0.5, '#f5b719'); }
    return mergeGeometries(teile);
}

export class Natur
{
    constructor(szene)
    {
        this.szene = szene;
        this.uniforms = { uZeit: { value: 0 }, uBluete: { value: 1 }, uWelk: { value: 0 } };
        this.bluete = 1;
        // 0 = Tag, 1 = Nacht
        this.nacht = 0;
        szene.fog = new THREE.Fog('#d6ecf0', 75, 330);

        this.himmel = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), new THREE.ShaderMaterial({
            side: THREE.BackSide, depthWrite: false, fog: false,
            uniforms: { oben: { value: new THREE.Color() }, unten: { value: new THREE.Color() }, sonne: { value: new THREE.Vector3().copy(SONNE).normalize() }, uZeit: this.uniforms.uZeit, wolken: { value: 0.5 }, nacht: { value: 0 }, mond: { value: new THREE.Vector3(0.14, 0.16, -1.07).normalize() } },
            vertexShader: 'varying vec3 r; void main() { r = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `uniform vec3 oben, unten, sonne, mond; uniform float uZeit, wolken, nacht; varying vec3 r;
                ${RAUSCHEN}
                void main() {
                    vec3 n = normalize(r);
                    vec3 f = mix(unten, oben, pow(clamp(n.y * 2.4, 0.0, 1.0), 0.65));
                    float glanz = max(dot(n, sonne), 0.0);
                    f += vec3(1.0, 0.82, 0.55) * (pow(glanz, 12.0) * 0.22 + pow(glanz, 900.0) * 6.0) * (1.0 - nacht);
                    // Beim Übergang glüht der Horizont.
                    f += vec3(1.0, 0.32, 0.12) * nacht * (1.0 - nacht) * 2.6 * exp(-abs(n.y) * 7.0);
                    vec2 raster = vec2(atan(n.x, n.z) * 38.0, n.y * 46.0), feld = floor(raster);
                    float stern = wuerfel(feld), da = step(0.86, stern);
                    vec2 mitte = 0.3 + 0.4 * vec2(wuerfel(feld + 3.1), wuerfel(feld + 8.7));
                    f += vec3(0.9, 0.95, 1.1) * da * smoothstep(0.1, 0.0, length(fract(raster) - mitte)) * (0.7 + 0.5 * sin(uZeit * 2.0 + stern * 400.0)) * nacht * smoothstep(0.02, 0.2, n.y) * 1.6;
                    float m = dot(n, mond);
                    vec3 scheibe = vec3(1.5, 1.42, 1.15) * (0.75 + 0.3 * rausch(n.xy * 60.0));
                    f = mix(f + vec3(0.2, 0.27, 0.42) * pow(max(m, 0.0), 180.0) * nacht, scheibe, smoothstep(0.9987, 0.9989, m) * nacht);
                    if (n.y > 0.01) {
                        vec2 p = n.xz / (n.y + 0.16) * 1.9 + uZeit * 0.004;
                        float w = rausch(p) * 0.5 + rausch(p * 2.1 + 7.0) * 0.27 + rausch(p * 4.3) * 0.14 + rausch(p * 9.1) * 0.09;
                        float dicht = smoothstep(1.0 - wolken, 1.24 - wolken, w) * smoothstep(0.01, 0.14, n.y);
                        vec3 wolke = mix(vec3(1.9), oben * 0.7 + 0.75, smoothstep(0.55, 0.95, w) * 0.6);
                        f = mix(f, mix(wolke, vec3(0.07, 0.09, 0.16), nacht), dicht * mix(0.88, 0.45, nacht));
                    }
                    gl_FragColor = vec4(f, 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                }`,
        }));
        szene.add(this.himmel);

        this.sonne = new THREE.DirectionalLight('#fff4de', 3.1);
        this.sonne.position.set(SONNE.x * 60, SONNE.y * 60, SONNE.z * 60);
        this.sonne.castShadow = true;
        this.sonne.shadow.mapSize.set(2048, 2048);
        Object.assign(this.sonne.shadow.camera, { left: -26, right: 30, top: 24, bottom: -22, near: 10, far: 130 });
        this.sonne.shadow.bias = -0.0006;
        this.sonne.shadow.normalBias = 0.03;
        this.umgebung = new THREE.HemisphereLight('#dff0fa', '#8a8a55', 1.5);
        szene.add(this.sonne, this.umgebung);

        this.boden = new THREE.Mesh(new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial());
        this.boden.receiveShadow = true;
        this.boden.material.onBeforeCompile = s => {
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position.xz;');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vOrt;${RAUSCHEN}`)
                .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.62 + 0.45 * rausch(vOrt * 0.09) + 0.25 * rausch(vOrt * 0.9);');
        };
        szene.add(this.boden);
        this.huegel = new THREE.MeshLambertMaterial();
        for (const [x, z, b, h] of [[-90, -165, 95, 26], [30, -190, 120, 34], [150, -140, 90, 24], [190, -20, 80, 18], [-190, -60, 90, 20]]) {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), this.huegel);
            m.position.set(x, -3, z);
            m.scale.set(b, h, b * 0.6);
            szene.add(m);
        }
        this.pflanzeGras();
        this.pflanzeBlumen();
        this.pflanzeBaeume();
        this.pflanzeApfelbaum();
        this.leuchten = this.punktwolke(90, 1.1, '#d8ff5a', () => [zufall() * 60 - 22, 0.6 + zufall() * 3.2, zufall() * 30 - 14]);
        this.leuchten.material.blending = THREE.AdditiveBlending;
        this.flocken = this.punktwolke(FLOCKEN, 0.32, '#ffffff', () => [zufall() * 110 - 45, zufall() * 45, zufall() * 80 - 45]);
        this.nebel = this.punktwolke(420, 5, '#d9e36a', () => [18 + zufall() * 30, 0.8 + zufall() * 4.5, zufall() * 48 - 28]);
        this.nebel.material.opacity = 0;
    }

    pflanzeGras()
    {
        const halme = [];
        for (let i = 0; i < 6; i++) {
            const g = new THREE.BufferGeometry();
            const w = i * 1.05, x = Math.cos(i * 2.3) * 0.22, z = Math.sin(i * 2.3) * 0.22, h = 0.65 + (i % 3) * 0.2;
            const b = 0.05, bx = Math.cos(w) * b, bz = Math.sin(w) * b, lx = Math.sin(w) * 0.2, lz = Math.cos(w) * 0.2;
            g.setAttribute('position', new THREE.Float32BufferAttribute([x - bx, 0, z - bz, x + bx, 0, z + bz, x + lx, h, z + lz], 3));
            g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
            g.setAttribute('color', new THREE.Float32BufferAttribute([0.3, 0.36, 0.26, 0.3, 0.36, 0.26, 1.3, 1.25, 0.95], 3));
            halme.push(g);
        }
        this.grasstoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
        this.grasstoff.onBeforeCompile = s => {
            s.uniforms.uZeit = this.uniforms.uZeit;
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit;')
                .replace('#include <begin_vertex>', `#include <begin_vertex>
                    vec2 ort = instanceMatrix[3].xz;
                    transformed.x += position.y * (sin(dot(ort, vec2(0.23, 0.14)) - uZeit * 1.3) * 0.22 + sin(uZeit * 3.0 + ort.x * 2.0) * 0.05);`)
                // Beide Seiten eines Halms sollen wie die Wiese von oben beleuchtet sein.
                .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
            s.fragmentShader = s.fragmentShader.replace(...BEIDSEITIG);
        };
        const gras = new THREE.InstancedMesh(mergeGeometries(halme), this.grasstoff, HALME);
        const o = new THREE.Object3D();
        for (let i = 0; i < HALME; i++) {
            const w = zufall() * Math.PI * 2, r = zufall() ** 0.68 * 68;
            const x = 12 + Math.cos(w) * r, z = Math.sin(w) * r;
            o.position.set(x, 0, z);
            o.rotation.y = zufall() * 6.3;
            const unterBeute = x > -14 && x < 16 && z > -8 && z < 4;
            o.scale.setScalar(unterBeute ? 0.6 : 0.8 + zufall() * 0.9);
            // Größere hellere und dunklere Flecken statt gleichmäßigem Rasen
            const fleck = 0.5 + 0.5 * Math.sin(x * 0.17 + Math.sin(z * 0.11) * 2) * Math.cos(z * 0.21);
            o.updateMatrix();
            gras.setMatrixAt(i, o.matrix);
            gras.setColorAt(i, c.setHSL(0.17 + fleck * 0.06 + zufall() * 0.06, 0.32, 0.62 + fleck * 0.14 + zufall() * 0.2));
        }
        gras.receiveShadow = true;
        this.gras = gras;
        this.szene.add(gras);
    }

    pflanzeBlumen()
    {
        const o = new THREE.Object3D();
        BLUETEN.forEach((feld, art) => {
            const stoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
            stoff.onBeforeCompile = s => {
                Object.assign(s.uniforms, this.uniforms);
                s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kopf; uniform float uBluete; varying float vKopf;')
                    .replace('#include <begin_vertex>', `#include <begin_vertex>
                        vKopf = kopf;
                        transformed *= mix(1.0, uBluete, kopf);
                        transformed.y -= (1.0 - uBluete) * 1.1;`);
                s.fragmentShader = s.fragmentShader.replace(...BEIDSEITIG).replace('#include <common>', '#include <common>\nuniform float uWelk; varying float vKopf;')
                    .replace('#include <color_fragment>', `#include <color_fragment>
                        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.2, 0.08), uWelk * (0.5 + 0.35 * vKopf));`);
            };
            // Zusätzlich verstreute Blumen, die nicht angeflogen werden
            const streu = Array.from({ length: 170 }, () => ({ x: zufall() * 95 - 32, z: zufall() * 75 - 45, y: 0.95 + zufall() * 0.5, dreh: zufall() * 6, gross: 0.6 + zufall() * 0.3 }))
                .filter(b => !(b.x > -15 && b.x < 17 && b.z > -9 && b.z < 9));
            const alle = [...feld, ...streu];
            const m = new THREE.InstancedMesh(bluetenform(art), stoff, alle.length);
            alle.forEach((b, i) => {
                o.position.set(b.x, b.y, b.z);
                o.rotation.set((zufall() - 0.5) * 0.3, b.dreh, (zufall() - 0.5) * 0.3);
                o.scale.setScalar(b.gross);
                o.updateMatrix();
                m.setMatrixAt(i, o.matrix);
            });
            this.szene.add(m);
        });
    }

    pflanzeBaeume()
    {
        const orte = [];
        for (let i = 0; i < 46; i++) {
            const w = -Math.PI * (0.02 + 0.98 * i / 45) + (zufall() - 0.5) * 0.06;
            const r = 62 + zufall() * 34;
            orte.push({ x: 10 + Math.cos(w) * r * 1.25, z: Math.sin(w) * r - 4, g: 0.85 + zufall() * 0.7 });
        }
        orte.push({ x: -26, z: -20, g: 1.35 }, { x: 58, z: -4, g: 1.2 });
        const aeste = [new THREE.CylinderGeometry(0.35, 0.65, 7, 7).translate(0, 3.5, 0)];
        for (let i = 0; i < 9; i++) aeste.push(new THREE.CylinderGeometry(0.05, 0.2, 4.6, 5).translate(0, 2.3, 0).rotateX(0.35 + (i % 3) * 0.3).rotateY(i * 2.4).translate(0, 5 + (i % 4) * 0.7, 0));
        const stamm = new THREE.InstancedMesh(mergeGeometries(aeste), new THREE.MeshLambertMaterial({ color: '#6b4f38' }), orte.length);
        // Laubballen: dunkler Kern, darum lose Blätter mit nach außen zeigenden Normalen
        const pos = [], nor = [], far = [];
        const ecke = (v, n, hell) => { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); far.push(hell, hell, hell); };
        const kern = new THREE.IcosahedronGeometry(0.8, 1).attributes.position;
        for (let i = 0; i < kern.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(kern, i); ecke(v, v.clone().normalize(), 0.42 + v.y * 0.2); }
        for (let i = 0; i < 190; i++) {
            const y = 1 - 2 * (i + 0.5) / 190, w = i * 2.39996;
            const n = new THREE.Vector3(Math.cos(w) * Math.sqrt(1 - y * y), y, Math.sin(w) * Math.sqrt(1 - y * y));
            const weit = 0.78 + zufall() * 0.34;
            const a = new THREE.Vector3(zufall() - 0.5, zufall() - 0.5, zufall() - 0.5).normalize();
            const b = a.clone().cross(n).normalize().multiplyScalar(0.13);
            a.multiplyScalar(0.2);
            const m = n.clone().multiplyScalar(weit);
            const hell = 0.5 + (weit - 0.78) * 1.5 + y * 0.18;
            const [v1, v2, v3, v4] = [m.clone().add(a), m.clone().add(b), m.clone().sub(a), m.clone().sub(b)];
            for (const v of [v1, v2, v3, v1, v3, v4]) ecke(v, n, hell);
        }
        const klumpen = new THREE.BufferGeometry();
        for (const [name, werte] of [['position', pos], ['normal', nor], ['color', far]]) klumpen.setAttribute(name, new THREE.Float32BufferAttribute(werte, 3));
        this.laubstoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
        this.laubstoff.onBeforeCompile = s => {
            s.fragmentShader = s.fragmentShader.replace(...BEIDSEITIG);
        };
        this.laub = new THREE.InstancedMesh(klumpen, this.laubstoff, orte.length * 7 + KRONE.length);
        this.laubplaetze = [];
        const o = new THREE.Object3D();
        orte.forEach((b, i) => {
            o.position.set(b.x, 0, b.z);
            o.rotation.y = i;
            o.scale.setScalar(b.g);
            o.updateMatrix();
            stamm.setMatrixAt(i, o.matrix);
            for (let j = 0; j < 7; j++) {
                const w = j * 2.4 + i, r = j ? 2.3 : 0;
                this.laubplaetze.push({ x: b.x + Math.cos(w) * r * b.g, y: (8.2 + (j ? (j % 3 - 0.8) * 1.4 : 2)) * b.g, z: b.z + Math.sin(w) * r * b.g, g: (2.3 + zufall() * 0.9) * b.g });
                this.laub.setColorAt(i * 7 + j, c.setHSL(0.13 + zufall() * 0.12, 0.35, 0.72 + zufall() * 0.25));
            }
        });
        KRONE.forEach(([x, y, z, g], i) => {
            this.laubplaetze.push({ x: APFELBAUM.x + x, y, z: APFELBAUM.z + z, g });
            this.laub.setColorAt(orte.length * 7 + i, c.setHSL(0.21, 0.4, 0.8 + zufall() * 0.15));
        });
        this.laub.castShadow = true;
        this.belaubt = -1;
        this.szene.add(stamm, this.laub);
    }

    /** Der Baum neben der Beute trägt im Frühling Blüten, im Spätsommer Äpfel und manchmal einen Schwarm. */
    pflanzeApfelbaum()
    {
        const ast = (von, bis, r1, r2) => {
            const a = new THREE.Vector3(...von), b = new THREE.Vector3(...bis);
            const g = new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), 8);
            g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
            return g.translate(...a.add(b).multiplyScalar(0.5).toArray());
        };
        const s = [SCHWARMAST.x - APFELBAUM.x, SCHWARMAST.y + 0.15, SCHWARMAST.z - APFELBAUM.z];
        const holz = new THREE.Mesh(mergeGeometries([
            ast([0.3, -0.2, 0], [0, 3, 0], 0.85, 0.58), ast([0, 2.9, 0], [-0.3, 6, 0.1], 0.6, 0.46), ast([-0.25, 5.4, 0], [1.6, 9.5, -0.6], 0.42, 0.16),
            ast([-0.25, 5.7, 0], [-1.6, 10, 0.3], 0.4, 0.14), ast([-0.1, 5, 0], s, 0.34, 0.2), ast(s, [s[0] - 2.2, s[1] + 1.2, s[2] + 0.3], 0.2, 0.08), ast([0, 4.6, 0], [3, 7.4, 1], 0.32, 0.12),
        ]), new THREE.MeshLambertMaterial({ color: '#7a5a40' }));
        holz.position.set(APFELBAUM.x, 0, APFELBAUM.z);
        holz.castShadow = true;
        this.fruechte = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), KRONE.length * 16);
        const o = new THREE.Object3D();
        for (let i = 0; i < this.fruechte.count; i++) {
            const [x, y, z, g] = KRONE[i % KRONE.length];
            const h = zufall() * 1.7 - 0.9, w = zufall() * 6.3, r = Math.sqrt(1 - h * h) * g;
            o.position.set(APFELBAUM.x + x + Math.cos(w) * r, y + h * g, APFELBAUM.z + z + Math.sin(w) * r);
            o.scale.setScalar(0.17 + zufall() * 0.06);
            o.updateMatrix();
            this.fruechte.setMatrixAt(i, o.matrix);
        }
        this.szene.add(holz, this.fruechte);
    }

    punktwolke(n, groesse, f, ort)
    {
        const bild = document.createElement('canvas');
        bild.width = bild.height = 64;
        const g = bild.getContext('2d');
        const v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        v.addColorStop(0, 'rgba(255,255,255,1)');
        v.addColorStop(0.4, 'rgba(255,255,255,0.5)');
        v.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = v;
        g.fillRect(0, 0, 64, 64);
        const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n }, ort).flat(), 3));
        const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: groesse, color: f, map: new THREE.CanvasTexture(bild), transparent: true, depthWrite: false }));
        p.frustumCulled = false;
        this.szene.add(p);
        return p;
    }

    aktualisiere(volk, zeit, dt, beute)
    {
        const { tag } = volk;
        const { uniforms: u } = this;
        u.uZeit.value = zeit;
        farbe('gras', tag, this.grasstoff.color);
        farbe('boden', tag, this.boden.material.color);
        this.huegel.color.copy(this.boden.material.color).lerp(c.set('#6f979c'), 0.3);
        farbe('laub', tag, this.laubstoff.color);
        farbe('himmel', tag, this.himmel.material.uniforms.oben.value);
        farbe('dunst', tag, this.szene.fog.color);
        this.himmel.material.uniforms.unten.value.copy(this.szene.fog.color);
        this.himmel.material.uniforms.wolken.value = 0.5 + 0.12 * Math.cos(tag / 365 * 6.283);
        farbe('licht', tag, this.sonne.color);
        this.sonne.intensity = volk.kalt ? 2.3 : 3.1;
        const n8 = this.nacht;
        const himmel = this.himmel.material.uniforms;
        himmel.nacht.value = n8;
        himmel.oben.value.lerp(c.set('#0b1c4a'), n8);
        this.szene.fog.color.lerp(c.set('#1d3560'), n8);
        himmel.unten.value.copy(this.szene.fog.color);
        this.sonne.color.lerp(c.set('#8fb2ff'), n8);
        this.sonne.intensity *= 1 - 0.8 * n8;
        this.umgebung.intensity = 1.5 - 1.05 * n8;
        this.leuchten.visible = n8 > 0.02 && tag > 135 && tag < 225;
        this.leuchten.material.opacity = n8 * (0.65 + 0.35 * Math.sin(zeit * 1.7));
        this.leuchten.position.set(Math.sin(zeit * 0.23) * 1.6, Math.sin(zeit * 0.5) * 0.4, Math.cos(zeit * 0.19) * 1.6);
        const blueht = tag > 104 && tag < 134;
        this.fruechte.visible = blueht || (tag > 205 && tag < 292);
        this.fruechte.material.color.set(blueht ? '#ffe9ef' : '#d8321f');

        const a = Math.min(1, dt * 1.2);
        const welkt = volk.stoerungen.trachtmangel ? 1 : 0;
        this.bluete += ((welkt ? 0.55 : Math.min(1, volk.tracht * 1.7)) - this.bluete) * a;
        u.uBluete.value = Math.max(0.001, this.bluete);
        u.uWelk.value += (Math.max(welkt, tag > 280 || tag < 60 ? 0.8 : 0) - u.uWelk.value) * a;
        if (welkt) this.grasstoff.color.lerp(c.set('#b59a4e'), u.uWelk.value * 0.8);

        const belaubt = Math.round(wert(BELAUBT, tag) * 60) / 60;
        if (belaubt !== this.belaubt) {
            this.belaubt = belaubt;
            const o = new THREE.Object3D();
            this.laubplaetze.forEach((l, i) => {
                o.position.set(l.x, l.y, l.z);
                o.scale.setScalar(Math.max(0.001, l.g * belaubt));
                o.updateMatrix();
                this.laub.setMatrixAt(i, o.matrix);
            });
            this.laub.instanceMatrix.needsUpdate = true;
        }

        const schneit = tag >= 325 || tag < 50;
        this.flocken.visible = beute.schnee.visible = schneit;
        if (schneit) {
            const p = this.flocken.geometry.attributes.position;
            for (let i = 0; i < p.count; i++) {
                let y = p.getY(i) - dt * (1.6 + (i % 7) * 0.22);
                // In der Beute schneit es nicht.
                const x = p.getX(i), z = p.getZ(i);
                if (y < 0 || Math.abs(x) < 13.5 && z > -8 && z < 2.6 && y < 17) y = 45;
                p.setXYZ(i, x + Math.sin(zeit + i) * dt * 0.5, y, z);
            }
            p.needsUpdate = true;
        }
        const n = this.nebel.material;
        n.opacity += ((volk.stoerungen.pestizid ? 0.2 : 0) - n.opacity) * a;
        this.nebel.visible = n.opacity > 0.005;
        this.nebel.position.x = Math.sin(zeit * 0.2) * 2;
    }
}
