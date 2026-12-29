/* Escenario: estudio, luces, cámara y coreografía en función de T (0..11) */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { N8AOPass } from 'n8ao';
import { FocusPass } from './focus.js';
import { makeMaterials, makeWatch } from './watch.js';
import { makeCase, makeParcel, CASE } from './boxes.js';

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const S = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

/* Alturas de cada plató */
const BY = 24, WY = 48, HY = 25;

/* Interpolación cúbica entre claves [t, ...valores], sin parar en cada una */
function track(keys) {
  const n = keys[0].length - 1;
  const tan = keys.map((k, i) => {
    const a = keys[Math.max(0, i - 1)], b = keys[Math.min(keys.length - 1, i + 1)];
    return Array.from({ length: n }, (_, j) => {
      if (i === 0 || i === keys.length - 1) return 0;
      const l = (k[j + 1] - a[j + 1]) / (k[0] - a[0]), r = (b[j + 1] - k[j + 1]) / (b[0] - k[0]);
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
    });
  });
  const out = new Array(n);
  return (t) => {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
    for (let j = 0; j < n; j++) out[j] = (2 * u3 - 3 * u2 + 1) * a[j + 1] + (u3 - 2 * u2 + u) * h * tan[i][j] + (-2 * u3 + 3 * u2) * b[j + 1] + (u3 - u2) * h * tan[i + 1][j];
    return out;
  };
}

const camera$ = track([
  [0.00, 2.2, HY + 1.2, 11.2, 0, HY + 0.1, 0],
  [0.66, -2.4, HY + 2.4, 12.4, 0, HY + 0.9, 0],
  [1.02, 25, 19, 46, 0, 3.4, 0],
  [1.90, 16, 23, 47, 0, 3.6, 0],
  [2.45, 10, 32, 38, 0, 5.2, 0],
  [2.80, 8, 30, 33, 0, 14, 0],
  [3.12, 9, BY + 14, 35, 0, BY + 2.6, 0],
  [3.42, 1.5, BY + 22, 33, 0, BY + 3.6, -0.6],
  [3.64, 9.5, BY + 15, 15.5, -2.2, BY + 3.4, 0.6],
  [3.95, 5, BY + 13.5, 12, 0.2, BY + 4.2, 0],
  [4.32, 3, WY + 1, 21, 0, WY - 0.2, 0],
  [4.80, 18, WY + 4.5, 16.5, 0, WY, 0.4],
  [5.08, 8.0, WY + 2.6, 11.5, 0.3, WY + 0.3, 3.3],
  [5.25, 4.2, WY + 2.2, 10.4, 0.1, WY + 0.1, 1.8],
  [5.42, 1.2, WY - 1.6, 9.6, -0.2, WY - 0.1, 1.25],
  [5.58, 9.0, WY + 1.3, 3.2, 1.2, WY, 0],
  [5.76, 0.4, WY + 1.5, -11.6, 0.35, WY, -1.8],
  [5.94, 10.5, WY + 6.0, 9.0, 0, WY + 3.9, -0.3],
  [6.25, 15, WY + 4, 17, 0, WY, 0],
  [6.60, 5.0, WY + 1.6, 13.0, 0, WY, 0],
  [7.00, -2.6, WY + 1.0, 11.4, 0, WY, 0],
  [8.00, 2.0, WY + 2.0, 17, 0, WY - 0.6, 0],
  [8.40, 3.0, BY + 19, 30, 0, BY + 5, 0],
  [8.92, 11, BY + 13, 36, 0, BY + 2.8, 0],
  [9.20, 8, 32, 33, 0, 14, 0],
  [9.52, 11, 26, 37, 0, 5.0, 0],
  [9.95, 19, 18, 45, 0, 3.5, 0],
  [10.35, 13, 13, 47, 0, 7.0, -12],
  [11.0, 9, 12, 46, 0, 8.4, -30],
  [11.6, -0.6, 13.5, -2, -0.6, 13, -48],
  [11.98, -0.8, 14, -39, -0.8, 14, -62],
  [13.6, -0.8, 14, -39, -0.8, 14, -62],
  [13.95, -4.6, HY + 1.8, 11.4, 0, HY + 0.1, 0],
  [15.0, 3.4, HY - 0.6, 10.8, 0, HY, 0],
]);

