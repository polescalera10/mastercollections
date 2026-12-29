/* Reloj de diseño propio, modelado por piezas. Eje de la esfera: +Z. 1 unidad = 10 mm. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';

const TAU = Math.PI * 2;
const v2 = (x, y) => new THREE.Vector2(x, y);

export function makeMaterials() {
  const brushed = T.tex(T.brushedNormal());
  /* Las UV del rotor son sus coordenadas: se centra el mapa circular sobre el eje */
  const rotorMap = T.tex(T.anisoMap(true), { wrap: false, repeat: 1 / 3.3 }); rotorMap.offset.set(0.5, 0.5);
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  return {
    polished: P({ color: '#e4e6e9', metalness: 1, roughness: 0.055 }),
    brushed: P({ color: '#c9ccd1', metalness: 1, roughness: 0.3, normalMap: brushed, normalScale: v2(0.5, 0.5) }),
    link: P({ color: '#c9ccd1', metalness: 1, roughness: 0.28, normalMap: brushed, normalScale: v2(0.4, 0.4) }),
    turned: P({ color: '#cfd2d7', metalness: 1, roughness: 0.3, anisotropy: 0.85, anisotropyMap: T.tex(T.anisoMap(true), { wrap: false }) }),
    engraving: P({ color: '#3d424b', metalness: 0.9, roughness: 0.6, alphaMap: null, transparent: true, map: T.tex(T.casebackEngraving(), { srgb: true, wrap: false }), polygonOffset: true, polygonOffsetFactor: -2 }),
    dial: (color) => P({ color, metalness: 0.92, roughness: 0.34, anisotropy: 0.9, anisotropyMap: T.tex(T.anisoMap(false), { wrap: false }), clearcoat: 0.6, clearcoatRoughness: 0.08 }),
    sub: (color) => P({ color, metalness: 0.9, roughness: 0.36, normalMap: T.tex(T.azurageNormal(), { wrap: false }), clearcoat: 0.4 }),
    print: P({ map: T.tex(T.dialPrint(), { srgb: true, wrap: false }), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }),
    subPrint: P({ map: T.tex(T.subdialPrint(), { srgb: true, wrap: false }), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }),
    /* Cristal: solo aporta reflejo, sin velar lo que hay debajo */
    glass: P({ color: '#000', roughness: 0.02, metalness: 0, ior: 1.7, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.8 }),
    plate: P({ color: '#bfc3c9', metalness: 1, roughness: 0.3, normalMap: T.tex(T.perlageNormal(), { repeat: 1.1 }), normalScale: v2(0.55, 0.55) }),
    bridge: P({ color: '#d3d5d8', metalness: 1, roughness: 0.27, normalMap: T.tex(T.genevaNormal(), { repeat: 0.34 }), normalScale: v2(0.55, 0.55) }),
    gold: P({ color: '#dcb988', metalness: 1, roughness: 0.2 }),
    rotor: P({ color: '#e6cba6', metalness: 1, roughness: 0.3, anisotropy: 0.9, anisotropyMap: rotorMap }),
    ruby: P({ color: '#b0102f', metalness: 0, roughness: 0.05, clearcoat: 1, emissive: '#4a0010', emissiveIntensity: 0.6 }),
    blued: P({ color: '#4067dd', metalness: 1, roughness: 0.16 }),
    dark: P({ color: '#15171b', metalness: 0.6, roughness: 0.5 }),
  };
}

