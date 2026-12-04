// Accueil : la Terre en 3D, avec les lieux des réussites de l'Humanité. — Licence MIT.
// Ouverture (fissure, secousse, Terre coupée en deux) portée depuis github.com/nuit-info-b24/main-project (EarthModel, EarthHalf, EarthCrack).
// Continents : Natural Earth (domaine public) via le paquet world-atlas (ISC), chargé depuis jsDelivr.
// Si le réseau échoue, des continents procéduraux prennent le relais.
import * as THREE from 'three';
import { createEarthHalfGeometry, createFractureCapGeometry, createCrackRibbonGeometry, getSeamAngleOffset } from './earthsplit.js';

const ATLAS = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json';

// lieux réels des réussites exposées (lat, lon)
export const PLACES = [
  { t: '2012 · Toronto — AlexNet apprend à voir', lat: 43.65, lon: -79.38, c: '#4f8cff' },
  { t: '2016 · Séoul — AlphaGo bat Lee Sedol', lat: 37.57, lon: 126.98, c: '#4f8cff' },
  { t: '2020 · Londres — AlphaFold replie les protéines', lat: 51.51, lon: -0.13, c: '#4f8cff' },
  { t: '2007 · Kyoto — cellules souches reprogrammées', lat: 35.01, lon: 135.77, c: '#ff5c8a' },
  { t: '2012 · Berkeley — les ciseaux CRISPR', lat: 37.87, lon: -122.27, c: '#ff5c8a' },
  { t: '2020 · Mayence — le vaccin à ARNm', lat: 49.99, lon: 8.25, c: '#ff5c8a' },
  { t: '2015 · Cap Canaveral — Falcon 9 revient se poser', lat: 28.39, lon: -80.6, c: '#ffb347' },
  { t: '2021 · Kourou — décollage du télescope Webb', lat: 5.16, lon: -52.65, c: '#ffb347' },
  { t: '2015 · Paris — l\'Accord de Paris', lat: 48.86, lon: 2.35, c: '#7ddc5a' },
  { t: '2016 · Kigali — l\'amendement sur les HFC', lat: -1.95, lon: 30.06, c: '#7ddc5a' },
  { t: '2022 · Montréal — 30 % de la planète protégée', lat: 45.5, lon: -73.57, c: '#7ddc5a' },
  { t: '2026 · Tunis — la 20e Nuit de l\'Info', lat: 36.81, lon: 10.18, c: '#2ad4c9' },
];

// ---------- texture de la Terre (projection équirectangulaire)
function decodeTopo(topo) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
  const arcs = topo.arcs.map(arc => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
  const ring = idx => idx.flatMap((i, k) => { const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); return k ? a.slice(1) : a; });
  const polys = [];
  const walk = g => {
    if (g.type === 'GeometryCollection') g.geometries.forEach(walk);
    else if (g.type === 'Polygon') polys.push(g.arcs.map(ring));
    else if (g.type === 'MultiPolygon') g.arcs.forEach(p => polys.push(p.map(ring)));
  };
  walk(topo.objects.land);
  return polys;
}

function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.25 + noise(x * 4.3, y * 4.3) * 0.125 + noise(x * 8.7, y * 8.7) * 0.0625;

