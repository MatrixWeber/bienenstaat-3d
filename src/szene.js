import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Bienenbild, hornissenform, lage } from './bienen.js';
import { Beute } from './beute.js';
import { Natur } from './natur.js';
import { FELDER, FLUGLOCH, SONNE, tanzwinkel } from './tanz.js';

const START = { ort: new THREE.Vector3(12, 12.5, 37), ziel: new THREE.Vector3(5.5, 7, 0) };
// Von schräg vorn sieht man Wabe und Flug ohne Kameraschwenk.
const FOLGEBLICK = new THREE.Vector3(0.22, 0.3, 1).normalize();
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Szene
{
    constructor(leinwand, schwarm)
    {
        this.schwarm = schwarm;
        this.renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.95;
        this.renderer.shadowMap.enabled = true;
        this.szene = new THREE.Scene();
        this.kamera = new THREE.PerspectiveCamera(42, 1, 0.1, 700);
        this.steuerung = new OrbitControls(this.kamera, leinwand);
        Object.assign(this.steuerung, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.53, minDistance: 2, maxDistance: 85 });
        this.kamera.position.copy(START.ort);
        this.steuerung.target.copy(START.ziel);

        this.natur = new Natur(this.szene);
        // Kleine Kunstumgebung, damit Honig, Panzer und Flügel etwas zu spiegeln haben
        const studio = new THREE.Scene();
        studio.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({
            side: THREE.BackSide, vertexShader: 'varying vec3 r; void main() { r = position / 10.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `varying vec3 r; void main() {
                vec3 f = mix(vec3(0.2, 0.22, 0.08), vec3(0.5, 0.72, 0.95), smoothstep(-0.08, 0.12, r.y));
                gl_FragColor = vec4(f + vec3(9.0, 7.6, 5.2) * smoothstep(0.93, 0.97, dot(r, normalize(vec3(-0.35, 0.75, 0.6)))), 1.0); }`,
        })));
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.szene.environment = pmrem.fromScene(studio, 0.02).texture;
        this.szene.environmentIntensity = 0.45;
        pmrem.dispose();
        this.beute = new Beute(this.szene);
        this.bienen = new Bienenbild(this.szene);
        this.hornissen = new THREE.InstancedMesh(hornissenform(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), 3);
        this.hornissen.frustumCulled = false;
        this.hornissen.castShadow = true;
        this.szene.add(this.hornissen);

        this.fuellicht = new THREE.PointLight('#ffcf8c', 70, 34, 1.6);
        this.fuellicht.position.set(-2, 9, 11);
        this.szene.add(this.fuellicht);

        this.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, fog: false }));
        this.ring.renderOrder = 5;
        this.szene.add(this.ring);
        this.bauPheromon();
        this.bauTanzlinien();

        this.zeigePheromon = true;
        this.zeigeTanz = false;
        this.folgt = null;
        this.fahrt = null;
        this.nacht = false;
        // Gedrückte Pfeiltasten
        this.tasten = new Set();
        // Die ersten Bilder zählen nicht, da werden noch Shader übersetzt.
        this.dauer = { summe: 0, bilder: -90 };
        this.stufe = 0;
        this.groesse();
        addEventListener('resize', () => this.groesse());
        leinwand.addEventListener('wheel', e => { this.abstand = THREE.MathUtils.clamp((this.abstand ?? 6) * (e.deltaY > 0 ? 1.1 : 0.9), 2.5, 30); }, { passive: true });
    }

    groesse()
    {
        this.renderer.setPixelRatio([Math.min(devicePixelRatio, 2), 1, 0.85, 0.75][this.stufe]);
        this.renderer.setSize(innerWidth, innerHeight, false);
        this.kamera.aspect = innerWidth / innerHeight;
        // Im Hochformat weiter öffnen, damit die Beute ins Bild passt.
        this.kamera.fov = this.kamera.aspect < 1 ? 66 : 42;
        this.kamera.updateProjectionMatrix();
    }

    bauPheromon()
    {
        this.pheromon = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, staerke: { value: 1 } },
            vertexShader: 'varying vec2 p; void main() { p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `uniform float t, staerke; varying vec2 p;
                void main() {
                    float r = length(p);
                    float welle = pow(0.5 + 0.5 * cos((r * 3.2 - t * 0.35) * 6.2832), 7.0);
                    gl_FragColor = vec4(0.72, 0.5, 1.0, (welle * 0.5 + 0.1) * smoothstep(1.0, 0.25, r) * staerke);
                    #include <colorspace_fragment>
                }`,
        }));
        this.pheromon.renderOrder = 2;
        this.szene.add(this.pheromon);
    }

    balken(gruppe, laenge, farbe, dicke = 0.05)
    {
        const m = new THREE.Mesh(new THREE.BoxGeometry(dicke, laenge, dicke).translate(0, laenge / 2, 0), new THREE.MeshBasicMaterial({ color: farbe, fog: false }));
        gruppe.add(m);
        return m;
    }

    bauTanzlinien()
    {
        const SONNENGELB = '#ffdf2e', FELDBLAU = '#19b7ff';
        this.tanzbild = new THREE.Group();
        this.senkrecht = this.balken(this.tanzbild, 2.3, SONNENGELB);
        this.tanzrichtung = this.balken(this.tanzbild, 2.3, FELDBLAU);
        const scheibe = (r, f) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), new THREE.MeshBasicMaterial({ color: f, fog: false }));
        const kopf = scheibe(0.15, SONNENGELB);
        kopf.position.y = 2.4;
        this.senkrecht.add(kopf);
        this.bogen = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false }));
        this.tanzbild.add(this.bogen);

        this.bodenbild = new THREE.Group();
        this.bodenbild.position.set(FLUGLOCH.x + 1.6, 1.95, FLUGLOCH.z);
        const flach = new THREE.Group();
        flach.rotation.x = -Math.PI / 2;
        this.bodenbild.add(flach);
        const sonnenlinie = this.balken(flach, 11, SONNENGELB, 0.12);
        sonnenlinie.rotation.z = -Math.atan2(SONNE.x, -SONNE.z);
        const sonne = scheibe(0.55, SONNENGELB);
        sonne.position.y = 11.4;
        sonnenlinie.add(sonne);
        this.feldlinie = this.balken(flach, 1, FELDBLAU, 0.12);
        this.szene.add(this.tanzbild, this.bodenbild);
        for (const g of [this.tanzbild, this.bodenbild]) g.visible = false;
    }

    zeichneTanzlinien(auswahl)
    {
        // Auf der Tour gilt nur der Tanz der begleiteten Biene, draußen bleibt ihre Linie zum Feld stehen.
        const taenzerin = auswahl?.tanz?.laeuft || auswahl?.tour ? auswahl : this.schwarm.tanzende.find(k => k.tanz.laeuft);
        const zeigen = this.zeigeTanz && taenzerin;
        this.tanzbild.visible = this.bodenbild.visible = Boolean(zeigen);
        if (!zeigen) { this.feldNr = null; return; }
        this.tanzbild.visible = Boolean(taenzerin.tanz?.laeuft);
        if (this.tanzbild.visible) this.tanzbild.position.set(taenzerin.tanz.x, taenzerin.tanz.y, 0.42);
        if (this.feldNr === taenzerin.feld) return;
        this.feldNr = taenzerin.feld;
        const feld = FELDER[taenzerin.feld];
        const w = tanzwinkel(feld);
        this.tanzrichtung.rotation.z = -w;
        this.bogen.geometry.dispose();
        this.bogen.geometry = new THREE.RingGeometry(1.25, 1.31, 32, 1, Math.PI / 2 - Math.max(w, 0), Math.abs(w));
        const dx = feld.x - this.bodenbild.position.x, dz = feld.z - this.bodenbild.position.z;
        this.feldlinie.rotation.z = -Math.atan2(dx, -dz);
        this.feldlinie.scale.y = Math.hypot(dx, dz);
    }

    /** Nächste Biene zum Klickpunkt am Bildschirm, bei Gleichstand die vordere. */
    treffer(x, y)
    {
        const p = new THREE.Vector3();
        let beste = null, wert = Infinity;
        for (const k of this.schwarm.koerper.values()) {
            // Von hinten und von der Seite verdeckt die Beute ihre Bewohner.
            if (k.p.x < 12 && (this.kamera.position.z < 1.9 || Math.abs(this.kamera.position.x) > 60)) continue;
            const tiefe = p.copy(k.p).distanceTo(this.kamera.position);
            p.project(this.kamera);
            if (p.z > 1) continue;
            const d = Math.hypot((p.x + 1) / 2 * innerWidth - x, (1 - p.y) / 2 * innerHeight - y);
            const radius = Math.max(16, (k.biene.kaste === 'koenigin' ? 0.7 : 0.4) * innerHeight / tiefe);
            if (d < radius && d + tiefe * 0.2 < wert) { wert = d + tiefe * 0.2; beste = k; }
        }
        return beste;
    }

    folge(k, abstand = 6)
    {
        this.folgt = k;
        this.abstand = abstand;
        this.fahrt = null;
        this.steuerung.enabled = !k;
    }

    zeigeUebersicht()
    {
        this.folge(null);
        this.fahre(START.ort, START.ziel);
    }

    fahre(ort, ziel)
    {
        this.fahrt = { ort: ort.clone(), ziel: ziel.clone() };
        if (ruhig) { this.kamera.position.copy(ort); this.steuerung.target.copy(ziel); this.fahrt = null; }
    }

    kamerafuehrung(dt)
    {
        const ziel = this.steuerung.target;
        if (this.tasten.size) {
            const an = t => Number(this.tasten.has(`Arrow${t}`));
            const weite = Math.max(3, this.kamera.position.distanceTo(ziel)) * dt * 0.55;
            hilf.setFromMatrixColumn(this.kamera.matrix, 0).setY(0).normalize().multiplyScalar((an('Right') - an('Left')) * weite);
            hilf.y = (an('Up') - an('Down')) * weite;
            hilf.add(ziel).clamp(WEITE_MIN, WEITE_MAX).sub(ziel);
            ziel.add(hilf);
            this.kamera.position.add(hilf);
        }
        if (this.folgt) {
            const { p } = this.folgt;
            ziel.lerp(p, 1 - Math.exp(-dt * 5));
            const wunsch = hilf.copy(p).addScaledVector(FOLGEBLICK, this.abstand);
            this.kamera.position.lerp(wunsch, 1 - Math.exp(-dt * (ruhig ? 20 : 2.4)));
            this.kamera.position.y = Math.max(1.2, this.kamera.position.y);
            this.kamera.lookAt(ziel);
            return;
        }
        if (this.fahrt) {
            const a = 1 - Math.exp(-dt * 3);
            this.kamera.position.lerp(this.fahrt.ort, a);
            ziel.lerp(this.fahrt.ziel, a);
            if (this.kamera.position.distanceTo(this.fahrt.ort) < 0.1) this.fahrt = null;
        }
        this.steuerung.update();
        this.kamera.position.y = Math.max(0.8, this.kamera.position.y);
    }

    zeichne(volk, dt, auswahl)
    {
        this.kamerafuehrung(dt);
        this.bienen.zeichne(this.schwarm);
        this.schwarm.hornissen.forEach((h, i) => this.hornissen.setMatrixAt(i, lage(h, matrix)));
        this.hornissen.instanceMatrix.needsUpdate = true;
        this.hornissen.visible = this.schwarm.hornissen.some(h => h.p.x < 50);
        this.natur.nacht += (Number(this.nacht) - this.natur.nacht) * Math.min(1, dt * 1.4);
        this.natur.aktualisiere(volk, this.schwarm.zeit, dt, this.beute);

        const hell = 1 - this.natur.nacht;
        this.szene.environmentIntensity = 0.1 + 0.35 * hell;
        this.fuellicht.intensity = 50 + 20 * hell;

        const koenigin = volk.koenigin && this.schwarm.koerper.get(volk.koenigin.id);
        const u = this.pheromon.material.uniforms;
        u.t.value = this.schwarm.zeit;
        u.staerke.value = volk.zusammenbruch ? 0 : volk.pheromon;
        // Ohne Königin verblassen die Wellen dort, wo sie zuletzt war.
        if (koenigin?.ort === 'wabe') this.pheromon.position.set(koenigin.p.x, koenigin.p.y, 0.3);
        this.pheromon.visible = this.zeigePheromon && u.staerke.value > 0.02 && !volk.kalt;

        this.ring.visible = Boolean(auswahl);
        if (auswahl) {
            this.ring.position.copy(auswahl.p);
            this.ring.quaternion.copy(this.kamera.quaternion);
            const tiefe = this.kamera.position.distanceTo(auswahl.p);
            this.ring.scale.setScalar(Math.max(auswahl.brut ? 0.5 : auswahl.biene.kaste === 'koenigin' ? 1.2 : 0.8, tiefe * 0.028));
        }
        this.zeichneTanzlinien(auswahl);
        this.renderer.render(this.szene, this.kamera);
    }

    /** Senkt bei anhaltend niedriger Bildrate die Qualität: erst Pixeldichte und Gras, dann Auflösung, dann Schatten. */
    pruefeTempo(dt)
    {
        if (document.hidden || dt > 0.4) return;
        if (++this.dauer.bilder <= 0) return;
        this.dauer.summe += dt;
        if (this.dauer.bilder < 120) return;
        this.bildrate = this.dauer.bilder / this.dauer.summe;
        this.dauer = { summe: 0, bilder: 0 };
        if (this.stufe >= 3 || this.bildrate > [54, 46, 38][this.stufe]) return;
        this.stufe++;
        if (this.stufe === 1) this.natur.gras.count = Math.floor(this.natur.gras.count * 0.55);
        if (this.stufe === 3) this.natur.sonne.castShadow = false;
        this.groesse();
    }
}

const hilf = new THREE.Vector3();
const WEITE_MIN = new THREE.Vector3(-35, 0.5, -45), WEITE_MAX = new THREE.Vector3(55, 24, 25);
const matrix = new THREE.Matrix4();