/* ---------- utilidades de geometría ---------- */
const lathe = (pts, seg = 192) => {
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => v2(r, z)), seg);
  g.rotateX(Math.PI / 2);
  return toCreasedNormals(g, 0.45);
};
const extrude = (shape, depth, bevel = 0.02, seg = 2, curve = 48) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: curve, bevelOffset: -bevel });
  const groups = g.groups.map((x) => ({ ...x }));
  const out = toCreasedNormals(g, 0.5);
  out.clearGroups(); groups.forEach((x) => out.addGroup(x.start, x.count, x.materialIndex));
  return out;
};
const disc = (r, z, seg = 128) => new THREE.CircleGeometry(r, seg).translate(0, 0, z);
const cyl = (r, h, x, y, z, seg = 32) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2).translate(x, y, z);
const clean = (g) => { const n = g.index ? g.toNonIndexed() : g; n.clearGroups(); Object.keys(n.attributes).forEach((k) => { if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); }); return n; };
const merge = (list) => mergeGeometries(list.map(clean));

/* Índice aplicado: tronco de pirámide con facetas pulidas */
function baton(w, l, h) {
  const a = w / 2, b = l / 2, c = a * 0.42, d = b - a * 0.6;
  const p = [[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0], [-c, -d, h], [c, -d, h], [c, d, h], [-c, d, h]];
  return faces(p, [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
}
function faces(p, quads) {
  const pos = [], uv = [];
  quads.forEach((q) => { const t = q.length === 4 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : q; t.forEach((i) => { pos.push(...p[i]); uv.push(p[i][0], p[i][1]); }); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
/* Aguja dauphine con arista central */
const dauphine = (w, len, tail, h) => faces(
  [[0, -tail, 0], [w, 0, 0], [0, len, 0], [-w, 0, 0], [0, -tail * 0.7, h * 0.6], [0, len * 0.97, h * 0.4], [0, 0, h]],
  [[0, 1, 6], [1, 2, 6], [2, 3, 6], [3, 0, 6]]);

function gearShape(r, teeth, spokes = 5) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, k = i % 4, rr = k === 1 || k === 2 ? r : r * 0.9;
    i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * TAU + 0.16, a1 = ((i + 1) / spokes) * TAU - 0.16, h = new THREE.Path();
    h.absarc(0, 0, r * 0.74, a0, a1, false); h.absarc(0, 0, r * 0.26, a1 - 0.18, a0 + 0.18, true); h.closePath();
    s.holes.push(h);
  }
  return s;
}

/* ---------- piezas compartidas entre relojes ---------- */
let G;
function geometries() {
  if (G) return G;
  /* Carrura con asas */
  const R = 2.0, s = new THREE.Shape(), ox = 1.47, oy = Math.sqrt(R * R - ox * ox), ix = 1.03, iy = Math.sqrt(R * R - ix * ix);
  const aO = Math.atan2(oy, ox), aI = Math.atan2(iy, ix);
  s.absarc(0, 0, R, -aO, aO, false);
  s.bezierCurveTo(1.44, 1.75, 1.42, 2.1, 1.37, 2.36); s.quadraticCurveTo(1.35, 2.47, 1.22, 2.47); s.quadraticCurveTo(1.07, 2.47, 1.06, 2.36); s.lineTo(ix, iy);
  s.absarc(0, 0, R, aI, Math.PI - aI, false);
  s.lineTo(-1.06, 2.36); s.quadraticCurveTo(-1.07, 2.47, -1.22, 2.47); s.quadraticCurveTo(-1.35, 2.47, -1.37, 2.36); s.bezierCurveTo(-1.42, 2.1, -1.44, 1.75, -ox, oy);
  s.absarc(0, 0, R, Math.PI - aO, Math.PI + aO, false);
  s.bezierCurveTo(-1.44, -1.75, -1.42, -2.1, -1.37, -2.36); s.quadraticCurveTo(-1.35, -2.47, -1.22, -2.47); s.quadraticCurveTo(-1.07, -2.47, -1.06, -2.36); s.lineTo(-ix, -iy);
  s.absarc(0, 0, R, Math.PI + aI, TAU - aI, false);
  s.lineTo(1.06, -2.36); s.quadraticCurveTo(1.07, -2.47, 1.22, -2.47); s.quadraticCurveTo(1.35, -2.47, 1.37, -2.36); s.bezierCurveTo(1.42, -2.1, 1.44, -1.75, ox, -oy);
  const hole = new THREE.Path(); hole.absarc(0, 0, 1.74, 0, TAU, true); s.holes.push(hole);
  const body = extrude(s, 0.46, 0.07, 1, 64); body.translate(0, 0, -0.32);
  /* Eslabón final: rellena el hueco entre las asas */
  const el = new THREE.Shape(), er = 2.03, ew = 0.985, eb = Math.asin(ew / er);
  el.absarc(0, 0, er, Math.PI / 2 + eb, Math.PI / 2 - eb, true); el.lineTo(ew, 2.3); el.lineTo(-ew, 2.3); el.closePath();
  const endlink = extrude(el, 0.24, 0.035, 2, 40); endlink.translate(0, 0, -0.3);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = Math.abs(p.getY(i)); if (y > 1.5) p.setZ(i, p.getZ(i) - 0.3 * (y - 1.5) ** 1.7); }

  const crownS = new THREE.Shape();
  for (let i = 0; i <= 160; i++) { const a = (i / 160) * TAU, r = 0.29 + (i % 4 < 2 ? 0.018 : 0); i ? crownS.lineTo(Math.cos(a) * r, Math.sin(a) * r) : crownS.moveTo(r, 0); }
  const crown = merge([extrude(crownS, 0.28, 0.03, 2), cyl(0.2, 0.2, 0, 0, -0.08), lathe([[0.24, 0.27], [0.18, 0.305], [0, 0.31]], 64)]);
  crown.rotateY(Math.PI / 2).translate(2.07, 0, -0.06);

  const bezel = lathe([[1.7, 0.16], [2.0, 0.17], [2.02, 0.21], [1.99, 0.27], [1.93, 0.31], [1.86, 0.33], [1.79, 0.41], [1.72, 0.43], [1.69, 0.41], [1.69, 0.16]]);
  const rehaut = lathe([[1.69, 0.36], [1.6, 0.11]]);
  const crystal = lathe([[1.68, 0.3], [1.68, 0.42], [1.6, 0.462], [1.2, 0.492], [0.6, 0.508], [0, 0.512]]);

  const idx = [];
  for (let h = 0; h < 12; h++) {
    if (h === 6) continue;
    const a = -(h / 12) * TAU, big = h % 3 === 0, l = big ? 0.42 : 0.36;
    (h === 0 ? [-0.075, 0.075] : [0]).forEach((dx) => idx.push(baton(big ? 0.12 : 0.095, l, 0.07).translate(dx, 1.27, 0.1).rotateZ(a)));
  }
  const subRing = new THREE.TorusGeometry(0.45, 0.014, 12, 96).translate(0, -0.82, 0.104);

  /* Calibre: el lado decorado mira al fondo (-Z) */
  const flip = (g) => g.rotateY(Math.PI);
  const big = new THREE.Shape(); big.absarc(0, 0, 1.5, 0.5, 3.7, false); big.bezierCurveTo(-0.95, -0.5, -0.5, -0.32, -0.1, -0.3); big.bezierCurveTo(0.45, -0.28, 0.6, 0.35, 1.316, 0.72);
  [[-0.62, 0.62, 0.36], [0.42, 0.86, 0.2]].forEach(([x, y, r]) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); big.holes.push(h); });
  const cock = new THREE.Shape(); cock.moveTo(0.98, -1.12); cock.bezierCurveTo(0.7, -1.0, 0.42, -0.86, 0.28, -0.62); cock.absarc(0.36, -0.74, 0.16, 2.2, 5.2, false); cock.bezierCurveTo(0.7, -1.1, 0.8, -1.25, 0.86, -1.24); cock.closePath();
  const small = new THREE.Shape(); small.absarc(0, 0, 1.5, 3.85, 4.75, false); small.bezierCurveTo(0.05, -1.05, -0.1, -0.7, -0.35, -0.5); small.bezierCurveTo(-0.7, -0.45, -0.95, -0.7, -1.139, -0.976);
  const zB = 0.2;
  const bridges = [extrude(big, 0.1, 0.025, 1), extrude(small, 0.1, 0.025, 1), extrude(cock, 0.08, 0.02, 1)].map((g) => flip(g.translate(0, 0, zB)));
  const rubies = [], screws = [], sinks = [], slots = [];
  [[-0.1, 0.1], [0.75, 0.62], [-1.15, 0.05], [-0.02, 1.15], [-0.45, -0.85], [0.36, -0.74]].forEach(([x, y]) => {
    rubies.push(lathe([[0.08, 0.3], [0.075, 0.34], [0.045, 0.35], [0.02, 0.335]], 32).translate(x, y, 0)); sinks.push(new THREE.TorusGeometry(0.095, 0.018, 10, 40).translate(x, y, 0.33));
  });
  [[-1.2, 0.62], [0.2, 1.3], [1.1, 0.78], [-0.85, -0.95], [-0.08, -1.3], [0.84, -1.12]].forEach(([x, y], i) => screws.push(cyl(0.075, 0.05, x, y, 0.345), 0, slots.push(new THREE.BoxGeometry(0.145, 0.026, 0.012).rotateZ(i * 1.1).translate(x, y, 0.369)) && 0));
  const rotorS = new THREE.Shape(); rotorS.absarc(0, 0, 1.58, Math.PI + 0.06, TAU - 0.06, false); rotorS.lineTo(0.28, -0.04); rotorS.absarc(0, 0, 0.28, -0.1, Math.PI + 0.1, false); rotorS.closePath();
  [[Math.PI + 0.3, 4.5], [4.92, TAU - 0.3]].forEach(([a, b]) => { const h = new THREE.Path(); h.absarc(0, 0, 1.18, a, b, false); h.absarc(0, 0, 0.5, b - 0.12, a + 0.12, true); h.closePath(); rotorS.holes.push(h); });

  const gear = (r, n, sp) => extrude(gearShape(r, n, sp), 0.035, 0.008, 1, 24);
  const spring = []; for (let i = 0; i < 260; i++) { const a = i * 0.13, r = 0.05 + i * 0.00095; spring.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }

  const center = new RoundedBoxGeometry(0.62, 0.385, 0.2, 5, 0.06), outer = new RoundedBoxGeometry(0.66, 0.385, 0.19, 4, 0.045);
  G = {
    endlink, body, crown, bezel, rehaut, crystal, indices: merge([...idx, subRing]),
    hour: dauphine(0.12, 0.92, 0.26, 0.06), minute: dauphine(0.095, 1.42, 0.3, 0.05),
    second: merge([faces([[-0.012, -0.12, 0], [0.012, -0.12, 0], [0.005, 0.38, 0], [-0.005, 0.38, 0]], [[0, 1, 2, 3]]), cyl(0.035, 0.03, 0, 0, 0)]),
    hub: merge([cyl(0.09, 0.1, 0, 0, 0.19), lathe([[0.065, 0.235], [0.05, 0.256], [0, 0.262]], 48)]),
    back: lathe([[0, -0.47], [1.6, -0.47], [1.62, -0.36], [1.74, -0.36], [1.78, -0.4], [1.74, -0.5], [1.6, -0.55], [1.5, -0.55], [1.47, -0.535], [1.44, -0.55]].reverse()), backDisc: disc(1.44, 0.55).rotateY(Math.PI),
    engraving: disc(1.42, 0.5505).rotateY(Math.PI),
    plate: lathe([[1.6, -0.18], [1.64, -0.16], [1.64, 0.02], [1.6, 0.04], [0, 0.04]]), plateBack: disc(1.6, 0.18).rotateY(Math.PI),
    bridges, rubies: flip(merge(rubies)), screws: flip(merge(screws.filter(Boolean))), slots: flip(merge(slots)), sinks: flip(merge(sinks)),
    rotor: flip(extrude(rotorS, 0.07, 0.02, 1, 96).translate(0, 0, 0.42)), rotorHub: flip(merge([lathe([[0.22, 0.36], [0.2, 0.5], [0.14, 0.525], [0, 0.53]], 64)])),
    gearA: gear(0.52, 60, 5), gearB: gear(0.34, 44, 4), gearC: gear(0.28, 36, 5),
    balance: merge([new THREE.TorusGeometry(0.42, 0.032, 14, 96), new THREE.BoxGeometry(0.82, 0.04, 0.03), cyl(0.05, 0.12, 0, 0, 0)]),
    spring: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spring), 700, 0.0055, 5), center, outer,
  };
  return G;
}

