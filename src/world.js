// Architecture du musée : marbre, enduit, boiseries, pilastres, plafond à caissons, vitrines. — Licence MIT.
import * as THREE from 'three';
import { ROOMS, EXHIBITS } from './data.js';
import { marbleTiles, plaster, wood, blobShadow, beamTex } from './textures.js';

export const HALL = { w: 6, len: 130 };            // demi-largeur, longueur
export const ROOM_Z = [-22, -62, -102];             // centres des salles
export const ROOM = { half: 10, depth: 16, door: 4 }; // demi-longueur, profondeur, demi-porte
export const WALL_H = 6;
const T = 0.15;                                      // demi-épaisseur des murs

export function yearToZ(y) { return -4 - ((y - 2006) / 40) * 120; }

export function makeLabel(lines, { w = 2, h = 0.6, bg = 'rgba(10,14,30,0.85)', fg = '#fff', accent = '#ffd34d', font = 64 } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = Math.round(1024 * h / w);
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  arr.forEach((t, i) => {
    const size = i === 0 ? font : font * 0.55;
    x.font = `${i === 0 ? '700' : '400'} ${size}px system-ui, sans-serif`;
    x.fillStyle = i === 0 ? accent : fg;
    const y = c.height / 2 + (i - (arr.length - 1) / 2) * font * 0.95;
    x.fillText(t, c.width / 2, y, c.width - 40);
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
}

// UV « monde » : la texture garde la même échelle quelle que soit la taille de la boîte
function worldUV(geo, w, h, d, tile) {
  const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
  }
  uv.needsUpdate = true;
  return geo;
}

// affiche d'époque (canvas) pour les murs de la galerie
function poster(title, years, lines, color) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 840;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 600, 840); g.addColorStop(0, '#10142c'); g.addColorStop(1, '#241238');
  x.fillStyle = g; x.fillRect(0, 0, 600, 840);
  x.strokeStyle = color; x.globalAlpha = 0.25; x.lineWidth = 2;
  for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(300, 330, 40 + i * 26, 0, 7); x.stroke(); }
  x.globalAlpha = 1;
  x.fillStyle = color; x.font = '700 120px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(years, 300, 370);
  x.fillStyle = '#fff'; x.font = '700 44px system-ui, sans-serif'; x.fillText(title, 300, 560);
  x.font = '400 28px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.75)';
  lines.forEach((l, i) => x.fillText(l, 300, 620 + i * 42));
  x.fillStyle = color; x.fillRect(60, 760, 480, 4);
  x.font = '600 22px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText("MUSÉE DES RÉUSSITES DE L'HUMANITÉ", 300, 800);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildWorld(scene) {
  // ---------- matériaux
  const marble = marbleTiles([1, 1]);
  const floorMat = new THREE.MeshStandardMaterial({ map: marble.map, roughnessMap: marble.roughnessMap, roughness: 0.95, metalness: 0 });
  const plasterTex = plaster([1, 1]);
  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0x3b4058, roughness: 0.92 });
  const ceilMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0x1d2133, roughness: 1 });
  const beamMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0x262b40, roughness: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0x4a5070, roughness: 0.7 });  // pilastres, chambranles
  const woodTex = wood([1, 1]);
  const dadoMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6a4e3a, roughness: 0.55 });   // lambris
  const parquetMat = new THREE.MeshStandardMaterial({ map: wood([1, 1], 9), color: 0x8a6d55, roughness: 0.45 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.5, metalness: 0.2 });     // plinthes, pieds
  const tvShellMat = new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.35, metalness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a25e, roughness: 0.28, metalness: 1 });
  const plinthMat = new THREE.MeshStandardMaterial({ map: marble.map, color: 0xf4f1ea, roughness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.1, clearcoat: 1, depthWrite: false });
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xe6ebf7 });                                         // dalles lumineuses
  const shadowMat = new THREE.MeshBasicMaterial({ map: blobShadow(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const beamLightMat = new THREE.MeshBasicMaterial({ map: beamTex(), color: 0xfff1d6, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  const box = (w, h, d, x, y, z, m = wallMat, tile = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (tile) worldUV(g, w, h, d, tile);
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); scene.add(o); return o;
  };
  const shadow = (x, z, sx, sz = sx) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), shadowMat);
    s.rotation.x = -Math.PI / 2; s.position.set(x, 0.004, z); scene.add(s); return s;
  };

  // Mur complet (enduit + lambris + cimaise + plinthe + corniche).
  // along 'z' : mur à x = c, de a à b ; along 'x' : mur à z = c. face = côté intérieur (+1 / -1).
  function wall(along, c, a, b, face, mat = wallMat) {
    const len = Math.abs(b - a), mid = (a + b) / 2;
    const put = (thick, h, y, off, m, tile) => along === 'z'
      ? box(thick, h, len, c + face * off, y, mid, m, tile)
      : box(len, h, thick, mid, y, c + face * off, m, tile);
    put(T * 2, WALL_H, WALL_H / 2, 0, mat, 3);
    put(0.04, 1.1, 0.55, T + 0.02, dadoMat, 2);          // lambris bois
    put(0.08, 0.06, 1.12, T + 0.04, brassMat);           // cimaise laiton
    put(0.06, 0.2, 0.1, T + 0.05, baseMat);              // plinthe
    put(0.2, 0.16, WALL_H - 0.08, T + 0.1, trimMat, 2);  // corniche
    put(0.1, 0.08, WALL_H - 0.24, T + 0.05, trimMat, 2);
  }

  // ---------- Grande galerie : sol, plafond à caissons
  box(HALL.w * 2, 0.2, HALL.len, 0, -0.1, -HALL.len / 2, floorMat, 2);
  box(HALL.w * 2, 0.2, HALL.len, 0, WALL_H + 0.1, -HALL.len / 2, ceilMat, 3);
  wall('x', 0, -HALL.w, HALL.w, -1);
  wall('x', -HALL.len, -HALL.w, HALL.w, 1);

  const doorAt = z => ROOM_Z.some(zc => Math.abs(z - zc) < ROOM.door + 1.2);
  for (const side of [-1, 1]) {
    let z = 0;
    const doors = ROOMS.filter(r => r.side === side).map(r => ROOM_Z[r.slot]).sort((p, q) => q - p);
    for (const zc of doors) { wall('z', side * HALL.w, z, zc + ROOM.door, -side); z = zc - ROOM.door; }
    wall('z', side * HALL.w, z, -HALL.len, -side);
    // linteaux + chambranles des portes
    doors.forEach(zc => {
      box(T * 2, 1.6, ROOM.door * 2, side * HALL.w, WALL_H - 0.8, zc);
      for (const e of [-1, 1]) box(0.5, 4.4, 0.28, side * HALL.w, 2.2, zc + e * (ROOM.door - 0.14), trimMat, 2);
      box(0.5, 0.3, ROOM.door * 2 + 0.3, side * HALL.w, 4.55, zc, trimMat, 2);
    });
  }

  // pilastres réguliers le long de la galerie
  const pilZ = [];
  for (let z = -6; z > -HALL.len + 3; z -= 8) if (!doorAt(z) && Math.abs(z + 121) > 2.9) pilZ.push(z);
  const pil = (geo, mat, y, off) => {
    const im = new THREE.InstancedMesh(geo, mat, pilZ.length * 2), m = new THREE.Matrix4(); let i = 0;
    for (const side of [-1, 1]) for (const z of pilZ) { m.makeTranslation(side * (HALL.w - off), y, z); im.setMatrixAt(i++, m); }
    scene.add(im);
  };
  pil(worldUV(new THREE.BoxGeometry(0.24, WALL_H, 0.62), 0.24, WALL_H, 0.62, 2), trimMat, WALL_H / 2, T + 0.1);
  pil(new THREE.BoxGeometry(0.34, 0.32, 0.78), baseMat, 0.16, T + 0.15);
  pil(new THREE.BoxGeometry(0.34, 0.28, 0.78), trimMat, WALL_H - 0.42, T + 0.15);

  // plafond à caissons : poutres + dalles lumineuses
  {
    const n = Math.floor(HALL.len / 4), m = new THREE.Matrix4();
    const cross = new THREE.InstancedMesh(new THREE.BoxGeometry(HALL.w * 2, 0.32, 0.28), beamMat, n + 1);
    const panels = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 3.3), panelMat, n);
    for (let i = 0; i <= n; i++) { m.makeTranslation(0, WALL_H - 0.16, -i * 4); cross.setMatrixAt(i, m); }
    const rot = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    for (let i = 0; i < n; i++) { m.makeTranslation(0, WALL_H - 0.005, -i * 4 - 2).multiply(rot); panels.setMatrixAt(i, m); }
    scene.add(cross, panels);
    for (const x of [-2, 2]) box(0.28, 0.32, HALL.len, x, WALL_H - 0.16, -HALL.len / 2, beamMat);
  }

  // ---------- Frise chronologique au sol (incrustation laiton)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffd34d });
  box(0.08, 0.02, 120, 0, 0.011, -64, lineMat);
  for (let y = 2006; y <= 2046; y += 5) {
    const l = makeLabel(String(y), { w: 1.6, h: 0.6, bg: null, accent: y > 2026 ? '#c98bff' : '#ffd34d', font: 220 });
    l.rotation.x = -Math.PI / 2; l.position.set(1.3, 0.02, yearToZ(y)); scene.add(l);
    box(0.6, 0.02, 0.06, 0, 0.012, yearToZ(y), lineMat);
  }
  const now = makeLabel(['2026', 'vous êtes ici… dans le passé'], { w: 3, h: 0.8, bg: null, accent: '#ff5c8a', font: 140 });
  now.rotation.x = -Math.PI / 2; now.position.set(-1.8, 0.02, yearToZ(2026)); scene.add(now);

  // ---------- Entrée
  const back = makeLabel(['Bienvenue, Nuitudiant·e', 'Vos souvenirs du futur s\'effacent… restaurez-les !'], { w: 7, h: 1.4, font: 70 });
  back.position.set(0, 3.8, -0.2); back.rotation.y = Math.PI; scene.add(back);

  // ---------- Portail 2046 dans un portique monumental
  const pz = -HALL.len;
  box(8.4, 0.16, 2.6, 0, 0.08, pz + 1.3, plinthMat, 2);                       // estrade
  for (const x of [-3, 3]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 4.4, 32), plinthMat);
    col.position.set(x, 0.16 + 2.2, pz + 0.7); scene.add(col);
    box(0.95, 0.3, 0.95, x, 0.31, pz + 0.7, baseMat);
    box(0.95, 0.3, 0.95, x, 4.6, pz + 0.7, brassMat);
  }
  box(7.6, 1.2, 0.9, 0, 5.35, pz + 0.6, trimMat, 2);                         // entablement
  const title = makeLabel(['Musée des Réussites de l\'Humanité', '2006 — 2046 · Nuit de l\'Info · 20e édition'], { w: 9, h: 1.6, font: 80 });
  title.scale.setScalar(0.72); title.position.set(0, 5.32, pz + 1.06); scene.add(title);

  const portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.15, 16, 96), new THREE.MeshStandardMaterial({ color: 0xc98bff, emissive: 0xc98bff, emissiveIntensity: 1.2 }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.85, 64), new THREE.MeshBasicMaterial({ color: 0x8f6bff, transparent: true, opacity: 0.35 }));
  portal.add(ring, disc); portal.position.set(0, 2.4, pz + 0.4);
  scene.add(portal);
  const portalLight = new THREE.PointLight(0xc98bff, 25, 20); portalLight.position.set(0, 2.5, pz + 3); scene.add(portalLight);

  // ---------- Affiches d'époque + bancs face à elles
  const POSTERS = [
    [-1, -42, "L'ère du smartphone", '2007–2015', ['Smartphone, apprentissage profond,', 'CRISPR, Accord de Paris'], '#4f8cff'],
    [1, -42, 'Le temps des vaccins', '2016–2025', ['ARNm, Ingenuity sur Mars,', 'IA conversationnelle, fusion'], '#ff5c8a'],
    [-1, -82, 'La grande transition', '2026–2035', ['Haute mer protégée, traducteur', 'universel, cœur imprimé en 3D'], '#7ddc5a'],
    [1, -82, 'Souvenirs du futur', '2036–2046', ['Océans sans plastique, base lunaire,', 'réseau mondial, ce musée'], '#c98bff'],
  ];
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.4, metalness: 0.3 });
  const benchWood = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9a7356, roughness: 0.5 });
  const obstacles = [];
  POSTERS.forEach(([side, z, t, y, lines, col]) => {
    const x = side * (HALL.w - T);
    box(0.08, 2.55, 1.95, x - side * 0.04, 2.75, z, frameMat);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.35), new THREE.MeshStandardMaterial({ map: poster(t, y, lines, col), roughness: 0.6 }));
    p.position.set(x - side * 0.085, 2.75, z); p.rotation.y = -side * Math.PI / 2; scene.add(p);
    // banc
    const bx = side * (HALL.w - 1.9);
    box(0.55, 0.08, 2.2, bx, 0.46, z, benchWood, 2);
    for (const e of [-0.9, 0.9]) box(0.5, 0.42, 0.08, bx, 0.21, z + e, baseMat);
    shadow(bx, z, 1.4, 3);
    obstacles.push({ x: bx, z: z - 0.6, r: 0.6 }, { x: bx, z: z + 0.6, r: 0.6 });
  });

  // ---------- Éclairage
  const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x20243a, 0.7); scene.add(hemi);
  const roomMats = [];
  for (let z = -10; z > -HALL.len; z -= 30) { const p = new THREE.PointLight(0xfff3e0, 18, 30); p.position.set(0, WALL_H - 0.7, z); scene.add(p); }

  // là où il n'y a pas de salle : un panneau qui envoie vers la télévision de 2046
  ROOM_Z.forEach((zc, slot) => [-1, 1].forEach(side => {
    if (ROOMS.some(r => r.side === side && r.slot === slot)) return;
    const sign = makeLabel(['Et le futur ?', "Il n'est pas exposé ici : traversez le portail", 'et regardez le Journal de 2046 →'], { w: 5.2, h: 1.6, font: 70, accent: '#c98bff' });
    sign.position.set(side * (HALL.w - T - 0.02), 2.6, zc); sign.rotation.y = -side * Math.PI / 2; scene.add(sign);
  }));

  // ---------- Salles et œuvres
  const walk = [{ x1: -HALL.w + 0.45, x2: HALL.w - 0.45, z1: -HALL.len + 0.45, z2: -0.45 }];
  const exhibits = [];
  const roomInfo = [];

  ROOMS.forEach(room => {
    const s = room.side, zc = ROOM_Z[room.slot];
    const xNear = s * HALL.w, xFar = s * (HALL.w + ROOM.depth), xMid = (xNear + xFar) / 2;
    const accent = new THREE.MeshStandardMaterial({ map: plasterTex, color: new THREE.Color(room.color).lerp(new THREE.Color(0x23273a), 0.5), roughness: 0.9 });
    roomMats.push({ accent, color: room.color });

    box(ROOM.depth, 0.2, ROOM.half * 2, xMid, -0.1, zc, parquetMat, 2.5);
    box(ROOM.depth, 0.2, ROOM.half * 2, xMid, WALL_H + 0.1, zc, ceilMat, 3);
    wall('z', xFar, zc - ROOM.half, zc + ROOM.half, -s, accent);
    wall('x', zc + ROOM.half, xNear, xFar, -1);
    wall('x', zc - ROOM.half, xNear, xFar, 1);

    // verrière zénithale : dalle lumineuse + meneaux
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), panelMat);
    sky.rotation.x = Math.PI / 2; sky.position.set(xMid, WALL_H - 0.005, zc); scene.add(sky);
    for (let i = -2; i <= 2; i++) box(0.12, 0.22, 12.2, xMid + i * 2, WALL_H - 0.11, zc, beamMat);
    for (let j = -3; j <= 3; j++) box(8.2, 0.22, 0.12, xMid, WALL_H - 0.11, zc + j * 2, beamMat);

    const light = new THREE.PointLight(new THREE.Color(0xfff1dd).lerp(new THREE.Color(room.color), 0.2), 30, 24);
    light.position.set(xMid, WALL_H - 1, zc); scene.add(light);

    const sign = makeLabel([room.name], { w: 5.5, h: 0.9, accent: '#' + room.color.toString(16).padStart(6, '0'), font: 90 });
    sign.position.set(s * (HALL.w - T - 0.02), WALL_H - 0.85, zc); sign.rotation.y = -s * Math.PI / 2; scene.add(sign);
    const intro = makeLabel([room.name, room.intro], { w: 7, h: 1.1, font: 66 });
    intro.position.set(xFar - s * (T + 0.02), 4.3, zc); intro.rotation.y = -s * Math.PI / 2; scene.add(intro);

    walk.push({ x1: Math.min(xNear, xFar) + 0.45, x2: Math.max(xNear, xFar) - 0.45, z1: zc - ROOM.half + 0.45, z2: zc + ROOM.half - 0.45, color: room.color });
    walk.push({ x1: -HALL.w - 1, x2: HALL.w + 1, z1: zc - ROOM.door + 0.45, z2: zc + ROOM.door - 0.45, door: true });

    const center = new THREE.Vector3(xMid, 0, zc);
    roomInfo.push({ ...room, center, entry: new THREE.Vector3(s * (HALL.w + 2.5), 1.7, zc) });

    const list = EXHIBITS.filter(e => e.room === room.id);
    // 5 téléviseurs par salle : 2 sur chaque mur latéral, 1 au fond, tous tournés vers le centre
    const spots = [
      new THREE.Vector3(s * (HALL.w + 5.2), 0, zc + ROOM.half - 1.4),
      new THREE.Vector3(s * (HALL.w + 11), 0, zc + ROOM.half - 1.4),
      new THREE.Vector3(xFar - s * 1.4, 0, zc),
      new THREE.Vector3(s * (HALL.w + 11), 0, zc - ROOM.half + 1.4),
      new THREE.Vector3(s * (HALL.w + 5.2), 0, zc - ROOM.half + 1.4),
    ];
    const faces = [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-s, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 1)];
    const hexCol = '#' + room.color.toString(16).padStart(6, '0');
    list.forEach((ex, i) => {
      const p = spots[i % spots.length], dir = faces[i % faces.length];
      const tv = new THREE.Group();
      tv.position.copy(p); tv.lookAt(p.clone().add(dir)); tv.scale.setScalar(1.3);
      // pied : socle lesté, colonne, bras
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.7), baseMat); foot.position.y = 0.04; tv.add(foot);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.08), brassMat); pole.position.set(0, 0.6, -0.12); tv.add(pole);
      // boîtier de l'écran (bezel sombre + liseré couleur de la salle)
      const shell = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.4, 0.14), tvShellMat); shell.position.set(0, 1.78, -0.12); tv.add(shell);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: room.color })); trim.position.set(0, 1.06, -0.12); tv.add(trim);
      const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 288;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, 512, 288);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
      const screenMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.2), screenMat); screen.position.set(0, 1.8, -0.045); tv.add(screen);
      // cartel sous l'écran
      const plaque = makeLabel([String(ex.year), ex.title], { w: 1.5, h: 0.42, font: 110, accent: hexCol });
      plaque.position.set(0, 0.82, 0.0); plaque.rotation.x = -0.25; tv.add(plaque);
      scene.add(tv);
      shadow(p.x, p.z, 2.2);
      // halo au sol (s'éteint quand le souvenir s'efface)
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 48), new THREE.MeshBasicMaterial({ color: room.color, transparent: true, opacity: 1 }));
      glow.rotation.x = -Math.PI / 2; glow.position.set(p.x + dir.x * 1.2, 0.012, p.z + dir.z * 1.2); scene.add(glow);
      // projecteur au plafond
      const fix = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.3, 16), baseMat);
      fix.position.set(p.x + dir.x * 1.5, WALL_H - 0.2, p.z + dir.z * 1.5); scene.add(fix);

      const screenPos = new THREE.Vector3(0, 1.75, 0).applyMatrix4(tv.matrixWorld.compose(tv.position, tv.quaternion, tv.scale));
      const view = p.clone().add(dir.clone().multiplyScalar(4)).setY(1.7);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.copy(screenPos); hit.userData.exhibitId = ex.id; scene.add(hit);
      exhibits.push({ data: ex, room, model: tv, screen, glow, hit, pos: screenPos.clone(), base: p.clone(), view, memory: 1, canvas, ctx, texture, color: hexCol });
    });
  });

  exhibits.forEach(e => obstacles.push({ x: e.base.x, z: e.base.z, r: 1.05 }));
  return {
    walk, exhibits, roomInfo, obstacles, portal,
    theme: { lineMat, ring, disc, portalLight, floorMat, ceilMat, wallMat, beamMat, trimMat, dadoMat, parquetMat, panelMat, plinthMat, beamLightMat, benchWood, hemi, roomMats },
  };
}