function paintEarth(polys) {
  const W = 2048, H = 1024;
  const day = document.createElement('canvas'); day.width = W; day.height = H;
  const x = day.getContext('2d');
  // océans : bleu profond, plus clair vers l'équateur
  const og = x.createLinearGradient(0, 0, 0, H);
  og.addColorStop(0, '#0a2346'); og.addColorStop(0.5, '#0e3d78'); og.addColorStop(1, '#0a2346');
  x.fillStyle = og; x.fillRect(0, 0, W, H);
  const P = ([lon, lat]) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
  // terres
  const land = document.createElement('canvas'); land.width = W; land.height = H;
  const l = land.getContext('2d');
  if (polys) {
    l.fillStyle = '#fff'; l.beginPath();
    for (const poly of polys) for (const r of poly) {
      let prev = null;
      r.forEach((pt, i) => { const [px, py] = P(pt); if (!i || (prev && Math.abs(px - prev) > W / 2)) l.moveTo(px, py); else l.lineTo(px, py); prev = px; });
      l.closePath();
    }
    l.fill('evenodd');
    l.fillRect(0, H - 34, W, 34); // Antarctique (la projection l'étire)
  } else {
    const img = l.createImageData(W / 4, H / 4);
    for (let j = 0; j < H / 4; j++) for (let i = 0; i < W / 4; i++) {
      const v = fbm(i / 40, j / 40); const k = (j * W / 4 + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = v > 0.55 ? 255 : 0;
    }
    l.putImageData(img, 0, 0); l.drawImage(land, 0, 0, W / 4, H / 4, 0, 0, W, H);
  }
  // couleur des terres selon la latitude (désert, forêt, toundra, glace) + grain
  const tint = document.createElement('canvas'); tint.width = W; tint.height = H;
  const t = tint.getContext('2d');
  const lg = t.createLinearGradient(0, 0, 0, H);
  [[0, '#eef3f7'], [0.1, '#dfe7ea'], [0.17, '#5b7a52'], [0.3, '#3f6b3a'], [0.38, '#8a8a4e'], [0.44, '#c8a86a'], [0.5, '#2f6b33'],
   [0.56, '#2f6b33'], [0.62, '#b89a62'], [0.7, '#4f7a42'], [0.84, '#6a7d62'], [0.9, '#f2f5f8'], [1, '#ffffff']].forEach(([o, c]) => lg.addColorStop(o, c));
  t.fillStyle = lg; t.fillRect(0, 0, W, H);
  const grain = t.createImageData(W / 2, H / 2);
  for (let j = 0; j < H / 2; j++) for (let i = 0; i < W / 2; i++) {
    const v = fbm(i / 18, j / 18); const k = (j * W / 2 + i) * 4;
    grain.data[k] = grain.data[k + 1] = grain.data[k + 2] = v > 0.5 ? 255 : 0; grain.data[k + 3] = Math.abs(v - 0.5) * 140;
  }
  const g2 = document.createElement('canvas'); g2.width = W / 2; g2.height = H / 2; g2.getContext('2d').putImageData(grain, 0, 0);
  t.globalCompositeOperation = 'overlay'; t.drawImage(g2, 0, 0, W, H);
  t.globalCompositeOperation = 'destination-in'; t.drawImage(land, 0, 0);
  // littoral clair (eaux peu profondes)
  x.save(); x.filter = 'blur(6px)'; x.globalAlpha = 0.55; x.drawImage(land, 0, 0); x.restore();
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(40,140,190,.55)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  x.drawImage(tint, 0, 0);
  // lumières des villes (face nuit) : points sur les terres habitées
  const night = document.createElement('canvas'); night.width = W; night.height = H;
  const n = night.getContext('2d'); n.fillStyle = '#000'; n.fillRect(0, 0, W, H);
  const ld = l.getImageData(0, 0, W, H).data;
  for (let k = 0; k < 9000; k++) {
    const i = Math.floor(hash(k, 1.7) * W), j = Math.floor((0.2 + hash(k, 9.1) * 0.55) * H);
    if (ld[(j * W + i) * 4 + 3] < 128) continue;
    const s = hash(k, 4.4); n.fillStyle = `rgba(255,${190 + s * 50},${110 + s * 60},${0.35 + s * 0.6})`;
    n.fillRect(i, j, 1 + s * 2, 1 + s * 2);
  }
  // nuages
  const clouds = document.createElement('canvas'); clouds.width = W / 2; clouds.height = H / 2;
  const cc = clouds.getContext('2d'), ci = cc.createImageData(W / 2, H / 2);
  for (let j = 0; j < H / 2; j++) for (let i = 0; i < W / 2; i++) {
    const v = fbm(i / 55 + 3, j / 30 + 7) * 0.7 + fbm(i / 14, j / 14) * 0.3; const k = (j * W / 2 + i) * 4;
    ci.data[k] = ci.data[k + 1] = ci.data[k + 2] = 255; ci.data[k + 3] = Math.max(0, (v - 0.47) * 3.2) * 255;
  }
  cc.putImageData(ci, 0, 0);
  return { day, night, clouds };
}

// ---------- scène
export function createEarthIntro(host, { calm = () => false, light = () => false } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return { dive: () => Promise.resolve(), stop() {} }; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.id = 'intro-earth'; renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const globe = new THREE.Group(); scene.add(globe);
  globe.rotation.z = 0.41; // inclinaison de l'axe terrestre (23,4°)
  const spin = new THREE.Group(); globe.add(spin);
  // la planète en deux moitiés (géométries de l'équipe, rayon 2 → échelle 0,5)
  const planet = new THREE.Group(); planet.scale.setScalar(0.5); spin.add(planet);
  const halves = { left: new THREE.Group(), right: new THREE.Group() };
  planet.add(halves.left, halves.right);

  const sunDir = new THREE.Vector3(-1, 0.35, 0.9).normalize();
  const earthMat = new THREE.ShaderMaterial({
    uniforms: { day: { value: null }, night: { value: null }, sun: { value: sunDir }, ready: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.); vView = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D day; uniform sampler2D night; uniform vec3 sun; uniform float ready; varying vec2 vUv; varying vec3 vN; varying vec3 vView;
      void main(){
        float d = dot(normalize(vN), sun);
        float lit = smoothstep(-0.18, 0.28, d);
        vec3 dc = pow(texture2D(day, vUv).rgb, vec3(2.2)); vec3 nc = pow(texture2D(night, vUv).rgb, vec3(2.2));
        vec3 col = dc * (0.06 + 0.95 * lit) + nc * (1. - lit) * 1.4;
        float spec = pow(max(dot(reflect(-sun, normalize(vN)), vView), 0.), 28.) * 0.35 * lit * step(dc.b, dc.g * 1.6 + .05) * step(dc.r, .25);
        float rim = pow(1. - max(dot(normalize(vN), vView), 0.), 3.);
        col += spec + vec3(.35,.6,1.) * rim * (0.12 + 0.35 * lit);
        gl_FragColor = vec4(clamp(mix(vec3(.05,.12,.25), col, ready), 0., 1.), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const cloudMat = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.6, depthWrite: false });
  // coupe de la fracture : croûte basaltique, manteau chaud, veines incandescentes (shader de l'équipe)
  const NOISE = `float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }`;
  const capMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uGlow: { value: 0 }, uSunDir: { value: new THREE.Vector3(7.5, 2.8, 5.2).normalize() } },
    vertexShader: `varying vec3 vNormalWorld; varying vec3 vPosLocal;
      void main(){ vPosLocal = position; vNormalWorld = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uGlow; uniform vec3 uSunDir; varying vec3 vNormalWorld; varying vec3 vPosLocal; ${NOISE}
      void main(){
        float dc = clamp(length(vPosLocal.yz) / 2., 0., 1.);
        float rock = noise(vPosLocal.yz * 7.5) * .65 + noise(vPosLocal.yz * 19.) * .35;
        vec3 crust = vec3(.055, .068, .095) * (.75 + rock * .55), mantle = vec3(.16, .07, .045) * (.8 + rock * .5);
        vec3 base = mix(mantle, crust, smoothstep(.32, .92, dc));
        vec3 lit = base * (.35 + max(dot(normalize(vNormalWorld), normalize(uSunDir)), 0.) * .95);
        float vein = smoothstep(.62, .92, rock);
        float heat = (1. - smoothstep(0., .88, dc)) * .55 + vein * .45;
        vec3 glow = mix(vec3(.95, .36, .12), vec3(1., .78, .48), vein);
        gl_FragColor = vec4(clamp(lit + glow * heat * (.28 + uGlow * .95), 0., 1.), 1.);
      }`,
  });
  // liseré atmosphérique de chaque moitié (Fresnel)
  const rimMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uSunDir: { value: sunDir }, uIntensity: { value: 0.55 } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uSunDir; uniform float uIntensity; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 N = normalize(vN); float f = pow(1. - clamp(dot(N, normalize(vV)), 0., 1.), 3.6);
        float sw = smoothstep(-.45, .75, dot(N, normalize(uSunDir)));
        gl_FragColor = vec4(mix(vec3(.11, .28, .62), vec3(.32, .68, 1.), sw), clamp(f * (.28 + sw * .72) * uIntensity, 0., 1.)); }`,
  });
  const small = Math.min(innerWidth, innerHeight) < 700;
  const wS = small ? 44 : 72, hS = small ? 64 : 104;
  const geos = [], G = g => (geos.push(g), g);
  const cloudMeshes = [];
  for (const side of ['left', 'right']) {
    const grp = halves[side];
    grp.add(new THREE.Mesh(G(createEarthHalfGeometry(side, 2, wS, hS)), earthMat));
    const cl = new THREE.Mesh(G(createEarthHalfGeometry(side, 2.03, wS, hS)), cloudMat); cl.visible = false; cloudMeshes.push(cl); grp.add(cl);
    grp.add(new THREE.Mesh(G(createFractureCapGeometry(side, 1.998, hS, small ? 6 : 10)), capMat));
    grp.add(new THREE.Mesh(G(createEarthHalfGeometry(side, 2.09, (wS * 0.75) | 0, (hS * 0.75) | 0)), rimMat));
  }

  // la fissure lumineuse le long de la couture (shader de l'équipe)
  const crackMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uProgress: { value: 0 }, uGlow: { value: 0 }, uSplitFade: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uProgress; uniform float uGlow; uniform float uSplitFade; uniform float uTime; varying vec2 vUv; ${NOISE}
      void main(){
        float dc = abs(vUv.y - .5) * 2.;
        float tip = noise(vec2(vUv.y * 18., 1.5)) * .08;
        float reach = uProgress * 1.08;
        float vMask = 1. - smoothstep(reach - .14, reach, dc + tip);
        float jag = (noise(vec2(vUv.y * 34., 4.2)) - .5) * .24;
        float xd = abs((vUv.x - .5) + jag);
        float ws = .045 + uProgress * .085;
        float core = 1. - smoothstep(0., ws, xd);
        float halo = 1. - smoothstep(ws * .6, ws * 3.8, xd);
        float br = smoothstep(.68, .88, noise(vec2(vUv.x * 22., vUv.y * 46.))) * halo * .55;
        float pulse = .92 + .08 * sin(uTime * 4.5 + vUv.y * 16.);
        vec3 col = mix(vec3(.32, .72, 1.), vec3(.95, .36, .12), smoothstep(0., .6, halo));
        col = mix(col, vec3(1., .86, .62), core);
        float a = (core * .98 + halo * .42 * uGlow + br * uGlow) * vMask * pulse * uSplitFade;
        if (a < .005) discard;
        gl_FragColor = vec4(clamp(col * (1.1 + uGlow * .75), 0., 1.), clamp(a, 0., 1.));
      }`,
  });
  const crack = new THREE.Mesh(G(createCrackRibbonGeometry(2.012, small ? 72 : 128, 0.055)), crackMat);
  crack.visible = false; planet.add(crack);

  // halo atmosphérique
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { sun: { value: sunDir }, fade: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.); }`,
    fragmentShader: `uniform vec3 sun; uniform float fade; varying vec3 vN; varying vec3 vW; void main(){
      vec3 v = normalize(cameraPosition - vW); float i = pow(clamp(-dot(vN, v) / 0.42, 0., 1.), 3.) * 0.75 * fade;
      float l = 0.3 + 0.7 * smoothstep(-0.35, 0.5, dot(vN, sun));
      gl_FragColor = vec4(clamp(vec3(.32,.62,1.) * i * l, 0., 1.), clamp(i * l, 0., 1.)); }`,
  }));
  globe.add(atmo);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.2); sunLight.position.copy(sunDir).multiplyScalar(10); scene.add(sunLight);

  // étoiles
  const sp = new Float32Array(1500 * 3);
  for (let i = 0; i < 1500; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 20); sp.set([v.x, v.y, v.z], i * 3); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.09, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(stars);

  // repères des réussites
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const toVec = (lat, lon, r) => { const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180; return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); };
  const pins = PLACES.map((p, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(p.c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.copy(toVec(p.lat, p.lon, 1.02)); s.scale.setScalar(0.07); s.userData = { ...p, phase: i * 0.7 }; spin.add(s); return s;
  });

  // braises, brume et éclats de roche le long de la couture (comme dans EarthCrack de l'équipe)
  const PN = small ? 70 : 220;
  const pBase = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3);
  const pal = [new THREE.Color('#ff9d5c'), new THREE.Color('#8cd0ff'), new THREE.Color('#cbd5e1')];
  for (let i = 0; i < PN; i++) {
    const th = 0.25 + Math.random() * (Math.PI - 0.5);
    const ph = Math.PI * 0.5 + getSeamAngleOffset(th, false) + (Math.random() - 0.5) * 0.04;
    const r = 2 + (Math.random() - 0.3) * 0.05;
    pBase.set([-Math.cos(ph) * Math.sin(th) * r, Math.cos(th) * r, Math.sin(ph) * Math.sin(th) * r], i * 3);
    pVel.set([(Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 1.4), (Math.random() - 0.5) * 0.45, 0.25 + Math.random() * 0.9], i * 3);
    const roll = Math.random(), c = pal[roll < 0.35 ? 0 : roll < 0.72 ? 1 : 2]; pCol.set([c.r, c.g, c.b], i * 3);
  }
  pPos.set(pBase);
  const pGeo = G(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.075, map: dot, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = new THREE.Points(pGeo, pMat); sparks.visible = false; planet.add(sparks);

  // textures (asynchrone)
  const useTex = ({ day, night, clouds }) => {
    // textures « linéaires » (pas de format sRGB : certains pilotes génèrent mal les mipmaps sRGB) ; décodage dans le shader
    const mk = c => { const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; return t; };
    earthMat.uniforms.day.value = mk(day); earthMat.uniforms.night.value = mk(night);
    cloudMat.map = mk(clouds); cloudMat.alphaMap = cloudMat.map; cloudMat.needsUpdate = true; cloudMeshes.forEach(m => (m.visible = true));
    fadeIn = 0.001; fadeT0 = performance.now();
  };
  let fadeIn = 0, fadeT0 = 0;
  fetch(ATLAS).then(r => r.ok ? r.json() : Promise.reject()).then(decodeTopo).catch(() => null)
    .then(polys => setTimeout(() => useTex(paintEarth(polys)), 30));

  // cadrage : la Terre à droite sur grand écran, derrière la carte sur mobile
  let wide = true;
  const fit = () => {
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    wide = w / h > 1.15;
  };
  fit(); addEventListener('resize', fit);

  // légende des lieux (accessible : texte réel dans la page)
  const cap = document.createElement('p'); cap.id = 'earth-caption'; cap.setAttribute('aria-live', 'off');
  host.appendChild(cap);
  let capIdx = -1, capT = 0;
  // titre de l'ouverture
  const title = document.createElement('p'); title.id = 'earth-title'; title.setAttribute('aria-hidden', 'true');
  title.innerHTML = '<span>Une fracture change tout.</span><small>Entrez dans la mémoire de l’Humanité</small>';
  host.appendChild(title);

  const st = { crack: 0, glow: 0, shake: 0, split: 0 };
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const ss = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  let bg = null;

  let running = true, opening = null, last = performance.now(), t = 0;
  const lookTarget = new THREE.Vector3();
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (host.hidden) { last = now; return; }
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; t += dt;
    const slow = calm() ? 0.2 : 1;
    if (!opening) spin.rotation.y += dt * 0.06 * slow;
    if (cloudMat.map) cloudMat.map.offset.x = (cloudMat.map.offset.x + dt * 0.002 * slow) % 1;
    stars.rotation.y -= dt * 0.004 * slow;
    if (fadeIn > 0 && fadeIn < 1) { fadeIn = Math.min(1, Math.max(0.001, (performance.now() - fadeT0) / 900)); earthMat.uniforms.ready.value = fadeIn; }

    const baseX = wide ? -1.05 : 0, baseY = wide ? 0 : -0.55, dist = wide ? 5.2 : 6.4;
    if (opening) {
      // ouverture : recentrage → fissure → secousse → les deux moitiés s'écartent comme des portes
      const s = typeof window.__earthScrub === "number" ? window.__earthScrub : (performance.now() - opening.t0) / 1000; // __earthScrub : figer une image (tests)
      const a = ss(0, 0.8, s);
      st.crack = ss(0.35, 1.55, s);
      st.glow = clamp01(ss(0.35, 1.0, s) * 0.55 + ss(1.0, 1.9, s) * 0.45 - ss(2.3, 3.3, s));
      st.shake = ss(0.85, 1.35, s) * (1 - ss(1.75, 2.15, s));
      st.split = clamp01((s - 1.75) / 1.65);
      const open = ss(2.0, 3.4, s);
      spin.rotation.y = opening.spin0 + (opening.spinT - opening.spin0) * a;
      globe.rotation.z = 0.41 + (0.06 - 0.41) * a;
      const z = dist + (2.4 - dist) * ss(1.8, 3.8, s);
      camera.position.set(baseX * (1 - a), baseY * (1 - a), z);
      lookTarget.set(baseX * (1 - a), baseY * (1 - a), 0);
      host.style.setProperty('--dive', ss(0, 0.45, s).toFixed(3));
      title.style.opacity = (ss(0.7, 1.3, s) * (1 - ss(2.5, 3.1, s))).toFixed(3);
      title.style.setProperty('--ty', ((1 - ss(0.7, 1.4, s)) * 14).toFixed(1) + 'px');
      if (bg) bg.style.opacity = (1 - open).toFixed(3);
      stars.material.opacity = 0.85 * (1 - open);
      atmo.material.uniforms.fade.value = 1 - ss(1.75, 2.4, s);
      rimMat.uniforms.uIntensity.value = 0.55 * (1 - ss(3.0, 3.8, s) * 0.8);
      if (s >= 3.9) { const o = opening; opening = null; o.resolve(); }
    } else {
      camera.position.set(baseX + Math.sin(t * 0.15) * 0.05, baseY + Math.cos(t * 0.12) * 0.04, dist);
      lookTarget.set(baseX, baseY, 0);
    }
    camera.lookAt(lookTarget);

    // fissure, secousse et séparation (même chorégraphie que EarthModel de l'équipe)
    capMat.uniforms.uGlow.value = st.glow;
    crack.visible = st.crack > 0.001 && st.split < 0.2;
    crackMat.uniforms.uProgress.value = st.crack; crackMat.uniforms.uGlow.value = st.glow;
    crackMat.uniforms.uSplitFade.value = 1 - ss(0, 0.14, st.split); crackMat.uniforms.uTime.value = t;
    if (st.shake > 0.001) {
      const amp = st.shake * 0.05;
      planet.position.set((Math.sin(t * 53) + Math.cos(t * 89) * 0.5) * amp, (Math.cos(t * 61) + Math.sin(t * 97) * 0.5) * amp * 0.75, 0);
    } else planet.position.set(0, 0, 0);
    const visW = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const e = st.split * st.split * (3 - 2 * st.split);
    const off = e * ((visW / 0.5) * 0.62 + 1.35);
    const arc = Math.sin(Math.min(1, st.split * 1.15) * Math.PI) * 0.52, yaw = e * 0.68, roll = e * 0.11;
    halves.left.position.set(-off, 0, arc); halves.left.rotation.set(0, -yaw, roll);
    halves.right.position.set(off, 0, arc); halves.right.rotation.set(0, yaw, -roll);
    cloudMat.opacity = 0.6 * (1 - st.split * 0.18);
    const sparkOn = ss(0.55, 1, st.crack) * (1 - ss(0.42, 0.92, st.split));
    sparks.visible = sparkOn > 0.005; pMat.opacity = sparkOn * 0.8;
    if (sparks.visible) {
      const drift = Math.max(0, st.crack - 0.55) * 0.2 + st.split * 1.85;
      for (let i = 0; i < PN * 3; i++) pPos[i] = pBase[i] + pVel[i] * drift;
      pGeo.attributes.position.needsUpdate = true;
    }
    const pinA = clamp01(1 - st.crack * 2.5);
    pins.forEach(p => { p.visible = pinA > 0.01; p.material.opacity = pinA; const k = 0.07 + 0.03 * Math.sin(t * 2.4 + p.userData.phase) * slow; p.scale.setScalar(k); });

    // lieu mis en avant : celui qui est le plus face à la caméra, toutes les 3,5 s
    capT -= dt;
    if (capT <= 0 && fadeIn >= 1 && !opening) {
      capT = 3.5;
      const camDir = camera.position.clone().normalize(); let best = -1, bi = 0;
      pins.forEach((p, i) => { if (i === capIdx) return; const v = p.getWorldPosition(new THREE.Vector3()).normalize().dot(camDir) + Math.random() * 0.15; if (v > best) { best = v; bi = i; } });
      capIdx = bi; const p = PLACES[bi];
      cap.style.setProperty('--c', p.c); cap.innerHTML = `<i></i>${p.t}`;
      cap.classList.remove('show'); void cap.offsetWidth; cap.classList.add('show');
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  const reset = () => {
    opening = null; Object.assign(st, { crack: 0, glow: 0, shake: 0, split: 0 });
    host.classList.remove('diving', 'opening'); host.style.removeProperty('--dive'); host.style.background = '';
    if (bg) { bg.remove(); bg = null; }
    title.style.opacity = 0; stars.material.opacity = 0.85; atmo.material.uniforms.fade.value = 1; rimMat.uniforms.uIntensity.value = 0.55;
  };
  return {
    // « Entrer » : la Terre se fissure, tremble puis s'ouvre en deux et révèle le musée derrière
    dive() {
      if (calm() || opening || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
      host.classList.add('diving', 'opening');
      bg = document.createElement('div'); bg.id = 'intro-bg';
      bg.style.backgroundImage = getComputedStyle(host).backgroundImage;
      host.prepend(bg); host.style.background = 'transparent';
      const s0 = spin.rotation.y, TAU = Math.PI * 2;
      return new Promise(resolve => { opening = { t0: performance.now(), spin0: s0, spinT: Math.round(s0 / TAU) * TAU, resolve }; });
    },
    reset,
    stop() { running = false; removeEventListener('resize', fit); geos.forEach(g => g.dispose()); renderer.dispose(); renderer.domElement.remove(); cap.remove(); title.remove(); if (bg) bg.remove(); },
  };
}