/* Centro y borde del fondo, en sRGB */
const hex = (s) => new THREE.Color(s).convertLinearToSRGB().toArray();
const bg$ = track([
  [0, '#1c2f52', '#04060a'], [0.68, '#1c2f52', '#04060a'], [1.0, '#f3f1ec', '#d3cec5'], [3.98, '#f3f1ec', '#d3cec5'],
  [4.36, '#1b2a45', '#04060a'], [8.35, '#1b2a45', '#04060a'], [8.85, '#f3f1ec', '#d3cec5'], [9.95, '#f3f1ec', '#d3cec5'],
  [10.3, '#1a1512', '#050404'], [11.4, '#1a1512', '#050404'], [11.75, '#fdf8ee', '#efe5d3'], [12.05, '#f8f6f1', '#ddd8ce'], [13.6, '#f8f6f1', '#ddd8ce'], [13.95, '#1c2f52', '#04060a'], [15, '#1c2f52', '#04060a'],
].map(([t, a, b]) => [t, ...hex(a), ...hex(b)]));

/* Giro de las luces de estudio: hace correr los brillos por el metal */
const env$ = track([[0, -0.6, 1.15], [0.9, 0.5, 1], [3, 0.9, 1], [4.2, 0.2, 1.2], [5, 1.3, 1.25], [5.5, 1.8, 1.25], [5.76, 2.55, 1.4], [6, 3.4, 1.25], [7, 4.2, 1.25], [8, 4.6, 1.15], [9.9, 6.4, 1], [10.3, 6.6, 0.4], [11, 6.8, 0.34], [13.6, 6.8, 0.5], [13.95, 5.2, 1.15], [15, 6.6, 1.15]]);

/* Apertura del objetivo por momento: alta en los planos cortos, casi cerrada en los generales */
const lens$ = track([[0, 1.5], [0.6, 1.5], [1, 0.25], [2.9, 0.25], [3.4, 0.6], [3.64, 2.6], [3.95, 2.2], [4.4, 0.9], [4.8, 0.3], [5.06, 1.4], [5.25, 1.7], [5.95, 1.5], [6.3, 0.4], [7, 1.5], [8, 1], [8.5, 0.5], [9, 0.25], [10.2, 0.3], [11, 0.8], [11.3, 0.3], [13.6, 0.3], [13.95, 1.5], [15, 1.5]]);

export const PARTS = [
  ['Bisel y cristal', [1.75, 0.6, 3.4]], ['Agujas', [0.62, 0.45, 2.4]], ['Esfera', [-0.95, 0.7, 1.36]],
  ['Caja y corona', [2.45, 0.1, 0]], ['Movimiento', [-0.36, -0.74, -2.0]], ['Brazalete', [0.9, 4.6, -0.4]],
];
export const partAt = (t) => (t >= 5 && t < 6 ? Math.min(5, Math.floor((t - 5) * 6)) : -1);

function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0.075, 0.078, 0.086);
  /* Difusor: centro intenso y caída suave hacia los bordes */
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d'), im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const u = Math.abs(x / 63.5 - 1), v = Math.abs(y / 63.5 - 1), f = (1 - u ** 5) * (1 - v ** 3) * (0.55 + 0.45 * (1 - v)), i = (y * 128 + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = f * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const fall = new THREE.CanvasTexture(c);
  const soft = (w, h, x, y, z, k, tint = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(k), alphaMap: fall, transparent: true, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  soft(10, 10, 0, 11, 2, 3.4); soft(4.5, 16, -10, 2, 5, 3.4, '#f0f5ff'); soft(1.3, 16, -7, 2, 10, 3.2); soft(2, 16, 10, 3, 4, 4.2); soft(10, 6, 3, 6, 11, 1.7); soft(14, 5, 0, -7, 9, 0.5); soft(12, 9, 3, 5, -12, 1.5);
  soft(2, 10, 7, 1, -9, 2.6, '#dfe9ff'); soft(6, 6, -7, 4, -9, 1.5, '#fff0dc'); soft(16, 16, 0, -9, 0, 0.35);
  const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, 0.012, 0.1, 100, { size: 512 }); p.dispose();
  return rt.texture;
}