export function canStand(world, x, z) {
  const inside = world.walk.some(r => x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2);
  if (!inside) return false;
  return !world.obstacles.some(o => (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r);
}

// Thème clair / sombre de la scène 3D (mêmes données, seule l'ambiance change)
// sombre : musée de nuit (marbre noir veiné, enduit bleu ardoise, noyer) · clair : galerie de jour (marbre blanc, enduit chaux, chêne)
const DARK = new THREE.Color(0x23273a), LIGHT = new THREE.Color(0xf4efe6);
export function applyWorldTheme(world, scene, mode) {
  const t = world.theme, light = mode === 'light';
  const set = (m, l, d) => m.color.set(light ? l : d);
  scene.background.set(light ? 0xdfe4ef : 0x070912);
  scene.fog.color.set(light ? 0xe9e4da : 0x070912);
  scene.fog.near = light ? 60 : 40; scene.fog.far = light ? 190 : 135;
  scene.background.set(light ? 0xe9e4da : 0x070912);
  t.lineMat.color.set(light ? 0xc8961a : 0xffd34d);
  t.disc.material.color.set(light ? 0x6a3dff : 0x8f6bff); t.disc.material.opacity = light ? 0.75 : 0.35;
  t.ring.material.color.set(light ? 0x8a4dff : 0xc98bff); t.ring.material.emissiveIntensity = light ? 0.6 : 1.2;
  t.portalLight.intensity = light ? 40 : 25;
  set(t.floorMat, 0xd6d0c6, 0x4b4e5c);
  set(t.wallMat, 0xe2d9ca, 0x3b4058);
  set(t.ceilMat, 0xe8e2d6, 0x1d2133);
  set(t.beamMat, 0xf5f1ea, 0x262b40);
  set(t.trimMat, 0xfbf8f2, 0x4a5070);
  set(t.dadoMat, 0xa8774f, 0x6a4e3a);
  set(t.parquetMat, 0xe6cfb4, 0x8a6d55);
  set(t.plinthMat, 0xffffff, 0xd8d4cc);
  set(t.benchWood, 0xc89a72, 0x9a7356);
  set(t.panelMat, 0xfff8ea, 0x8d96ad);
  t.beamLightMat.opacity = light ? 0.025 : 0.07;
  t.hemi.color.set(light ? 0xffffff : 0xdfe8ff);
  t.hemi.groundColor.set(light ? 0xc9c3b6 : 0x20243a);
  t.hemi.intensity = light ? 0.8 : 0.7;
  t.roomMats.forEach(r => r.accent.color.copy(new THREE.Color(r.color).lerp(light ? LIGHT : DARK, light ? 0.38 : 0.66)));
}
