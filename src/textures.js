// Textures procédurales (canvas) : marbre, plâtre, bois, ombres douces. Aucune image externe. — Licence MIT.
import * as THREE from 'three';

// petit générateur pseudo-aléatoire déterministe : le musée est identique à chaque visite
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, repeat = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// veine de marbre : trajet bruité, plusieurs passes floues
function vein(x, r, w, h, tone) {
  let px = r() * w, py = r() * h, a = r() * Math.PI * 2;
  const pts = [[px, py]];
  for (let i = 0; i < 40; i++) { a += (r() - 0.5) * 0.7; px += Math.cos(a) * w / 26; py += Math.sin(a) * h / 26; pts.push([px, py]); }
  for (const [lw, al, blur] of [[7, 0.05, 4], [2.2, 0.16, 1], [0.8, 0.28, 0]]) {
    x.filter = blur ? `blur(${blur}px)` : 'none';
    x.strokeStyle = `rgba(${tone},${tone},${tone + 6},${al})`; x.lineWidth = lw;
    x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
  }
  x.filter = 'none';
}

// Dallage de marbre 2×2 dalles, damier très léger, joints fins. Retourne carte couleur + rugosité.
export function marbleTiles(repeat) {
  const S = 1024, T = S / 2, r = rng(7);
  const [c, x] = canvas(S);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const base = (i + j) % 2 ? 236 : 246;
    const g = x.createLinearGradient(i * T, j * T, i * T + T, j * T + T);
    g.addColorStop(0, `rgb(${base},${base - 2},${base - 5})`); g.addColorStop(1, `rgb(${base - 8},${base - 9},${base - 11})`);
    x.fillStyle = g; x.fillRect(i * T, j * T, T, T);
    x.save(); x.beginPath(); x.rect(i * T, j * T, T, T); x.clip();
    // nuages et veines
    for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(150,150,160,${0.02 + r() * 0.03})`; x.beginPath(); x.ellipse(i * T + r() * T, j * T + r() * T, 30 + r() * 90, 10 + r() * 40, r() * 3, 0, 7); x.fill(); }
    x.translate(i * T, j * T);
    for (let k = 0; k < 5; k++) vein(x, r, T, T, 105 + Math.floor(r() * 50));
    x.restore();
  }
  // joints
  x.fillStyle = 'rgba(70,66,62,.55)';
  for (const p of [0, T, S]) { x.fillRect(p - 1.5, 0, 3, S); x.fillRect(0, p - 1.5, S, 3); }
  const [rc, rx] = canvas(256);
  rx.fillStyle = '#4a4a4a'; rx.fillRect(0, 0, 256, 256); // dalles polies
  rx.fillStyle = '#fff'; for (const p of [0, 128, 256]) { rx.fillRect(p - 1.5, 0, 3, 256); rx.fillRect(0, p - 1.5, 256, 3); }
  return { map: toTex(c, repeat), roughnessMap: toTex(rc, repeat, false) };
}

// Plâtre / enduit mat légèrement nuagé
export function plaster(repeat) {
  const S = 512, r = rng(11);
  const [c, x] = canvas(S);
  x.fillStyle = 'rgb(244,243,240)'; x.fillRect(0, 0, S, S);
  for (let k = 0; k < 220; k++) {
    const v = 225 + Math.floor(r() * 30);
    x.fillStyle = `rgba(${v},${v},${v - 2},${0.05 + r() * 0.08})`;
    x.beginPath(); x.arc(r() * S, r() * S, 6 + r() * 60, 0, 7); x.fill();
  }
  const img = x.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(img, 0, 0);
  return toTex(c, repeat);
}

// Lames de bois (chêne) : veinage + joints décalés
export function wood(repeat, seed = 3) {
  const S = 512, r = rng(seed), rows = 8, rh = S / rows;
  const [c, x] = canvas(S);
  for (let j = 0; j < rows; j++) {
    let off = -r() * S;
    while (off < S) {
      const len = S * (0.45 + r() * 0.6), tone = r();
      const R = 170 + tone * 40, G = 122 + tone * 30, B = 76 + tone * 22;
      x.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`; x.fillRect(off, j * rh, len, rh);
      x.save(); x.beginPath(); x.rect(off, j * rh, len, rh); x.clip();
      for (let k = 0; k < 14; k++) {
        x.strokeStyle = `rgba(80,45,20,${0.06 + r() * 0.12})`; x.lineWidth = 0.6 + r() * 1.6;
        const y0 = j * rh + r() * rh, amp = 1 + r() * 3, f = 0.01 + r() * 0.03;
        x.beginPath(); for (let px = off; px < off + len; px += 6) x.lineTo(px, y0 + Math.sin(px * f + k) * amp); x.stroke();
      }
      x.restore();
      x.fillStyle = 'rgba(40,22,10,.55)'; x.fillRect(off, j * rh, 2, rh);
      off += len;
    }
    x.fillStyle = 'rgba(40,22,10,.5)'; x.fillRect(0, j * rh, S, 2);
  }
  return toTex(c, repeat);
}

// Ombre de contact douce (posée au sol sous les socles, bancs, personnes)
let blob;
export function blobShadow() {
  if (blob) return blob;
  const [c, x] = canvas(128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.5, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  blob = new THREE.CanvasTexture(c);
  return blob;
}

// Dégradé vertical pour les faisceaux de lumière des projecteurs
export function beamTex() {
  const [c, x] = canvas(4, 128);
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}
