// Musée des Réussites de l'Humanité — moteur principal — Licence MIT.
import * as THREE from 'three';
import { buildWorld, canStand, HALL, applyWorldTheme } from './world.js';
import { drawExhibit } from './exhibitscenes.js';
import { createUI } from './ui.js';
import { createTV, drawHallScreen } from './tv.js';
import { createPeople } from './people.js';
import { timeWarp } from './timewarp.js';
import { playQuake } from './quake.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---------- réglages persistants
var themeReady = false; // la scène n'existe pas encore au premier applySettings()
const SKEY = 'musee2046.settings';
const settings = Object.assign(
  { contrast: false, big: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, fade: true, tts: false, sens: 1, bloom: !matchMedia('(pointer: coarse)').matches,
    theme: matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark' },
  JSON.parse(localStorage.getItem(SKEY) || '{}'),
);
function applySettings() {
  document.body.classList.toggle('contrast', settings.contrast);
  document.body.classList.toggle('big', settings.big);
  document.body.classList.toggle('calm', settings.calm);
  document.body.classList.toggle('light', settings.theme === 'light');
  document.querySelector('meta[name=color-scheme]')?.setAttribute('content', settings.theme);
  if (themeReady) onThemeChange();
}
function saveSettings() { localStorage.setItem(SKEY, JSON.stringify(settings)); applySettings(); }
applySettings();

// ---------- rendu
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.getElementById('btn-enter').disabled = true;
  document.getElementById('btn-tour').disabled = true;
  document.querySelector('.story').insertAdjacentHTML('afterend', '<p class="hint">WebGL indisponible : le musée reste entièrement visitable en mode texte.</p>');
}
const isTouch = matchMedia('(pointer: coarse)').matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060f);
scene.fog = new THREE.Fog(0x05060f, 40, 135);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 220);
const world = buildWorld(scene);

world.exhibits.forEach(ex => {
  ex.memory = 0.55 + Math.random() * 0.45; // certains souvenirs sont déjà fragiles
});

// texture ronde et douce pour toutes les particules
const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

// poussière d'étoiles qui flotte dans la galerie
const DUST = 700;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) { dustPos[i * 3] = (Math.random() - 0.5) * 11; dustPos[i * 3 + 1] = Math.random() * 5.8; dustPos[i * 3 + 2] = -Math.random() * HALL.len; }
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xcfe0ff, size: 0.07, map: dotTex, transparent: true, opacity: 0.55, depthWrite: false }));
scene.add(dust);

// gerbe de particules quand un souvenir est restauré
const bursts = [];
function burst(pos, color) {
  const n = 120, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) { p.set([pos.x, pos.y, pos.z], i * 3); v.push(new THREE.Vector3().randomDirection().multiplyScalar(1.5 + Math.random() * 2.5)); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.16, map: dotTex, transparent: true, depthWrite: false, blending: settings.theme === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending }));
  scene.add(pts); bursts.push({ pts, v, life: 1.4 });
}

// cristaux de l'exposition éphémère autour du portail 2046
const crystals = new THREE.Group(); crystals.position.copy(world.portal.position); scene.add(crystals);
function setCrystals(n) {
  crystals.clear();
  for (let i = 0; i < Math.min(n, 30); i++) {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xc98bff, emissiveIntensity: 1 }));
    c.userData.a = (i / Math.min(n, 30)) * Math.PI * 2; c.userData.r = 2.9 + (i % 3) * 0.35;
    crystals.add(c);
  }
}

// ---------- état du visiteur
const player = { x: 0, z: -5, yaw: 0, pitch: 0 };
const keys = new Set();
let started = false, tween = null, hovered = null, won = false;
const restored = new Set();