/* Brazalete: perfil de curvatura integrado; curl = 1 cerrado, 0 extendido */
const PITCH = 0.4;
const ROWS = (() => {
  const rows = []; let y = 2.18, i = 0;
  const profile = (u) => { const k = [[0, 0.55], [0.12, 1.25], [0.42, 1.62], [0.72, 2.75], [0.85, 3.14], [2, 3.14]]; for (let j = 1; j < k.length; j++) if (u <= k[j][0]) { const f = (u - k[j - 1][0]) / (k[j][0] - k[j - 1][0]); return k[j - 1][1] + (k[j][1] - k[j - 1][1]) * f; } return 3.14; };
  while (i < 40) { const a = profile((i * PITCH) / 6.6); rows.push(a); y += Math.cos(a) * PITCH; if (y < 0.1 && a > 3) break; i++; }
  return rows;
})();

export function makeWatch(M, dialColor = '#12305f') {
  const g = geometries(), root = new THREE.Group();
  const layer = (name) => { const l = new THREE.Group(); l.name = name; root.add(l); return l; };
  const add = (parent, geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m; };

  const L = Object.fromEntries(['bracelet', 'back', 'movement', 'body', 'dial', 'hands', 'bezel', 'crystal'].map((n) => [n, layer(n)]));
  add(L.body, g.body, [M.brushed, M.polished]); add(L.body, g.crown, M.polished);
  add(L.bezel, g.bezel, M.polished); add(L.bezel, g.rehaut, M.brushed);
  add(L.crystal, g.crystal, M.glass, false);

  add(L.dial, disc(1.68, 0.1), M.dial(dialColor)); add(L.dial, lathe([[0, 0.05], [1.68, 0.05], [1.68, 0.1]], 96), M.brushed);
  add(L.dial, disc(1.6, 0.102), M.print, false);
  const sub = add(L.dial, disc(0.45, 0.1025, 96), M.sub(dialColor)); sub.position.y = -0.82; sub.castShadow = false;
  const subP = add(L.dial, disc(0.44, 0.104, 64), M.subPrint, false); subP.position.y = -0.82;
  add(L.dial, g.indices, M.polished);

  const hour = add(L.hands, g.hour, M.polished), minute = add(L.hands, g.minute, M.polished), second = add(L.hands, g.second, M.blued);
  hour.position.z = 0.185; minute.position.z = 0.215; second.position.set(0, -0.82, 0.13); add(L.hands, g.hub, M.polished);
  hour.rotation.z = -(10 + 9 / 60) / 12 * TAU; minute.rotation.z = -(9 / 60) * TAU;

  add(L.back, g.back, M.polished); add(L.back, g.backDisc, M.turned); add(L.back, g.engraving, M.engraving, false);

  const mv = L.movement, spin = [];
  add(mv, g.plate, M.plate); add(mv, g.plateBack, M.plate);
  g.bridges.forEach((b) => add(mv, b, [M.bridge, M.polished]));
  add(mv, g.rubies, M.ruby); add(mv, g.sinks, M.gold); add(mv, g.screws, M.blued); add(mv, g.slots, M.dark);
  /* x invertida: las posiciones se definieron vistas desde el fondo */
  [[g.gearA, 0.62, 0.62, -0.21, 0.25], [g.gearB, -0.42, 0.86, -0.22, -0.4], [g.gearC, -0.95, 0.05, -0.24, 0.55], [g.gearC, 0.5, -0.42, -0.23, -0.7]].forEach(([geo, x, y, z, w]) => {
    const m = add(mv, geo, M.gold); m.position.set(x, y, z); spin.push([m, w]);
  });
  const balance = add(mv, g.balance, M.gold); balance.position.set(-0.36, -0.74, -0.24); const hair = add(mv, g.spring, M.blued); hair.position.set(-0.36, -0.74, -0.19);
  const rotor = new THREE.Group(); mv.add(rotor); add(rotor, g.rotor, [M.rotor, M.polished]); add(rotor, g.rotorHub, M.polished);

  const n = ROWS.length;
  const cIn = new THREE.InstancedMesh(g.center, M.polished, n * 2), oIn = new THREE.InstancedMesh(g.outer, M.link, n * 4);
  [cIn, oIn].forEach((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; L.bracelet.add(m); });
  const ends = [0, Math.PI].map((r) => { const g2 = new THREE.Group(); g2.rotation.z = r; L.bracelet.add(g2); return add(g2, g.endlink, [M.brushed, M.polished]); });
  const d = new THREE.Object3D(); let lastCurl = -1, lastGap = -1;
  function bracelet(curl, gap = 0) {
    if (Math.abs(curl - lastCurl) + Math.abs(gap - lastGap) < 1e-5) return;
    lastCurl = curl; lastGap = gap; let c = 0, o = 0;
    ends.forEach((m) => { m.position.y = gap; });
    for (const side of [1, -1]) {
      let y = 2.3 + gap, z = -0.27;
      ROWS.forEach((a0, i) => {
        const a = a0 * curl, w = 1 - Math.min(1, i / 11) * 0.2;
        const cy = y + Math.cos(a) * PITCH * 0.5, cz = z - Math.sin(a) * PITCH * 0.5;
        d.scale.set(w, 1, 1); d.rotation.set(-a * side, 0, 0);
        d.position.set(0, (cy + Math.cos(a) * PITCH * 0.5) * side, cz - Math.sin(a) * PITCH * 0.5); d.updateMatrix(); cIn.setMatrixAt(c++, d.matrix);
        const shift = 0, sy = cy + Math.cos(a) * shift, sz = cz - Math.sin(a) * shift;
        [-1, 1].forEach((k) => { d.position.set(k * 0.655 * w, sy * side, sz); d.updateMatrix(); oIn.setMatrixAt(o++, d.matrix); });
        y += Math.cos(a) * PITCH; z -= Math.sin(a) * PITCH;
      });
    }
    cIn.instanceMatrix.needsUpdate = oIn.instanceMatrix.needsUpdate = true;
  }
  bracelet(1);

  return {
    root, L,
    /* e: 0 montado, 1 despiece completo */
    explode(e) {
      L.crystal.position.z = 4.1 * e; L.bezel.position.z = 3.05 * e; L.hands.position.z = 2.15 * e; L.dial.position.z = 1.25 * e;
      L.movement.position.z = -1.7 * e; L.back.position.z = -3.6 * e;
      const open = THREE.MathUtils.smoothstep(e, 0, 0.55); bracelet(1 - open * 0.97, THREE.MathUtils.smoothstep(e, 0.3, 1) * 0.8);
    },
    tick(time) {
      second.rotation.z = -(Math.floor(time * 6) / 6 / 60) * TAU;
      spin.forEach(([m, w]) => { m.rotation.z = time * w; });
      balance.rotation.z = Math.sin(time * 14) * 1.3; hair.rotation.z = balance.rotation.z * 0.4;
      rotor.rotation.z = 0.5 + Math.sin(time * 0.35) * 0.5;
    },
  };
}
