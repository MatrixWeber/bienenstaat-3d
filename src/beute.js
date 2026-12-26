import * as THREE from 'three';
import { BRUTZONE, HONIGZONE, POLLENZONE, ZELLBREITE, ZELLEN } from './wabe.js';
import { brutstadium, HONIG_MAX, POLLEN_MAX } from './modell.js';

const TIEFE = 0.5;

function holztextur()
{
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
        const y = Math.random() * 256;
        g.strokeStyle = `rgba(90, 50, 15, ${0.04 + Math.random() * 0.13})`;
        g.lineWidth = 0.5 + Math.random() * 2.4;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(80, y + Math.random() * 8 - 4, 170, y + Math.random() * 8 - 4, 256, y);
        g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

function sechseck(r, loch)
{
    const s = new THREE.Shape();
    const ring = loch ? new THREE.Path() : null;
    for (let i = 0; i <= 6; i++) {
        const w = Math.PI / 6 + i * Math.PI / 3;
        s[i ? 'lineTo' : 'moveTo'](Math.cos(w) * r, Math.sin(w) * r);
        ring?.[i ? 'lineTo' : 'moveTo'](Math.cos(w) * loch, Math.sin(w) * loch);
    }
    if (ring) s.holes.push(ring);
    return s;
}

const POLLENFARBEN = ['#e8a020', '#d96f1c', '#f2c83a', '#b5a637', '#8f5a9a', '#e9d27a'];
const c = new THREE.Color();
const lage = new THREE.Object3D();

export class Beute
{
    constructor(szene)
    {
        const holz = holztextur();
        const roh = new THREE.MeshStandardMaterial({ color: '#d6a86c', map: holz, roughness: 0.85 });
        const innen = new THREE.MeshStandardMaterial({ color: '#a9763f', map: holz, roughness: 0.95 });
        const lack = new THREE.MeshStandardMaterial({ color: '#3f7f9c', map: holz, roughness: 0.6 });
        const blech = new THREE.MeshStandardMaterial({ color: '#9aa7ab', metalness: 0.65, roughness: 0.42 });
        const stein = new THREE.MeshStandardMaterial({ color: '#8c8578', roughness: 1 });
        const kasten = (x1, x2, y1, y2, z1, z2, stoff) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), stoff);
            m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
            m.castShadow = m.receiveShadow = true;
            szene.add(m);
            return m;
        };
        // Außen lackiert, innen und an der Schnittkante rohes Holz. Reihenfolge: +x −x +y −y +z −z
        const rechtsAussen = [lack, innen, roh, roh, roh, lack];
        const linksAussen = [innen, lack, roh, roh, roh, lack];
        kasten(-12.5, 12.4, 1.35, 1.7, -7, 1.9, [lack, lack, roh, lack, roh, lack]);
        kasten(-12.5, 12.4, 1.7, 15.7, -7, -6.5, [lack, lack, roh, roh, innen, lack]);
        kasten(-12.5, -12, 1.7, 15.7, -6.5, 1.9, linksAussen);
        kasten(11.9, 12.4, 2.75, 15.7, -6.5, 1.9, rechtsAussen);
        kasten(11.9, 12.4, 1.7, 2.75, -6.5, -0.4, rechtsAussen);
        kasten(11.9, 12.4, 1.7, 2.75, 1.45, 1.9, rechtsAussen);
        kasten(-13, 12.9, 15.7, 16.15, -7.5, 1.9, [lack, lack, roh, roh, roh, lack]);
        kasten(-13.3, 13.2, 16.15, 16.4, -7.8, 2.1, blech);
        kasten(12.4, 15.3, 1.5, 1.7, -1.4, 2.4, roh);
        for (const x of [-9, 9]) for (const z of [-5, 0.5]) kasten(x - 1.5, x + 1.5, -0.2, 1.35, z - 1, z + 1, stein);
        this.schnee = kasten(-13.3, 13.2, 16.4, 17.1, -7.8, 2.1, new THREE.MeshStandardMaterial({ color: '#f7fbff', roughness: 0.9 }));

        // Rähmchen der vorderen Wabe und zwei Waben dahinter
        for (const z of [-0.25, -2.6, -4.8]) {
            kasten(-11.95, 11.85, 14.95, 15.45, z - 0.28, z + 0.28, roh);
            kasten(-11.75, -11.35, 2.1, 14.95, z - 0.22, z + 0.22, roh);
            kasten(11.35, 11.7, 2.1, 14.95, z - 0.22, z + 0.22, roh);
            kasten(-11.75, 11.7, 2.05, 2.32, z - 0.22, z + 0.22, roh);
        }
        const wachs = new THREE.MeshStandardMaterial({ color: '#b97f2f', roughness: 0.75 });
        for (const z of [-2.6, -4.8]) kasten(-11.3, 11.3, 2.5, 14.9, z - 0.3, z + 0.3, wachs);

        this.bauWabe(szene);
        this.bauInhalt(szene);
        this.bauPuppe(szene);
        this.weisel = [0, 1, 2, 3].map(() => {
            const g = new THREE.LatheGeometry([[0.02, -0.85], [0.17, -0.8], [0.23, -0.55], [0.27, -0.25], [0.3, 0], [0.12, 0.16], [0, 0.2]].map(p => new THREE.Vector2(...p)), 12);
            const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#d59a4e', roughness: 0.9 }));
            m.castShadow = true;
            m.visible = false;
            szene.add(m);
            return m;
        });
    }

    bauWabe(szene)
    {
        const r = ZELLBREITE / Math.sqrt(3);
        const wand = new THREE.ExtrudeGeometry(sechseck(r * 1.01, r * 0.84), { depth: TIEFE, bevelEnabled: false }).translate(0, 0, -TIEFE);
        // Zellränder fangen Licht, nach hinten wird es dunkel. Das ersetzt eine teure Umgebungsverdeckung.
        const wp = wand.attributes.position, wn = wand.attributes.normal;
        wand.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: wp.count }, (_, i) => Array(3).fill(wn.getZ(i) > 0.5 ? 1.18 : wp.getZ(i) > -0.1 ? 0.8 : 0.16)).flat(), 3));
        const netz = new THREE.InstancedMesh(wand, new THREE.MeshLambertMaterial({ vertexColors: true }), ZELLEN.length);
        netz.receiveShadow = true;
        ZELLEN.forEach((z, i) => {
            lage.position.set(z.x, z.y, z.neu ? -0.06 : 0);
            lage.updateMatrix();
            netz.setMatrixAt(i, lage.matrix);
            // Altes Brutwachs ist dunkel, frisches Wachs fast weiß.
            netz.setColorAt(i, c.set(z.neu ? '#f6e3a6' : z.zone === 'brut' ? '#a8672a' : z.zone === 'pollen' ? '#c98a37' : '#dba447').offsetHSL(0, 0, (Math.random() - 0.5) * 0.05));
        });
        szene.add(netz);
        const rueckwand = new THREE.InstancedMesh(new THREE.ShapeGeometry(sechseck(r)), new THREE.MeshLambertMaterial({ color: '#3d210b', side: THREE.DoubleSide }), ZELLEN.length);
        ZELLEN.forEach((z, i) => rueckwand.setMatrixAt(i, lage.matrix.makeTranslation(z.x, z.y, -TIEFE)));
        szene.add(rueckwand);
    }

    bauInhalt(szene)
    {
        const r = ZELLBREITE / Math.sqrt(3) * 0.86;
        const kuppel = new THREE.SphereGeometry(r, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).rotateZ(Math.PI / 6);
        this.fuellung = new THREE.InstancedMesh(kuppel, new THREE.MeshStandardMaterial({ roughness: 0.2 }), ZELLEN.length);
        this.larven = new THREE.InstancedMesh(new THREE.TorusGeometry(0.085, 0.045, 6, 12, 4.7), new THREE.MeshStandardMaterial({ color: '#fffbef', roughness: 0.35, emissive: '#5a5040' }), BRUTZONE.length);
        this.eier = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.024, 0.11, 3, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, emissive: '#77726a' }), BRUTZONE.length);
        this.fuellung.receiveShadow = true;
        for (const m of [this.fuellung, this.larven, this.eier]) { m.frustumCulled = false; szene.add(m); }
        // Feste Zufallswerte je Zelle, damit Farben beim Aktualisieren nicht flackern
        this.eigen = ZELLEN.map(() => Math.random());
    }

    /** Die begleitete Puppe ist ohne Deckel zu sehen, mit dem Kopf zum Betrachter. */
    bauPuppe(szene)
    {
        const kugel = (r, x, y, z, stoff, parent) => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), stoff);
            m.scale.set(...r);
            m.position.set(x, y, z);
            parent.add(m);
        };
        this.puppe = new THREE.Group();
        this.haut = new THREE.MeshStandardMaterial({ roughness: 0.35, emissive: '#3a342a' });
        this.augen = new THREE.MeshStandardMaterial({ roughness: 0.2 });
        kugel([0.17, 0.17, 0.16], 0, 0, -0.26, this.haut, this.puppe);
        kugel([0.13, 0.12, 0.11], 0, 0.02, -0.07, this.haut, this.puppe);
        for (const s of [-1, 1]) {
            kugel([0.045, 0.07, 0.05], s * 0.095, 0.04, -0.03, this.augen, this.puppe);
            kugel([0.012, 0.07, 0.014], s * 0.035, -0.045, 0.035, this.haut, this.puppe);
            for (const y of [-0.13, -0.17]) kugel([0.06, 0.018, 0.02], s * 0.07, y, -0.09, this.haut, this.puppe);
        }
        this.puppe.visible = false;
        szene.add(this.puppe);
    }

    zelle(nr, z, hoehe, farbe, streuung = 0.06)
    {
        const { x, y } = ZELLEN[nr];
        lage.position.set(x, y, z);
        lage.rotation.set(0, 0, 0);
        lage.scale.set(1, 1, Math.max(hoehe, 0.001));
        lage.updateMatrix();
        this.fuellung.setMatrixAt(nr, lage.matrix);
        this.fuellung.setColorAt(nr, c.set(farbe).offsetHSL(0, 0, (this.eigen[nr] - 0.5) * streuung));
    }

    aktualisiere(volk)
    {
        for (const z of ZELLEN) this.zelle(z.nr, -TIEFE + 0.01, 0.02, z.neu ? '#c9a55c' : '#371c09');
        const honig = Math.round(volk.honig / HONIG_MAX * HONIGZONE.length);
        // Reifer Honig ist verdeckelt, der zuletzt eingetragene noch offen und glänzend.
        HONIGZONE.slice(0, honig).forEach((z, i) => {
            if (i < honig * 0.72) this.zelle(z.nr, -0.05, 0.28, '#e6b556');
            else this.zelle(z.nr, -0.2, 0.1, '#d97400');
        });
        const pollen = Math.round(volk.pollen / POLLEN_MAX * POLLENZONE.length);
        POLLENZONE.slice(0, pollen).forEach(z => this.zelle(z.nr, -0.22, 0.2, POLLENFARBEN[Math.floor(this.eigen[z.nr] * POLLENFARBEN.length)]));

        let larven = 0, eier = 0;
        this.puppe.visible = false;
        for (const b of volk.brut) {
            const stadium = brutstadium(b);
            const { x, y } = ZELLEN[b.zelle];
            if (stadium === 'puppe' && b.begleitet) {
                // Erst färben sich die Augen, dann der ganze Körper.
                const reif = (b.alter - 9) / 12;
                this.puppe.visible = true;
                this.puppe.position.set(x, y, 0);
                this.haut.color.set('#fff8e6').lerp(c.set('#b9782c'), Math.max(0, reif * 1.8 - 0.8));
                this.augen.color.set('#ffe6dc').lerp(c.set('#3a1030'), Math.min(1, reif * 1.7));
                continue;
            }
            if (stadium === 'puppe') {
                // Drohnenbrut wölbt sich deutlich höher.
                this.zelle(b.zelle, -0.04, b.kaste === 'drohn' ? 0.95 : 0.4, b.kaste === 'drohn' ? '#c99a5b' : '#bd8443');
                continue;
            }
            const ei = stadium === 'ei';
            lage.position.set(x, y, ei ? -0.36 : -0.3);
            lage.rotation.set(ei ? 1.1 : 0, 0, this.eigen[b.zelle] * 6.3);
            lage.scale.setScalar(ei ? 1 : 0.5 + (b.alter - 3) / 6 * 0.75);
            lage.updateMatrix();
            if (ei) this.eier.setMatrixAt(eier++, lage.matrix); else {
                // Kalkbrut: erkrankte Larven werden hart und grau wie Kreide.
                this.larven.setColorAt(larven, c.set(volk.stoerungen.krankheit && !b.begleitet && this.eigen[b.zelle] < 0.35 ? '#77786a' : '#ffffff'));
                this.larven.setMatrixAt(larven++, lage.matrix);
            }
        }
        this.eier.count = eier;
        this.larven.count = larven;
        for (const m of [this.fuellung, this.eier, this.larven]) m.instanceMatrix.needsUpdate = true;
        this.fuellung.instanceColor.needsUpdate = true;
        if (this.larven.instanceColor) this.larven.instanceColor.needsUpdate = true;

        const n = volk.notzucht;
        this.weisel.forEach((m, i) => {
            const nr = n?.zellen?.[i];
            m.visible = nr !== undefined && n.phase === 'weiselzellen';
            if (!m.visible) return;
            m.position.set(ZELLEN[nr].x, ZELLEN[nr].y, 0.18);
            m.scale.setScalar(0.35 + 0.65 * Math.min(1, n.tage / 7));
        });
    }
}

