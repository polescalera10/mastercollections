/* Estuche de piel y paquete de cartón. Y hacia arriba, base en y = 0. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';

const P = (o) => new THREE.MeshPhysicalMaterial(o);
const mesh = (parent, geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m; };

function rrect(w, d, r, Ctor = THREE.Shape, x = 0, y = 0) {
  const s = new Ctor(), a = w / 2, b = d / 2;
  s.moveTo(x - a + r, y - b); s.lineTo(x + a - r, y - b); s.absarc(x + a - r, y - b + r, r, -Math.PI / 2, 0);
  s.lineTo(x + a, y + b - r); s.absarc(x + a - r, y + b - r, r, 0, Math.PI / 2);
  s.lineTo(x - a + r, y + b); s.absarc(x - a + r, y + b - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x - a, y - b + r); s.absarc(x - a + r, y - b + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
/* Extruye una planta hacia arriba */
function up(shape, h, bevel = 0.06, seg = 4) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 20 });
  g.translate(0, 0, bevel); g.rotateX(-Math.PI / 2);
  return toCreasedNormals(g, 0.6);
}

export const CASE = { W: 14.3, D: 7.8, H: 4.4, LID: 1.5, slots: [-4.4, 0, 4.4], seat: 4.05 };

export function makeCase() {
  const { W, D, H, LID, slots } = CASE, root = new THREE.Group();
  const leather = P({ color: '#0f1d38', roughness: 0.46, normalMap: T.tex(T.leatherNormal(), { repeat: 0.3 }), normalScale: new THREE.Vector2(0.55, 0.55), clearcoat: 0.25, clearcoatRoughness: 0.45 });
  const suede = P({ color: '#b9b1a3', roughness: 1, normalMap: T.tex(T.suedeNormal(), { repeat: 1.7 }), sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#fff4e0') });
  const pillow = suede.clone(); pillow.color.set('#c2baac');
  const metal = P({ color: '#d9dce1', metalness: 1, roughness: 0.14 });
  const foil = (text, size, gap) => P({ color: '#e3e6ea', metalness: 1, roughness: 0.22, transparent: true, alphaMap: null, map: T.tex(T.foil(text, size, gap), { srgb: true, wrap: false }), polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false });

  const wall = rrect(W, D, 0.5); wall.holes.push(rrect(W - 0.6, D - 0.6, 0.3, THREE.Path));
  mesh(root, up(wall, H), leather);
  mesh(root, up(rrect(W - 0.1, D - 0.1, 0.45), 0.3), leather);
  const rim = rrect(W - 0.56, D - 0.56, 0.32); rim.holes.push(rrect(W - 0.72, D - 0.72, 0.28, THREE.Path));
  mesh(root, up(rim, H + 0.05 - 3.2, 0.02), metal).position.y = 3.2;

  /* Bandeja con tres huecos */
  const tray = rrect(W - 0.7, D - 0.7, 0.28); slots.forEach((x) => tray.holes.push(rrect(2.75, 6.1, 0.55, THREE.Path, x, 0)));
  mesh(root, up(tray, 0.5, 0.14, 6), suede).position.y = 2.55;
  mesh(root, new THREE.PlaneGeometry(W - 0.7, D - 0.7).rotateX(-Math.PI / 2), pillow).position.y = 0.4;
  slots.forEach((x) => { const p = mesh(root, new RoundedBoxGeometry(2.45, 3.1, 4.5, 10, 0.75), pillow); p.position.set(x, 1.95, 0); });

  mesh(root, new RoundedBoxGeometry(1.3, 0.36, 0.14, 4, 0.05), metal).position.set(0, H - 0.3, D / 2 + 0.03);

  /* Tapa abisagrada atrás */
  const hinge = new THREE.Group(); hinge.position.set(0, H + 0.02, -D / 2 + 0.1); root.add(hinge);
  const lid = new THREE.Group(); lid.position.set(0, 0, D / 2 - 0.1); hinge.add(lid);
  const lw = rrect(W, D, 0.5); lw.holes.push(rrect(W - 0.6, D - 0.6, 0.3, THREE.Path));
  mesh(lid, up(lw, LID), leather);
  mesh(lid, up(rrect(W, D, 0.5), 0.3, 0.12, 6), leather).position.y = LID - 0.3;
  const lining = mesh(lid, new RoundedBoxGeometry(W - 0.75, 0.4, D - 0.75, 6, 0.18), suede); lining.position.y = LID - 0.5;
  const inFoil = mesh(lid, new THREE.PlaneGeometry(8.4, 1.05).rotateX(Math.PI / 2), foil('MASTER COLLECTIONS', 92, 40), false); inFoil.position.y = LID - 0.705; inFoil.material.color.set('#8c7a55');
  const outFoil = mesh(lid, new THREE.PlaneGeometry(6.4, 0.8).rotateX(-Math.PI / 2), foil('MASTER COLLECTIONS', 92, 40), false); outFoil.position.y = LID + 0.004;
  return { root, lid(k) { hinge.rotation.x = -1.82 * k; } };
}

export const BOX = { W: 16.3, D: 9.8, H: 7.4 };

export function makeParcel() {
  const { W, D, H } = BOX, t = 0.14, root = new THREE.Group();
  const cm = T.kraftColor(), nm = T.kraftNormal();
  const kraft = (rx, ry, tint = '#ffffff') => P({ color: tint, map: T.tex(cm, { srgb: true, repeat: [rx, ry] }), normalMap: T.tex(nm, { repeat: [rx * 1.3, ry * 1.3] }), normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.86, sheen: 0.25, sheenRoughness: 0.8 });
  const flute = (r) => P({ map: T.tex(T.fluteColor(), { srgb: true, repeat: [r, 1] }), roughness: 0.95 });
  /* Panel: caras de cartón y cantos ondulados */
  const panel = (parent, w, h, x, y, z, ry = 0) => {
    const k = kraft(w / 10, h / 10), e = flute(w * 1.4), e2 = flute(h * 1.4);
    const m = mesh(parent, new THREE.BoxGeometry(w, h, t), [e2, e2, e, e, k, k]);
    m.position.set(x, y, z); m.rotation.y = ry; return m;
  };
  panel(root, W, H + t, 0, (H + t) / 2, D / 2 - t / 2); panel(root, W, H + t, 0, (H + t) / 2, -D / 2 + t / 2);
  panel(root, D - t * 2, H, W / 2 - t / 2, H / 2, 0, Math.PI / 2); panel(root, D - t * 2, H, -W / 2 + t / 2, H / 2, 0, Math.PI / 2);
  mesh(root, new THREE.BoxGeometry(W - t, t, D - t), kraft(1.4, 1)).position.y = t / 2;

  /* Espuma con el hueco exacto del estuche */
  const foam = P({ color: '#24272c', roughness: 1, normalMap: T.tex(T.suedeNormal(), { repeat: 1.2 }) });
  const f = rrect(W - t * 2 - 0.04, D - t * 2 - 0.04, 0.05); f.holes.push(rrect(CASE.W + 0.16, CASE.D + 0.16, 0.55, THREE.Path));
  mesh(root, up(f, 5.6, 0.05), foam).position.y = t;
  mesh(root, up(rrect(W - 0.5, D - 0.5, 0.1), 0.35, 0.05), foam).position.y = t;

  /* Solapas: cortas debajo, largas encima */
  const flaps = [];
  const flap = (len, depth, x, z, ry, y, order) => {
    const h = new THREE.Group(); h.position.set(x, H + y, z); h.rotation.y = ry; root.add(h);
    const p = new THREE.Group(); h.add(p);
    const k = kraft(len / 10, depth / 10), e = flute(len * 1.4), e2 = flute(depth * 1.4);
    const m = mesh(p, new THREE.BoxGeometry(order ? len - 0.05 : len, t, depth), [e2, e2, k, k, e, e]); m.position.set(0, t / 2, depth / 2);
    flaps.push({ p, order }); return p;
  };
  flap(D - 0.1, W * 0.3, -W / 2 + 0.02, 0, Math.PI / 2, 0, 1); flap(D - 0.1, W * 0.3, W / 2 - 0.02, 0, -Math.PI / 2, 0, 1);
  flap(W, D / 2 - 0.01, 0, -D / 2, 0, t, 0); flap(W, D / 2 - 0.01, 0, D / 2, Math.PI, t, 0);

  /* Precinto: se retira de lado a lado */
  const tapeMat = P({ map: T.tex(T.tapePrint(), { srgb: true }), roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const tape = new THREE.Group(); root.add(tape);
  const tw = 1.5, top = mesh(tape, new THREE.PlaneGeometry(W, tw, 80, 1).rotateX(-Math.PI / 2), tapeMat); top.position.y = H + t * 2 + 0.02;
  const base = top.geometry.attributes.position.array.slice();
  const endMat = P({ color: '#1d3f78', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  const ends = [-1, 1].map((s) => { const e = mesh(tape, new THREE.PlaneGeometry(tw, 1.7).rotateY((s * Math.PI) / 2), endMat); e.position.set(s * (W / 2 + 0.012), H + t * 2 - 0.83, 0); return e; });

  const inMap = T.tex(T.labelPrint(true), { srgb: true, wrap: false }), outMap = T.tex(T.labelPrint(false), { srgb: true, wrap: false });
  const label = mesh(root, new THREE.PlaneGeometry(4.3, 3.02), P({ map: outMap, roughness: 0.5, clearcoat: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }), false);
  label.position.set(-4.9, 4.2, D / 2 + 0.012); label.receiveShadow = true;

  return {
    root,
    inbound(v) { label.material.map = v ? inMap : outMap; },
    open(k) {
      flaps.forEach(({ p, order }) => { const u = THREE.MathUtils.smoothstep(k, order * 0.35, 0.65 + order * 0.35); p.rotation.x = -(order ? 2.15 : 2.35) * u; });
    },
    /* k: 0 puesto, 1 retirado. El precinto se despega y se enrolla */
    tape(k) {
      tape.visible = k < 0.995; if (!tape.visible) return;
      const a = top.geometry.attributes.position, front = -W / 2 + k * (W + 1), R = 0.55;
      for (let i = 0; i < a.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2], over = front - x;
        if (k > 0 && over > 0) { const ang = Math.min(over / R, Math.PI * 1.2), rest = Math.max(0, over - R * Math.PI * 1.2); a.setXYZ(i, front - Math.sin(ang) * R - Math.cos(Math.PI * 1.2) * rest * -1, (1 - Math.cos(ang)) * R + Math.sin(-Math.PI * 1.2) * -rest * -1, z); }
        else a.setXYZ(i, x, 0, z);
      }
      a.needsUpdate = true; top.geometry.computeVertexNormals();
      ends[0].visible = k < 0.02; ends[1].visible = k < 0.93;
    },
  };
}