const ui = createUI({
  toggleTheme() { settings.theme = settings.theme === 'light' ? 'dark' : 'light'; saveSettings(); return settings.theme; },
  exhibits: world.exhibits, world, settings, saveSettings,
  releasePointer() { if (document.pointerLockElement) document.exitPointerLock(); },
  lockPointer() { if (!isTouch && renderer) renderer.domElement.requestPointerLock?.(); },
  start() {
    if (!started && !settings.calm) { const f = document.getElementById('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
    if (!started && !isTouch) { const h = document.getElementById('hint'); h.hidden = false; setTimeout(() => (h.hidden = true), 9000); }
    started = true;
  },
  onPanel(open) { if (open && document.pointerLockElement) document.exitPointerLock(); },
  goToExhibit(ex, cb) { flyTo(ex.view, ex.pos, cb); },
  teleport(x, z) {
    if (canStand(world, x, z)) flyTo(new THREE.Vector3(x, 1.7, z), null);
    else ui.toast('Choisissez une zone du musée');
  },
  restore(ex) {
    const first = !restored.has(ex.data.id);
    ex.memory = 1; restored.add(ex.data.id);
    burst(ex.pos, ex.room.color);
    ui.toast(first ? `Souvenir restauré : ${ex.data.title}` : 'Souvenir ravivé');
    if (!won && restored.size === world.exhibits.length) { won = true; setTimeout(() => ui.win(), 900); }
  },
  onExpo: n => setCrystals(n),
  travel: () => travel(),
});

// ---------- Portail 2046 : on le traverse et on arrive devant le journal télévisé du futur
const tv = createTV({
  settings, toast: m => ui.toast(m),
  onClose() {
    warp = null; camera.fov = 70; camera.updateProjectionMatrix();
    Object.assign(player, { x: 0, z: -124, yaw: Math.PI, pitch: 0 }); // retour en 2026, dos au portail
    tunnel = true;
    backTrip = timeWarp({ from: 2046, to: 2026, duration: 2300, calm: settings.calm, light: settings.theme === 'light' })
      .then(() => { tunnel = false; ui.toast('Retour en 2026'); });
  },
  onVisit(id) {
    const ex = world.exhibits.find(e => e.data.id === id);
    if (ex) backTrip.then(() => { ui.toast('Direction « ' + ex.data.title + ' »'); api_go(ex); });
  },
});
function api_go(ex) { flyTo(ex.view, ex.pos, () => ui.openExhibit(ex)); }
function flash() {
  if (settings.calm) return;
  const f = document.getElementById('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}
let warp = null, tunnel = false, backTrip = Promise.resolve();
function travel() {
  if (tv.isOpen() || warp || tunnel) return;
  if (document.pointerLockElement) document.exitPointerLock();
  ui.closePanel();
  const near = new THREE.Vector3(0, 1.7, -124.5), look = world.portal.position;
  const go = () => {
    if (settings.calm || !renderer) { tv.open(); return; }
    warp = { t: 0, z0: player.z }; // aspiration dans le portail, puis tunnel des années
  };
  if (Math.hypot(player.x - near.x, player.z - near.z) < 1.5) { player.yaw = 0; player.pitch = 0; go(); }
  else flyTo(near, look, go);
}

// écrans « Planète 2046 » de part et d'autre du portail
const hallScreens = [];
for (const side of [-1, 1]) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 432;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.65, 4.45), new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.35, metalness: 0.6 }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.36), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const x = side * (HALL.w - 0.2);
  frame.position.set(x, 3.2, -121); scr.position.set(x - side * 0.065, 3.2, -121);
  scr.rotation.y = -side * Math.PI / 2;
  scene.add(frame, scr);
  hallScreens.push({ ctx: c.getContext('2d'), tex, w: c.width, h: c.height });
}
let screenT = 0;

// visiteurs, gardien et danseuse (chargés en arrière-plan)
const people = createPeople(scene, world, player);