export function createScene(canvas, { small }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 200);
  scene.environment = studio(renderer);

  /* Fondo de estudio con tramado para evitar bandas */
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Vector2(0.66, 0.54) }, r: { value: 1 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 u;uniform vec3 a,b;uniform vec2 c;uniform float r;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=(u-c)*vec2(min(r,1.6),1.);float k=smoothstep(0.,1.,length(d)*1.12);
      vec3 s=mix(a,b,k)+(h(gl_FragCoord.xy)-.5)/170.;gl_FragColor=vec4(pow(max(s,0.),vec3(2.2)),1.);}`,
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.frustumCulled = false; bg.renderOrder = -1000; scene.add(bg);

  const key = new THREE.SpotLight('#fff8ee', 2600, 0, 0.32, 0.9, 2);
  key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); key.shadow.radius = 16; key.shadow.blurSamples = 25; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  key.shadow.camera.near = 8; key.shadow.camera.far = 80; scene.add(key, key.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.4, color: '#1a120a' }));
  floor.receiveShadow = true; scene.add(floor);

  const M = makeMaterials();
  const watch = makeWatch(M, '#12336b'), left = makeWatch(M, '#0f3d31'), right = makeWatch(M, '#c9c4ba');
  const box = makeCase(), parcel = makeParcel();
  scene.add(watch.root, box.root, parcel.root);
  [[left, 0], [right, 2]].forEach(([w, i]) => { w.root.rotation.x = -Math.PI / 2; w.root.position.set(CASE.slots[i], CASE.seat, 0); box.root.add(w.root); });

  /* Puerta iluminada del final */
  const door = new THREE.Group(); door.position.z = -36; scene.add(door);
  const gc = Object.assign(document.createElement('canvas'), { width: 64, height: 256 }), gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 215, 8, 32, 190, 210);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#f0d3a6'); gr.addColorStop(1, '#8a6238'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 256);
  const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.MeshBasicMaterial({ map: gt, transparent: true });
  /* Hoja de la puerta, entreabierta hacia dentro */
  const leaf = new THREE.Group(); leaf.position.set(6.4, 0, 0.2); leaf.rotation.y = -1.12; door.add(leaf);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#0b1628', roughness: 0.75 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(12.6, 26.8, 0.5), leafMat); slab.position.set(-6.3, 13.4, 0); leaf.add(slab); slab.receiveShadow = true;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), M.gold); knob.position.set(-11.6, 12, 0.7); leaf.add(knob);
  const opening = new THREE.Mesh(new THREE.PlaneGeometry(13, 27), glow); opening.position.set(0, 13.5, -12); opening.scale.set(3, 1.6, 1); door.add(opening);
  const wallShape = new THREE.Shape([[-120, 0], [120, 0], [120, 90], [-120, 90]].map((p) => new THREE.Vector2(...p)));
  wallShape.holes.push(new THREE.Path([[-6.5, 0], [6.5, 0], [6.5, 27], [-6.5, 27]].map((p) => new THREE.Vector2(...p))));
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape, { depth: 2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#2a241f', roughness: 0.9 })); wall.position.z = 0.1; door.add(wall);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 0.62 })); ground.position.set(0, -0.02, 60); ground.receiveShadow = true; door.add(ground);
  const doorLight = new THREE.SpotLight('#ffd9a3', 0, 0, 0.62, 0.8, 2); doorLight.position.set(-5, 19, -20); doorLight.target.position.set(0, 0, 26); doorLight.castShadow = true; doorLight.shadow.mapSize.set(2048, 2048); doorLight.shadow.radius = 12; doorLight.shadow.blurSamples = 25; doorLight.shadow.camera.near = 6; doorLight.shadow.camera.far = 90; doorLight.shadow.bias = -0.0005; doorLight.shadow.normalBias = 0.22;
  const fill = new THREE.DirectionalLight('#9db4e0', 0); fill.position.set(-14, 16, 60); door.add(doorLight, doorLight.target, fill);

  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  const ao = new N8AOPass(scene, camera, 1, 1);
  Object.assign(ao.configuration, { aoRadius: 1.6, distanceFalloff: 0.6, intensity: 2.4, halfRes: small || devicePixelRatio > 1.25, gammaCorrection: false, aoSamples: small ? 8 : 16, denoiseSamples: 6, denoiseRadius: 8 });
  ao.configuration.color = new THREE.Color('#0a0705');
  ao.beautyRenderTarget.samples = small ? 2 : 4;
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.035, 0.35, 2.2);
  const dof = new FocusPass(camera, () => ao.beautyRenderTarget.depthTexture, small ? 20 : 34);
  composer.addPass(ao); composer.addPass(dof); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new SMAAPass());

  let W = 1, H = 1, narrow = false, quality = 1;
  function resize(w, h) {
    W = w; H = h; narrow = w / h < 1.05;
    const pr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6) * quality;
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h);
    camera.aspect = w / h; bgMat.uniforms.r.value = w / h; bgMat.uniforms.c.value.set(narrow ? 0.5 : 0.66, narrow ? 0.68 : 0.54);
  }

  const qBox = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), qHero = new THREE.Quaternion(), qC = new THREE.Quaternion();
  const e = new THREE.Euler(), pBox = new THREE.Vector3(), pC = new THREE.Vector3(), tmp = new THREE.Vector3(), tgt = new THREE.Vector3(), foc = new THREE.Vector3(), foc2 = new THREE.Vector3();

  /* La deriva de cámara y luces se detiene en el paquete y la puerta: allí los bordes finos parpadeaban */
  let calm = 1;
  function pose(t, time) {
    calm = t > 13.5 ? 0 : (1 - S(t, 9.1, 9.4)) * (t < 1.4 ? 1 - S(t, 0.75, 1) : S(t, 2.9, 3.3));
    /* Paquete */
    const p = parcel.root, go = S(t, 10.12, 10.9);
    p.visible = t < 3.2 || (t > 8.95 && t < 12);
    p.position.set(0, -12 * (t < 8 ? S(t, 2.72, 3.12) : 1 - S(t, 8.95, 9.25)), -24 * go);
    p.rotation.y = t < 8 ? lerp(-0.62, -0.1, S(t, 0.7, 2.4)) : lerp(-0.1, -0.5, S(t, 9.4, 10)) + 0.18 * go;
    parcel.inbound(t < 8);
    parcel.tape(t < 8 ? S(t, 2.0, 2.28) : 1 - S(t, 9.74, 9.95));
    parcel.open(t < 8 ? smoothstep(t, 2.24, 2.62) : 1 - smoothstep(t, 9.45, 9.76));

    /* Estuche */
    const up = t < 8 ? S(t, 2.55, 3.1) : 1 - S(t, 8.98, 9.46);
    box.root.position.y = lerp(0.56, BY, up);
    box.root.rotation.y = p.rotation.y * (1 - up);
    box.root.visible = t > 2.1 && t < 9.8 && !(t > 4.5 && t < 8);
    box.lid(t < 8 ? S(t, 3.1, 3.46) : 1 - S(t, 8.5, 8.86));

    /* Reloj protagonista */
    pBox.set(CASE.slots[1], CASE.seat + box.root.position.y, 0);
    if (t > 13.5) {
      e.set(-0.08, 0.3 - (t - 14) * 0.6, -0.07); watch.root.quaternion.setFromEuler(e); watch.root.position.set(0, HY, 0);
    } else if (t < 1.1) {
      e.set(-0.16, -0.42 + t * 0.5, 0.1); qHero.setFromEuler(e); watch.root.quaternion.copy(qHero); watch.root.position.set(0, HY + t * 1.6, 0);
    } else {
      const out = t < 8 ? S(t, 3.98, 4.34) : 1 - S(t, 8.05, 8.42);
      const still = S(t, 4.4, 4.7) * (1 - S(t, 6.25, 6.65));
      e.set(-0.1 * (1 - still), (-0.3 + Math.sin(time * 0.25) * 0.03) * (1 - still), 0.05 * (1 - still)); qC.setFromEuler(e);
      watch.root.quaternion.slerpQuaternions(qBox, qC, S(out, 0.15, 1));
      watch.root.position.lerpVectors(pBox, pC.set(0, WY, 0), out);
    }
    watch.root.visible = t < 1.02 || (t > 3 && t < 8.95 && !(t > 7.12 && t < 7.98)) || t > 13.5;
    /* Durante el escaparate el reloj sale por arriba y vuelve a bajar hacia su estuche */
    if (t > 7 && t < 8.1) watch.root.position.y += 9 * (t < 7.5 ? S(t, 7.045, 7.11) : 1 - S(t, 7.985, 8.05));
    const ex = S(t, 4.36, 4.82) * (1 - S(t, 6.1, 6.52));
    watch.explode(ex);
    watch.L.back.position.y = -13 * S(t, 5.46, 5.66) * (1 - S(t, 5.9, 6.1));
    /* En la inspección, lo ya revisado se aparta de cámara */
    const away = S(t, 5.13, 5.26) * (1 - S(t, 5.99, 6.16)), away2 = S(t, 5.33, 5.44) * (1 - S(t, 5.99, 6.14));
    watch.L.crystal.position.y = 11 * away; watch.L.bezel.position.y = 9 * away; watch.L.hands.position.y = 9 * away2;
    watch.tick(time);
    left.root.visible = right.root.visible = t > 3 && t < 8.95;

    /* Suelo y luz siguen al plató activo */
    const stage = t > 13.5 ? HY : t < 1.4 ? (t < 0.8 ? HY : 0) : t < 3.08 ? 0 : t < 4.2 ? BY : t < 8.2 ? WY : t < 9.1 ? BY : 0;
    floor.position.y = (stage === BY ? BY : 0) - 0.03;
    floor.material.opacity = 0.34 * (t < 3.08 ? S(t, 0.8, 0.98) * (1 - S(t, 2.66, 3.0)) : t < 8.2 ? S(t, 3.1, 3.3) * (1 - S(t, 3.95, 4.15)) : t < 9.1 ? S(t, 8.42, 8.7) * (1 - S(t, 8.94, 9.06)) : S(t, 9.12, 9.4) * (1 - S(t, 9.98, 10.12)));
    const behind = S(t, 5.46, 5.68) * (1 - S(t, 5.86, 6.02));
    floor.visible = floor.material.opacity > 0.002;
    const tight = stage === WY || stage === HY;
    key.shadow.normalBias = tight ? 0.03 : 0.15;
    key.position.set(tight ? -9 : -17, stage + (tight ? 15 : 32), tight ? lerp(13, -15, behind) : 17); key.target.position.set(0, stage + (tight ? 0 : 2), 0); key.angle = tight ? 0.36 : 0.42;
    const cut = Math.min(Math.abs(t - 0.8), Math.abs(t - 3.08), Math.abs(t - 4.2), Math.abs(t - 8.2), Math.abs(t - 9.1));
    key.intensity = (tight ? 170 + 900 * behind : 2100) * smoothstep(cut, 0, 0.1) * (t > 13.5 ? 1 : 1 - S(t, 10, 10.3));

    const d = S(t, 9.98, 10.3); door.visible = d > 0.001 && t < 12.03; const inside = 1 - S(t, 11.66, 11.95); glow.opacity = inside; leaf.rotation.y = -1.12 - 1.05 * S(t, 11.1, 11.74);
    const occ = 2.4 * (t > 13.5 ? 1 : 1 - S(t, 11.3, 11.5)); if (ao.configuration.intensity !== occ) ao.configuration.intensity = occ;
    doorLight.intensity = 15000 * d; fill.intensity = 0.55 * d; glow.color.set('#ffffff').multiplyScalar(1.7 * d); wall.material.color.set('#2a241f').multiplyScalar(d); ground.material.color.set('#4a4038').multiplyScalar(d);
    ground.material.transparent = true; ground.material.opacity = d; wall.material.transparent = d < 1; wall.material.opacity = d;

    const b = bg$(t); bgMat.uniforms.a.value.setRGB(b[0], b[1], b[2]); bgMat.uniforms.b.value.setRGB(b[3], b[4], b[5]);
    const en = env$(t); scene.environmentRotation.y = en[0] + Math.sin(time * 0.3) * 0.08 * calm; scene.environmentIntensity = en[1];
  }

  function shoot(t, time) {
    const c = camera$(t); tgt.set(c[3], c[4], c[5]); camera.position.set(c[0], c[1], c[2]);
    const hero = narrow ? (t > 13.5 ? 1 : 1 - S(t, 0.7, 1)) : 0, pasillo = t > 13.5 ? 0 : S(t, 11, 11.4);
    const far = narrow ? lerp(1, 1.62 + 0.55 * hero, 1 - (t > 5 && t < 6 ? 0.55 * S(t, 5, 5.1) * (1 - S(t, 5.9, 6)) : 0)) : Math.max(1, 1.5 / camera.aspect);
    camera.position.sub(tgt).multiplyScalar(lerp(far, 1, pasillo));
    camera.position.x += Math.sin(time * 0.22) * 0.12 * calm; camera.position.y += Math.cos(time * 0.18) * 0.08 * calm; camera.position.add(tgt);
    camera.lookAt(tgt);
    const k = t > 13.5 ? 1 : 1 - 0.55 * S(t, 10.3, 10.9) - 0.45 * S(t, 11, 11.4);
    camera.setViewOffset(W, H, narrow ? 0 : -W * 0.185 * k, narrow ? H * (0.19 + 0.075 * hero) * (1 - pasillo) : 0, W, H);
    camera.updateMatrixWorld();
    /* Enfoque: la pieza que se inspecciona, el reloj protagonista o el centro del encuadre */
    const f = dof.material.uniforms, w = S(t, 4.98, 5.1) * (1 - S(t, 5.96, 6.1));
    if (t < 0.9 || (t > 3.5 && t < 8.5) || t > 13.5) tmp.set(0, 0, 0.2).applyMatrix4(watch.root.matrixWorld); else if (t > 10.2) tmp.set(0, 5, parcel.root.position.z + 4); else tmp.copy(tgt);
    if (w > 0) { const i = clamp((t - 5) * 6 - 0.5, 0, 5), a = Math.floor(i), b = Math.min(5, a + 1), m = smoothstep(i - a, 0.3, 0.7); foc.set(...PARTS[a][1]).lerp(foc2.set(...PARTS[b][1]), m); foc.y += WY; tmp.lerp(foc, w); }
    f.focus.value = tmp.applyMatrix4(camera.matrixWorldInverse).z * -1; f.ap.value = Math.max(0, lens$(t)[0] - 0.3); dof.enabled = f.ap.value > 0.01;
  }

  return {
    renderer, resize, key, ao,
    setQuality(q) { quality = q; resize(W, H); },
    render(t, time) { pose(t, time); shoot(t, time); composer.render(); },
    /* Posición en pantalla del ancla de una pieza */
    anchor(i) { tmp.set(...PARTS[i][1]); tmp.y += WY; tmp.project(camera); return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H]; },
  };
}