// ---------- déplacement animé (visite guidée, frise, plan)
const shortAngle = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
function flyTo(pos, look, cb) {
  let yaw = player.yaw, pitch = 0;
  if (look) {
    const dx = look.x - pos.x, dz = look.z - pos.z;
    yaw = Math.atan2(-dx, -dz);
    pitch = Math.atan2(look.y - 0.15 - pos.y, Math.hypot(dx, dz));
  }
  const from = { x: player.x, z: player.z, yaw: player.yaw, pitch: player.pitch };
  const dist = Math.hypot(pos.x - from.x, pos.z - from.z);
  if (settings.calm || !renderer) { Object.assign(player, { x: pos.x, z: pos.z, yaw, pitch }); cb?.(); return; }
  tween = { from, to: { x: pos.x, z: pos.z, yaw, pitch }, t: 0, dur: Math.min(1.6, Math.max(0.55, dist / 32)), cb };
}

// ---------- entrées
const view = renderer?.domElement;
if (view) document.getElementById('app').appendChild(view);
const LOOK = 0.0022;
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement !== view) return;
  // Chrome envoie parfois un saut énorme juste après la capture : on l'ignore
  if (Math.abs(e.movementX) > 150 || Math.abs(e.movementY) > 150) return;
  player.yaw -= e.movementX * LOOK * settings.sens;
  player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * LOOK * settings.sens, -1.35, 1.35);
});

let drag = null;
view?.addEventListener('pointerdown', e => { if (document.pointerLockElement !== view) drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
  player.yaw += dx * 0.005 * settings.sens;
  player.pitch = THREE.MathUtils.clamp(player.pitch + dy * 0.005 * settings.sens, -1.35, 1.35);
});
addEventListener('pointerup', e => {
  if (!drag) return;
  const click = drag.moved < 6; drag = null;
  if (!click || !started || e.target !== view) return;
  const hit = pick(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
  if (hit) return ui.openExhibit(hit);
  if (portalHover) return travel();
  if (!ui.isPanelOpen() && !isTouch) view.requestPointerLock?.();
});
view?.addEventListener('click', () => { if (document.pointerLockElement !== view) return; if (hovered) ui.openExhibit(hovered); else if (portalHover) travel(); });

addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea, select')) return;
  if (tv.isOpen()) { if (e.key === 'Escape') tv.close(); return; }
  if (warp || tunnel) return;
  if (e.key === 'Escape') { ui.closeTop(); return; }
  if (!started) return;
  keys.add(e.code);
  const k = e.key.toLowerCase();
  if ((k === 'e' || (k === 'enter' && e.target === document.body)) && hovered) { ui.openExhibit(hovered); e.preventDefault(); }
  else if ((k === 'e' || (k === 'enter' && e.target === document.body)) && portalHover) { travel(); e.preventDefault(); }
  else if (k === 'm') ui.toggleMap();
  else if (k === 'v') ui.startTour();
  else if (k === 't') ui.openText();
  else if (k === '?') ui.openHelp();
  if (e.code.startsWith('Arrow') && e.target === document.body) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
document.querySelectorAll('#dpad button').forEach(b => {
  const k = 'pad-' + b.dataset.move;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys.add(k); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => keys.delete(k)));
});

// ---------- sélection d'œuvre
const ray = new THREE.Raycaster(); ray.far = 7.5;
const hitMeshes = world.exhibits.map(e => e.hit);
function pick(ndc) {
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(hitMeshes, false)[0];
  return h ? world.exhibits.find(e => e.hit === h.object) : null;
}
const prompt = document.getElementById('prompt');
const portalRay = new THREE.Raycaster(); portalRay.far = 10;
let portalHover = false;
function pickPortal() {
  portalRay.setFromCamera(new THREE.Vector2(0, 0), camera);
  return portalRay.intersectObject(world.portal, true).length > 0;
}

// ---------- boucle
const clock = new THREE.Clock();
const grey = new THREE.Color(0x6b6b78), tmp = new THREE.Color();
const ax = (...codes) => codes.some(c => keys.has(c));
let frame = 0, hudT = 0, currentRoom = null;
const PORTAL_ROOM = { name: 'Le Portail 2046', color: 0xc98bff, intro: "Au bout du temps : le futur que vous avez aperçu. Exposez-y vos propres souvenirs du futur." };

function update(dt, t) {
  const overlay = ui.anyOverlay() || !!warp || tunnel;

  // aspiration dans le portail
  if (warp) {
    warp.t += dt / 0.85;
    const k = Math.min(1, warp.t), e = k * k * (3 - 2 * k);
    camera.fov = 70 + 85 * e; camera.updateProjectionMatrix();
    player.z = warp.z0 - 4.5 * e; player.yaw = 0; player.pitch = 0;
    if (k >= 1) {
      warp = null; tunnel = true;
      const light = settings.theme === 'light';
      timeWarp({ from: 2026, to: 2028, duration: 1800, light })
        .then(() => playQuake({ calm: settings.calm }))
        .then(() => timeWarp({ from: 2031, to: 2046, duration: 3400, light })).then(() => {
        tunnel = false; camera.fov = 70; camera.updateProjectionMatrix(); tv.open();
      });
    }
  }
  // écrans muraux
  screenT += dt;
  if (screenT > 0.08) { screenT = 0; hallScreens.forEach(s => { drawHallScreen(s.ctx, s.w, s.h, t); s.tex.needsUpdate = true; }); }

  // déplacement
  if (warp) { /* géré plus haut */ }
  else if (tween) {
    tween.t += dt / tween.dur;
    const k = tween.t >= 1 ? 1 : tween.t < 0.5 ? 4 * tween.t ** 3 : 1 - (-2 * tween.t + 2) ** 3 / 2;
    player.x = THREE.MathUtils.lerp(tween.from.x, tween.to.x, k);
    player.z = THREE.MathUtils.lerp(tween.from.z, tween.to.z, k);
    player.yaw = tween.from.yaw + shortAngle(tween.from.yaw, tween.to.yaw) * k;
    player.pitch = THREE.MathUtils.lerp(tween.from.pitch, tween.to.pitch, k);
    if (tween.t >= 1) { const cb = tween.cb; tween = null; cb?.(); }
  } else if (started && !overlay) {
    const f = (ax('KeyW', 'ArrowUp', 'pad-f') ? 1 : 0) - (ax('KeyS', 'ArrowDown', 'pad-b') ? 1 : 0);
    const s = (ax('KeyD', 'pad-r') ? 1 : 0) - (ax('KeyA', 'pad-l') ? 1 : 0);
    const turn = (ax('ArrowLeft') ? 1 : 0) - (ax('ArrowRight') ? 1 : 0);
    player.yaw += turn * 1.9 * dt;
    if (f || s) {
      const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 14 : 7.5) * dt;
      const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
      let dx = -sin * f + cos * s, dz = -cos * f - sin * s;
      const len = Math.hypot(dx, dz); dx = dx / len * speed; dz = dz / len * speed;
      if (canStand(world, player.x + dx, player.z)) player.x += dx;
      if (canStand(world, player.x, player.z + dz)) player.z += dz;
      player.bob = (player.bob || 0) + dt * 9;
      document.getElementById('hint').hidden = true;
    }
  }
  const bob = settings.calm ? 0 : Math.sin(player.bob || 0) * 0.035;
  camera.position.set(player.x, 1.7 + bob, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

  // salle courante → bandeau d'entrée
  const inRoom = world.roomInfo.find(r => Math.abs(player.x - r.center.x) < 8 && Math.abs(player.z - r.center.z) < 10)
    || (player.z < -HALL.len + 14 ? PORTAL_ROOM : null);
  if (started && !tween && inRoom !== currentRoom) { currentRoom = inRoom; if (inRoom && !ui.isPanelOpen()) ui.roomBanner(inRoom); }

  // œuvre visée
  hovered = started && !overlay && !tween ? pick(new THREE.Vector2(0, 0)) : null;
  portalHover = !hovered && started && !overlay && !tween && pickPortal();
  if (hovered && !(ui.isPanelOpen() && ui.current() === hovered)) {
    prompt.hidden = false;
    prompt.textContent = `${isTouch ? 'Touchez' : 'E / clic'} · examiner « ${hovered.data.title} »`;
  } else if (portalHover) {
    prompt.hidden = false;
    prompt.textContent = `${isTouch ? 'Touchez' : 'E / clic'} · traverser le portail vers 2046`;
  } else prompt.hidden = true;
  // marcher dans le portail = voyager
  if (started && !overlay && !tween && player.z < -128.3 && Math.abs(player.x) < 2.2) travel();

  // souvenirs qui s'effacent
  const open = ui.isPanelOpen() ? ui.current() : null;
  world.exhibits.forEach(ex => {
    if (started && settings.fade && ex !== open) ex.memory = Math.max(0.12, ex.memory - dt * 0.88 / 240);
    const m = settings.fade ? ex.memory : 1;
    ex.glow.material.opacity = m;
    // téléviseur de l'œuvre : on ne redessine que les écrans proches (≈ 15 i/s, 6 i/s en mode calme)
    const d2 = (ex.base.x - player.x) ** 2 + (ex.base.z - player.z) ** 2;
    const near = d2 < 26 * 26 || !ex.drawn;
    if (near && t - (ex.lastDraw || -1) > (settings.calm ? 0.16 : 0.066)) {
      ex.lastDraw = t; ex.drawn = true;
      drawExhibit(ex.ctx, 512, 288, settings.calm ? t * 0.5 : t, ex.data, m, ex.color);
      ex.texture.needsUpdate = true;
    }
  });

  people.update(dt, settings.calm);

  // portail et cristaux
  world.portal.rotation.z += dt * (settings.calm ? 0.05 : 0.3);
  crystals.children.forEach((c, i) => {
    if (!settings.calm) c.userData.a += dt * 0.4;
    c.position.set(Math.cos(c.userData.a) * c.userData.r, Math.sin(c.userData.a) * c.userData.r * 0.6, 0.6);
    c.rotation.y += dt;
  });

  // poussière et gerbes
  if (!settings.calm) {
    const a = dustGeo.attributes.position;
    for (let i = 0; i < DUST; i++) { let y = a.getY(i) + dt * 0.12; if (y > 5.9) y = 0; a.setY(i, y); }
    a.needsUpdate = true;
  }
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i]; b.life -= dt;
    const a = b.pts.geometry.attributes.position;
    b.v.forEach((v, j) => { v.y -= dt * 2.2; a.setXYZ(j, a.getX(j) + v.x * dt, a.getY(j) + v.y * dt, a.getZ(j) + v.z * dt); });
    a.needsUpdate = true; b.pts.material.opacity = Math.max(0, b.life / 1.4);
    if (b.life <= 0) { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(i, 1); }
  }

  // HUD
  hudT += dt;
  if (hudT > 0.5) {
    hudT = 0;
    const avg = world.exhibits.reduce((a, e) => a + e.memory, 0) / world.exhibits.length;
    ui.updateHUD(settings.fade ? avg : 1, restored.size, world.exhibits.length);
  }
  if (++frame % 3 === 0) ui.drawMap(player);
}

let composer = null, bloomPass = null;
function onThemeChange() {
  const light = settings.theme === 'light';
  applyWorldTheme(world, scene, settings.theme);
  dust.material.color.set(light ? 0xb08a2e : 0xcfe0ff);
  dust.material.opacity = light ? 0.35 : 0.55;
  if (bloomPass) { bloomPass.strength = light ? 0.22 : 0.6; bloomPass.threshold = light ? 0.97 : 0.88; }
  if (renderer) renderer.toneMappingExposure = light ? 0.88 : 1.05;
  scene.environmentIntensity = light ? 0.4 : 0.28;
}
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  update(dt, clock.elapsedTime);
  if (settings.bloom && composer) composer.render(); else renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // reflets réalistes (marbre poli, laiton, verre) : environnement de studio généré, sans image externe
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.5, 0.88);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  themeReady = true; onThemeChange();
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
  });
  loop();
}

// Utile pour le débogage pendant la Nuit
window.__musee = { world, player, settings, HALL, travel, tv, people };

// le musée est prêt : on retire l'écran de chargement
document.getElementById('loader').classList.add('done');
setTimeout(() => document.getElementById('loader').remove(), 700);
