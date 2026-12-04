// Les « téléviseurs » des œuvres : un reportage animé par réalisation, dessiné en canvas 2D. — Licence MIT.
// drawExhibit(ctx, w, h, t, ex, memory) : t en secondes, memory 0..1 (un souvenir qui s'efface perd ses couleurs et son signal).
import { SCENES, EXTRA, rng, lerp, clamp, ease, mix, sky, sun, stars, hills } from './footage.js';

const TAU = Math.PI * 2;
const font = (x, px, weight = 700, fam = 'Inter, system-ui, sans-serif') => { x.font = `${weight} ${px}px ${fam}`; };
function tag(x, text, px, py, color, size) {
  font(x, size); const tw = x.measureText(text).width;
  x.fillStyle = 'rgba(6,9,28,.75)'; x.beginPath(); x.roundRect(px - size * 0.5, py - size * 1.05, tw + size, size * 1.5, size * 0.35); x.fill();
  x.fillStyle = color; x.fillText(text, px, py);
}
const S = h => h / 288; // échelle : tout est dessiné pour 512×288 puis proportionné

// ======================= Intelligence artificielle
function alexnet(x, w, h, t, k) {
  x.fillStyle = '#0c1226'; x.fillRect(0, 0, w, h);
  const s = S(h), cols = 4, rows = 3, cw = 62 * s, ch = 52 * s, ox = 18 * s, oy = 28 * s;
  const kinds = ['chat', 'voiture', 'arbre', 'maison', 'chien', 'avion'];
  const focus = Math.floor(t * 1.2) % (cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, px = ox + c * (cw + 6 * s), py = oy + r * (ch + 8 * s), kind = kinds[(i * 5) % kinds.length];
    x.fillStyle = ['#2b3a67', '#3b2b55', '#24484a', '#4a3b24'][i % 4]; x.fillRect(px, py, cw, ch);
    const cx = px + cw / 2, cy = py + ch / 2;
    x.fillStyle = '#e8e2d6';
    if (kind === 'chat' || kind === 'chien') { x.beginPath(); x.arc(cx, cy + 4 * s, 13 * s, 0, TAU); x.fill(); x.beginPath(); x.moveTo(cx - 12 * s, cy - 2 * s); x.lineTo(cx - 8 * s, cy - 18 * s); x.lineTo(cx - 2 * s, cy - 6 * s); x.moveTo(cx + 12 * s, cy - 2 * s); x.lineTo(cx + 8 * s, cy - 18 * s); x.lineTo(cx + 2 * s, cy - 6 * s); x.fill(); }
    else if (kind === 'voiture') { x.fillRect(cx - 20 * s, cy - 4 * s, 40 * s, 12 * s); x.fillRect(cx - 10 * s, cy - 13 * s, 20 * s, 10 * s); x.fillStyle = '#111'; x.beginPath(); x.arc(cx - 11 * s, cy + 9 * s, 5 * s, 0, TAU); x.arc(cx + 11 * s, cy + 9 * s, 5 * s, 0, TAU); x.fill(); }
    else if (kind === 'arbre') { x.fillStyle = '#7a5230'; x.fillRect(cx - 3 * s, cy, 6 * s, 16 * s); x.fillStyle = '#6fd36f'; x.beginPath(); x.arc(cx, cy - 6 * s, 14 * s, 0, TAU); x.fill(); }
    else if (kind === 'maison') { x.fillRect(cx - 14 * s, cy - 4 * s, 28 * s, 20 * s); x.fillStyle = '#e05a4f'; x.beginPath(); x.moveTo(cx - 18 * s, cy - 4 * s); x.lineTo(cx, cy - 20 * s); x.lineTo(cx + 18 * s, cy - 4 * s); x.fill(); }
    else { x.save(); x.translate(cx, cy); x.rotate(-0.3); x.fillRect(-20 * s, -3 * s, 40 * s, 7 * s); x.fillRect(-4 * s, -16 * s, 8 * s, 32 * s); x.restore(); }
    if (i === focus) {
      x.strokeStyle = '#4fff9a'; x.lineWidth = 2.5 * s; x.strokeRect(px + 3 * s, py + 3 * s, cw - 6 * s, ch - 6 * s);
      tag(x, `${kind} ${90 + (i * 7) % 9} %`, px + 6 * s, py + ch + 2 * s, '#4fff9a', 10 * s);
    }
  }
  // couches du réseau
  const layers = [6, 8, 8, 5], lx = 310 * s;
  layers.forEach((n, L) => {
    for (let j = 0; j < n; j++) {
      const px = lx + L * 48 * s, py = h / 2 + (j - (n - 1) / 2) * 24 * s;
      if (L < layers.length - 1) {
        const m = layers[L + 1];
        for (let q = 0; q < m; q++) {
          const qy = h / 2 + (q - (m - 1) / 2) * 24 * s, on = Math.sin(t * 4 - L * 1.3 + j + q) > 0.75;
          x.strokeStyle = on ? 'rgba(79,255,154,.55)' : 'rgba(120,150,255,.12)'; x.lineWidth = s;
          x.beginPath(); x.moveTo(px, py); x.lineTo(px + 48 * s, qy); x.stroke();
        }
      }
      x.fillStyle = Math.sin(t * 4 - L * 1.3 + j) > 0.4 ? '#4fff9a' : '#4f8cff'; x.beginPath(); x.arc(px, py, 5 * s, 0, TAU); x.fill();
    }
  });
  tag(x, '1,2 million d\'images · ImageNet', 300 * s, 28 * s, '#cfe0ff', 11 * s);
}

function alphago(x, w, h, t, k) {
  x.fillStyle = '#1a1410'; x.fillRect(0, 0, w, h);
  const s = S(h), N = 13, size = 240 * s, ox = 30 * s, oy = (h - size) / 2, step = size / (N - 1);
  x.fillStyle = '#d9a95b'; x.fillRect(ox - 12 * s, oy - 12 * s, size + 24 * s, size + 24 * s);
  x.strokeStyle = '#5a3d1a'; x.lineWidth = s;
  for (let i = 0; i < N; i++) { x.beginPath(); x.moveTo(ox, oy + i * step); x.lineTo(ox + size, oy + i * step); x.moveTo(ox + i * step, oy); x.lineTo(ox + i * step, oy + size); x.stroke(); }
  const R = rng(37), moves = [];
  for (let i = 0; i < 70; i++) moves.push([Math.floor(R() * N), Math.floor(R() * N)]);
  const n = Math.floor(k * 60) + 1;
  moves.slice(0, n).forEach(([a, b], i) => {
    const px = ox + a * step, py = oy + b * step;
    x.fillStyle = i % 2 ? '#f4f1ea' : '#15151a';
    x.beginPath(); x.arc(px, py, step * 0.45, 0, TAU); x.fill();
    if (i === 36) { x.strokeStyle = '#ff3b6b'; x.lineWidth = 3 * s; x.beginPath(); x.arc(px, py, step * (0.7 + 0.15 * Math.sin(t * 6)), 0, TAU); x.stroke(); }
  });
  font(x, 22 * s, 800, '"Space Grotesk", system-ui'); x.fillStyle = '#fff'; x.fillText('AlphaGo', 300 * s, 70 * s);
  font(x, 54 * s, 800, '"Space Grotesk", system-ui'); x.fillStyle = '#ffd34d'; x.fillText(`${Math.min(4, Math.floor(k * 5.5))} – ${k > 0.6 ? 1 : 0}`, 300 * s, 132 * s);
  font(x, 18 * s, 700); x.fillStyle = '#fff'; x.fillText('Lee Sedol', 300 * s, 165 * s);
  if (n > 37) tag(x, 'Coup 37 : stupeur des experts', 300 * s, 215 * s, '#ff3b6b', 11 * s);
  tag(x, 'Séoul · mars 2016', 300 * s, 250 * s, '#e8d5b0', 10 * s);
}

function transformer(x, w, h, t, k) {
  x.fillStyle = '#0e0b24'; x.fillRect(0, 0, w, h);
  const s = S(h), words = ['Le', 'chat', 'dort', 'car', 'il', 'est', 'fatigué'];
  font(x, 17 * s, 700);
  const widths = words.map(wd => x.measureText(wd).width + 18 * s), total = widths.reduce((a, b) => a + b, 0) + 8 * s * (words.length - 1);
  let px = (w - total) / 2; const pos = [];
  words.forEach((wd, i) => { pos.push(px + widths[i] / 2); px += widths[i] + 8 * s; });
  const focus = Math.floor(t / 1.6) % words.length, base = h * 0.66;
  // arcs d'attention : la largeur du trait = le poids
  words.forEach((_, j) => {
    if (j === focus) return;
    const wgt = (focus === 4 && j === 1) ? 1 : 0.15 + 0.5 * Math.abs(Math.sin(focus * 3.1 + j * 1.7));
    const a = pos[focus], b = pos[j], mid = (a + b) / 2, hgt = Math.abs(b - a) * 0.55 + 20 * s;
    x.strokeStyle = `rgba(201,139,255,${0.25 + wgt * 0.7})`; x.lineWidth = (1 + wgt * 6) * s;
    x.beginPath(); x.moveTo(a, base - 16 * s); x.quadraticCurveTo(mid, base - 16 * s - hgt * (0.7 + 0.3 * Math.sin(t * 2)), b, base - 16 * s); x.stroke();
  });
  words.forEach((wd, i) => {
    const bw = widths[i];
    x.fillStyle = i === focus ? '#c98bff' : 'rgba(255,255,255,.1)'; x.beginPath(); x.roundRect(pos[i] - bw / 2, base - 14 * s, bw, 30 * s, 8 * s); x.fill();
    x.fillStyle = i === focus ? '#1a0b33' : '#fff'; x.textAlign = 'center'; x.fillText(wd, pos[i], base + 7 * s); x.textAlign = 'left';
  });
  tag(x, '« Attention Is All You Need »', 18 * s, 34 * s, '#e8d5ff', 13 * s);
  tag(x, focus === 4 ? '« il » → regarde surtout « chat »' : 'Chaque mot regarde tous les autres', 18 * s, 66 * s, '#c98bff', 10 * s);
}

function alphafold(x, w, h, t, k) {
  x.fillStyle = '#06121c'; x.fillRect(0, 0, w, h);
  const s = S(h), n = 46, R = rng(8), folded = [], f = ease(clamp(k * 1.4));
  let p = [0, 0, 0];
  for (let i = 0; i < n; i++) { // marche aléatoire compacte = protéine repliée
    const a = i * 0.6, b = i * 0.37;
    folded.push([Math.cos(a) * 40 + Math.sin(b * 2) * 22, (i - n / 2) * 2.2 + Math.sin(a * 1.3) * 26, Math.sin(a) * 40 + Math.cos(b) * 18]);
  }
  const rot = t * 0.5, cx = w * 0.58, cy = h * 0.52;
  const pts = folded.map(([fx, fy, fz], i) => {
    const lx = (i - n / 2) * 9, x3 = lerp(lx, fx, f), y3 = lerp(0, fy, f), z3 = lerp(0, fz, f);
    const X = x3 * Math.cos(rot) - z3 * Math.sin(rot), Z = x3 * Math.sin(rot) + z3 * Math.cos(rot);
    const sc = 1.7 * s * (260 / (260 + Z));
    return [cx + X * sc, cy + y3 * sc, Z, i];
  });
  x.lineWidth = 4 * s; x.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    x.strokeStyle = `hsl(${200 + i * 3},80%,${55 + pts[i][2] / 8}%)`;
    x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke();
  }
  [...pts].sort((a, b) => a[2] - b[2]).forEach(([px, py, z, i]) => { x.fillStyle = `hsl(${200 + i * 3},90%,${60 + z / 6}%)`; x.beginPath(); x.arc(px, py, 4.5 * s, 0, TAU); x.fill(); });
  tag(x, f < 0.95 ? 'Séquence → repliement…' : 'Structure 3D prédite ✔', 16 * s, 34 * s, '#7fe3ff', 12 * s);
  tag(x, '≈ 50 ans de défi · Nobel de chimie 2024', 16 * s, 64 * s, '#ffd34d', 10 * s);
}

function chatgpt(x, w, h, t, k) {
  x.fillStyle = '#0f1513'; x.fillRect(0, 0, w, h);
  const s = S(h);
  x.fillStyle = '#1c2622'; x.beginPath(); x.roundRect(60 * s, 18 * s, 392 * s, 252 * s, 12 * s); x.fill();
  const q = 'Explique la photosynthèse simplement', ans = 'Les plantes captent la lumière du soleil pour transformer l\'eau et le CO₂ en sucre… et rejettent de l\'oxygène !';
  font(x, 12 * s, 600);
  x.fillStyle = '#3a4a44'; x.beginPath(); x.roundRect(200 * s, 36 * s, 236 * s, 32 * s, 10 * s); x.fill();
  x.fillStyle = '#fff'; x.fillText(q, 210 * s, 57 * s);
  const shown = Math.floor(clamp((k - 0.1) * 1.6) * ans.length);
  const txt = ans.slice(0, shown) + (Math.sin(t * 8) > 0 ? '▍' : '');
  x.fillStyle = '#10a37f'; x.beginPath(); x.arc(86 * s, 96 * s, 11 * s, 0, TAU); x.fill();
  x.fillStyle = '#e7f5ef'; const words = txt.split(' '); let line = '', ly = 100 * s;
  for (const wd of words) { if (x.measureText(line + wd).width > 320 * s) { x.fillText(line, 106 * s, ly); line = ''; ly += 18 * s; } line += wd + ' '; }
  x.fillText(line, 106 * s, ly);
  x.fillStyle = '#26332e'; x.beginPath(); x.roundRect(76 * s, 226 * s, 360 * s, 30 * s, 15 * s); x.fill();
  x.fillStyle = 'rgba(255,255,255,.45)'; x.fillText('Envoyer un message…', 92 * s, 246 * s);
  tag(x, `Novembre 2022 · utilisateurs : ${Math.round(lerp(0, 100, ease(k)))} M+`, 66 * s, 200 * s, '#10e3a8', 10 * s);
}

// ======================= Exploration spatiale
function curiosity(x, w, h, t, k) {
  const s = S(h);
  sky(x, w, h, '#c9845a', '#f0c49a');
  sun(x, w * 0.8, h * 0.18, 10 * s, '#fff3dd');
  hills(x, w, h, h * 0.62, 12 * s, 0.01 / s, 1, '#a24b2a');
  hills(x, w, h, h * 0.76, 6 * s, 0.02 / s, 4, '#8a3b20');
  const groundY = h * 0.82, rx = w * 0.42 + Math.max(0, k - 0.72) * w * 0.9;
  const desc = ease(clamp(k / 0.5)), roverY = lerp(h * 0.12, groundY, desc);
  // traces de roues
  if (k > 0.72) { x.strokeStyle = 'rgba(70,25,10,.5)'; x.lineWidth = 3 * s; x.setLineDash([4 * s, 3 * s]); x.beginPath(); x.moveTo(w * 0.42, groundY + 3 * s); x.lineTo(rx, groundY + 3 * s); x.stroke(); x.setLineDash([]); }
  // grue volante
  if (k < 0.75) {
    const craneY = k < 0.55 ? roverY - 46 * s : roverY - 46 * s - (k - 0.55) * 900 * s, craneX = w * 0.42 + Math.max(0, k - 0.55) * 500 * s;
    if (k < 0.55) { x.strokeStyle = '#ddd'; x.lineWidth = s; x.beginPath(); x.moveTo(craneX - 12 * s, craneY + 8 * s); x.lineTo(rx - 12 * s, roverY - 18 * s); x.moveTo(craneX + 12 * s, craneY + 8 * s); x.lineTo(rx + 12 * s, roverY - 18 * s); x.stroke(); }
    x.fillStyle = '#d8d8dc'; x.fillRect(craneX - 26 * s, craneY - 6 * s, 52 * s, 14 * s);
    for (const e of [-1, 1]) { x.fillStyle = 'rgba(255,190,90,.8)'; x.beginPath(); x.moveTo(craneX + e * 22 * s, craneY + 8 * s); x.lineTo(craneX + e * 18 * s - 4 * s, craneY + 30 * s + Math.random() * 6 * s); x.lineTo(craneX + e * 26 * s, craneY + 8 * s); x.fill(); }
  }
  // rover
  x.save(); x.translate(rx, roverY);
  x.fillStyle = '#e8e6e0'; x.fillRect(-26 * s, -22 * s, 52 * s, 14 * s);
  x.fillRect(10 * s, -42 * s, 4 * s, 20 * s); x.fillRect(4 * s, -48 * s, 16 * s, 8 * s);
  x.fillStyle = '#2b2b33';
  for (const e of [-20, 0, 20]) { x.beginPath(); x.arc(e * s, -2 * s, 7 * s, 0, TAU); x.fill(); }
  x.restore();
  tag(x, 'Cratère Gale · août 2012', 14 * s, 30 * s, '#fff', 11 * s);
  if (k > 0.75) tag(x, 'Traces d\'un ancien lac !', 14 * s, 60 * s, '#7fe3ff', 10 * s);
}

function rosetta(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#02030a'; x.fillRect(0, 0, w, h); stars(x, w, h, 120, 14, t);
  // comète 67P (deux lobes)
  const cx = w * 0.55, cy = h * 0.66;
  x.save(); x.translate(cx, cy); x.rotate(Math.sin(t * 0.2) * 0.1);
  x.fillStyle = '#5e5b57'; x.beginPath(); x.ellipse(-40 * s, 10 * s, 70 * s, 44 * s, 0.2, 0, TAU); x.fill();
  x.fillStyle = '#6e6a65'; x.beginPath(); x.ellipse(52 * s, -26 * s, 46 * s, 34 * s, -0.3, 0, TAU); x.fill();
  x.fillStyle = 'rgba(0,0,0,.25)'; for (const [a, b, r] of [[-60, 20, 10], [-20, -5, 7], [50, -30, 8]]) { x.beginPath(); x.arc(a * s, b * s, r * s, 0, TAU); x.fill(); }
  x.restore();
  // jets de gaz
  x.strokeStyle = 'rgba(200,220,255,.25)'; x.lineWidth = 6 * s;
  for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(cx + (i - 1) * 40 * s, cy - 50 * s); x.lineTo(cx + (i - 1) * 60 * s, cy - 120 * s); x.stroke(); }
  // Rosetta
  const ry = h * 0.16; x.fillStyle = '#c9a84c'; x.fillRect(w * 0.2 - 8 * s, ry - 8 * s, 16 * s, 16 * s);
  x.fillStyle = '#2b4c9a'; x.fillRect(w * 0.2 - 70 * s, ry - 4 * s, 58 * s, 8 * s); x.fillRect(w * 0.2 + 12 * s, ry - 4 * s, 58 * s, 8 * s);
  // Philae : descente, rebond, immobilisation
  const land = [cx - 20 * s, cy - 48 * s];
  let px, py;
  if (k < 0.5) { const u = ease(k / 0.5); px = lerp(w * 0.2, land[0], u); py = lerp(ry + 10 * s, land[1], u); }
  else if (k < 0.75) { const u = (k - 0.5) / 0.25; px = land[0] + u * 40 * s; py = land[1] - Math.sin(u * Math.PI) * 40 * s; }
  else { px = land[0] + 40 * s; py = land[1] + 8 * s; }
  x.fillStyle = '#ececec'; x.fillRect(px - 7 * s, py - 6 * s, 14 * s, 10 * s);
  x.strokeStyle = '#ececec'; x.lineWidth = 1.5 * s; x.beginPath(); x.moveTo(px - 6 * s, py + 4 * s); x.lineTo(px - 10 * s, py + 11 * s); x.moveTo(px + 6 * s, py + 4 * s); x.lineTo(px + 10 * s, py + 11 * s); x.stroke();
  tag(x, '10 ans de voyage · comète 67P', 14 * s, 30 * s, '#fff', 11 * s);
  if (k > 0.5) tag(x, k < 0.75 ? 'Rebond !' : 'Philae transmet ses données', 14 * s, 60 * s, '#ffb347', 10 * s);
}

function falcon9(x, w, h, t, k) {
  const s = S(h);
  sky(x, w, h, '#0a1030', '#2a3466'); stars(x, w, h * 0.6, 60, 2, t, 0.6);
  x.fillStyle = '#1b1f2a'; x.fillRect(0, h * 0.86, w, h * 0.14);
  x.fillStyle = '#3a3f4f'; x.beginPath(); x.ellipse(w / 2, h * 0.87, 80 * s, 10 * s, 0, 0, TAU); x.fill();
  x.strokeStyle = '#ffd34d'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(w / 2 - 20 * s, h * 0.87 - 5 * s); x.lineTo(w / 2 + 20 * s, h * 0.87 + 5 * s); x.moveTo(w / 2 + 20 * s, h * 0.87 - 5 * s); x.lineTo(w / 2 - 20 * s, h * 0.87 + 5 * s); x.stroke();
  const u = clamp(k / 0.75), by = lerp(-60 * s, h * 0.87 - 4 * s, 1 - (1 - u) ** 2), bx = w / 2 + (1 - u) * 30 * s;
  const L = 120 * s;
  // flamme
  if (u < 1) { const fl = (24 + Math.random() * 10) * s * (1.4 - u); const g = x.createLinearGradient(0, by, 0, by + fl); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(bx - 7 * s, by); x.lineTo(bx, by + fl); x.lineTo(bx + 7 * s, by); x.fill(); }
  else { x.fillStyle = 'rgba(220,220,230,.35)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(bx + (i - 2.5) * 22 * s * (1 + (k - 0.75) * 3), h * 0.85, (10 + i % 3 * 6) * s * (1 + (k - 0.75) * 2), 0, TAU); x.fill(); } }
  x.fillStyle = '#f2f2f2'; x.fillRect(bx - 8 * s, by - L, 16 * s, L);
  x.fillStyle = '#1a1a1a'; x.fillRect(bx - 8 * s, by - L + 10 * s, 16 * s, 8 * s); x.fillRect(bx - 8 * s, by - 18 * s, 16 * s, 18 * s);
  x.fillStyle = '#888'; x.fillRect(bx - 14 * s, by - L + 4 * s, 6 * s, 6 * s); x.fillRect(bx + 8 * s, by - L + 4 * s, 6 * s, 6 * s);
  const legs = clamp((u - 0.7) * 4) * 18 * s;
  x.strokeStyle = '#1a1a1a'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(bx - 7 * s, by - 16 * s); x.lineTo(bx - 7 * s - legs, by); x.moveTo(bx + 7 * s, by - 16 * s); x.lineTo(bx + 7 * s + legs, by); x.stroke();
  tag(x, `Altitude : ${Math.max(0, Math.round((1 - u) * 6000))} m`, 14 * s, 30 * s, '#fff', 11 * s);
  if (k > 0.78) tag(x, 'Le premier étage est revenu ✔', 14 * s, 60 * s, '#7ddc5a', 10 * s);
}

function webb(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#03030c'; x.fillRect(0, 0, w, h); stars(x, w, h, 160, 21, t);
  const R = rng(5);
  for (let i = 0; i < 9; i++) { const gx = R() * w, gy = R() * h; x.fillStyle = `hsla(${20 + R() * 300},80%,70%,.35)`; x.beginPath(); x.ellipse(gx, gy, (6 + R() * 12) * s, (2 + R() * 4) * s, R() * 3, 0, TAU); x.fill(); }
  const cx = w * 0.5, cy = h * 0.55, open = ease(clamp(k * 1.4));
  // bouclier solaire (5 couches)
  for (let i = 4; i >= 0; i--) {
    x.fillStyle = `rgba(${200 - i * 15},${180 - i * 10},${230 - i * 5},${0.55 + i * 0.08})`;
    const sw = lerp(40, 190, open) * s - i * 6 * s, sh = lerp(20, 50, open) * s;
    x.beginPath(); x.moveTo(cx - sw, cy + 40 * s + i * 4 * s); x.lineTo(cx, cy + 40 * s - sh + i * 4 * s); x.lineTo(cx + sw, cy + 40 * s + i * 4 * s); x.lineTo(cx, cy + 40 * s + sh * 0.5 + i * 4 * s); x.fill();
  }
  // miroir : 18 hexagones dorés, ailes repliées qui se déploient
  const r = 13 * s, hexes = [];
  for (let q = -2; q <= 2; q++) for (let rr = -2; rr <= 2; rr++) { const d = Math.max(Math.abs(q), Math.abs(rr), Math.abs(q + rr)); if (d > 0 && d <= 2) hexes.push([q, rr]); }
  hexes.slice(0, 18).forEach(([q, rr]) => {
    let hx = cx + r * 1.75 * (q + rr / 2), hy = cy - 30 * s + r * 1.52 * rr;
    const wing = Math.abs(q + rr / 2) > 1.2;
    if (wing) hx = cx + (hx - cx) * lerp(0.4, 1, open);
    x.fillStyle = `hsl(45,90%,${50 + Math.sin(t * 2 + q + rr) * 8}%)`;
    x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; x.lineTo(hx + Math.cos(a) * r * 0.92, hy + Math.sin(a) * r * 0.92); } x.fill();
  });
  tag(x, 'Miroir doré de 6,5 m · 1,5 million de km', 14 * s, 30 * s, '#ffd34d', 11 * s);
  if (open > 0.98) tag(x, 'Premières images : galaxies très anciennes', 14 * s, 60 * s, '#c9b8ff', 10 * s);
}

function artemis(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#02030a'; x.fillRect(0, 0, w, h); stars(x, w, h, 140, 33, t);
  const E = [w * 0.2, h * 0.55], M = [w * 0.82, h * 0.45];
  const eg = x.createRadialGradient(E[0] - 10 * s, E[1] - 10 * s, 4 * s, E[0], E[1], 46 * s); eg.addColorStop(0, '#9fd3ff'); eg.addColorStop(1, '#1c4c9c');
  x.fillStyle = eg; x.beginPath(); x.arc(E[0], E[1], 46 * s, 0, TAU); x.fill();
  x.fillStyle = '#c9c7c0'; x.beginPath(); x.arc(M[0], M[1], 22 * s, 0, TAU); x.fill();
  // trajectoire en « 8 » autour de la Lune
  const path = u => {
    if (u < 0.45) { const v = u / 0.45; return [lerp(E[0] + 50 * s, M[0] - 30 * s, v), lerp(E[1] - 20 * s, M[1] - 40 * s, v) - Math.sin(v * Math.PI) * 40 * s]; }
    if (u < 0.6) { const v = (u - 0.45) / 0.15, a = -Math.PI / 2 + v * Math.PI * 1.4; return [M[0] + Math.cos(a) * 40 * s, M[1] + Math.sin(a) * 40 * s]; }
    const v = (u - 0.6) / 0.4; return [lerp(M[0] - 10 * s, E[0] + 30 * s, v), lerp(M[1] + 40 * s, E[1] + 40 * s, v) + Math.sin(v * Math.PI) * 40 * s];
  };
  x.strokeStyle = 'rgba(255,179,71,.7)'; x.lineWidth = 2 * s; x.setLineDash([5 * s, 4 * s]); x.beginPath();
  for (let u = 0; u <= k; u += 0.01) { const [px, py] = path(u); u === 0 ? x.moveTo(px, py) : x.lineTo(px, py); }
  x.stroke(); x.setLineDash([]);
  const [ox, oy] = path(k);
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ox, oy - 6 * s); x.lineTo(ox + 6 * s, oy + 5 * s); x.lineTo(ox - 6 * s, oy + 5 * s); x.fill();
  tag(x, `Orion · jour ${Math.min(10, 1 + Math.floor(k * 10))} / 10`, 14 * s, 30 * s, '#ffb347', 11 * s);
  tag(x, '4 astronautes · 1er vol habité au-delà de l\'orbite basse depuis 1972', 14 * s, h - 50 * s, '#fff', 9 * s);
}

// ======================= Médecine et santé
function ips(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#1a0d1c'; x.fillRect(0, 0, w, h);
  const cy = h * 0.52, u = clamp(k * 1.6);
  // cellule adulte (peau) qui s'arrondit et brille
  const cx = w * 0.22, r = lerp(30, 34, u) * s;
  const g = x.createRadialGradient(cx, cy, 2 * s, cx, cy, r * 1.8); g.addColorStop(0, `rgba(255,140,200,${0.2 + u * 0.5})`); g.addColorStop(1, 'rgba(255,140,200,0)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * 1.8, 0, TAU); x.fill();
  x.fillStyle = mix([200, 150, 120], [255, 120, 180], u); x.beginPath(); x.ellipse(cx, cy, r * lerp(1.7, 1, u), r * lerp(0.55, 1, u), 0.3 * (1 - u), 0, TAU); x.fill();
  x.fillStyle = '#5a1f4a'; x.beginPath(); x.arc(cx, cy, r * 0.35, 0, TAU); x.fill();
  tag(x, u < 1 ? 'Cellule de peau adulte → reprogrammation' : 'Cellule souche pluripotente', cx - 60 * s, cy + 70 * s, '#ffb0d8', 9 * s);
  // trois destins
  const dests = [['Cœur', '#ff5c6b', -70], ['Neurone', '#ffd34d', 0], ['Foie', '#c98b5a', 70]];
  dests.forEach(([name, col, dy], i) => {
    const v = clamp((k - 0.45 - i * 0.12) * 4); if (v <= 0) return;
    const tx = w * 0.72, ty = cy + dy * s;
    x.strokeStyle = col; x.globalAlpha = v; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(cx + 40 * s, cy); x.quadraticCurveTo(w * 0.5, ty, tx - 30 * s, ty); x.stroke();
    x.fillStyle = col;
    if (i === 0) { x.beginPath(); x.moveTo(tx, ty + 14 * s); x.bezierCurveTo(tx - 26 * s, ty - 4 * s, tx - 10 * s, ty - 22 * s, tx, ty - 8 * s); x.bezierCurveTo(tx + 10 * s, ty - 22 * s, tx + 26 * s, ty - 4 * s, tx, ty + 14 * s); x.fill(); }
    else if (i === 1) { x.beginPath(); x.arc(tx, ty, 9 * s, 0, TAU); x.fill(); x.strokeStyle = col; for (let a = 0; a < 6; a++) { x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + Math.cos(a) * 22 * s, ty + Math.sin(a) * 22 * s); x.stroke(); } }
    else { x.beginPath(); x.ellipse(tx, ty, 22 * s, 13 * s, 0.3, 0, TAU); x.fill(); }
    font(x, 11 * s, 700); x.fillStyle = '#fff'; x.fillText(name, tx + 30 * s, ty + 4 * s);
    x.globalAlpha = 1;
  });
  tag(x, 'Yamanaka · Nobel de médecine 2012', 14 * s, 30 * s, '#fff', 11 * s);
}

function crispr(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#0b1420'; x.fillRect(0, 0, w, h);
  const cy = h * 0.55, amp = 26 * s, target = w * 0.55, cut = k > 0.45, repaired = k > 0.75;
  const colors = ['#4f8cff', '#ff5c8a', '#ffd34d', '#7ddc5a'];
  for (let px = 0; px < w; px += 9 * s) {
    const ph = px * 0.04 / s + t * 1.5, y1 = cy + Math.sin(ph) * amp, y2 = cy - Math.sin(ph) * amp;
    const inGap = cut && !repaired && Math.abs(px - target) < 14 * s;
    if (inGap) continue;
    const hot = Math.abs(px - target) < 24 * s;
    x.strokeStyle = hot && repaired ? '#7ddc5a' : colors[Math.floor(px / (9 * s)) % 4]; x.lineWidth = 2 * s;
    x.beginPath(); x.moveTo(px, y1); x.lineTo(px, y2); x.stroke();
    x.fillStyle = '#cfe0ff'; x.beginPath(); x.arc(px, y1, 3 * s, 0, TAU); x.arc(px, y2, 3 * s, 0, TAU); x.fill();
  }
  // Cas9 + ARN guide
  const cx = lerp(-40 * s, target, ease(clamp(k / 0.42)));
  x.fillStyle = 'rgba(201,139,255,.75)'; x.beginPath(); x.ellipse(cx, cy, 34 * s, 42 * s, 0, 0, TAU); x.fill();
  x.strokeStyle = '#ffd34d'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(cx - 20 * s, cy - 30 * s); for (let i = 0; i < 6; i++) x.lineTo(cx - 20 * s + i * 8 * s, cy - 30 * s + (i % 2) * 6 * s); x.stroke();
  if (k > 0.38 && k < 0.6) { // ciseaux
    const o = Math.abs(Math.sin(t * 10)) * 0.5;
    x.save(); x.translate(target, cy - 62 * s); x.strokeStyle = '#fff'; x.lineWidth = 3 * s;
    for (const e of [-1, 1]) { x.save(); x.rotate(e * o); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 26 * s); x.stroke(); x.beginPath(); x.arc(0, -6 * s, 5 * s, 0, TAU); x.stroke(); x.restore(); }
    x.restore();
  }
  tag(x, repaired ? 'Gène corrigé ✔' : cut ? 'Coupe précise de l\'ADN' : 'L\'ARN guide cherche sa cible…', 14 * s, 30 * s, repaired ? '#7ddc5a' : '#fff', 11 * s);
  tag(x, 'Doudna & Charpentier · Nobel de chimie 2020', 14 * s, h - 50 * s, '#c98bff', 9 * s);
}

function arnm(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#140a14'; x.fillRect(0, 0, w, h);
  const cx = w * 0.45, cy = h * 0.55, R = 110 * s;
  x.fillStyle = 'rgba(255,92,138,.12)'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(255,92,138,.6)'; x.lineWidth = 3 * s; x.stroke();
  // brin d'ARNm qui entre
  const enter = ease(clamp(k / 0.3));
  x.strokeStyle = '#ffd34d'; x.lineWidth = 3 * s; x.beginPath();
  for (let i = 0; i <= 40; i++) { const px = lerp(-60 * s, cx - 60 * s, enter) + i * 3 * s, py = cy + Math.sin(i * 0.6 + t * 3) * 6 * s; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
  // ribosome qui lit et produit des protéines « spike »
  if (k > 0.3) {
    const rx = cx - 60 * s + ((t * 30 * s) % (120 * s));
    x.fillStyle = '#9fd3ff'; x.beginPath(); x.ellipse(rx, cy - 8 * s, 16 * s, 10 * s, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(rx, cy + 8 * s, 20 * s, 11 * s, 0, 0, TAU); x.fill();
    const n = Math.floor((k - 0.3) * 20);
    for (let i = 0; i < n; i++) {
      const a = i * 0.9, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      x.fillStyle = '#ff5c8a'; x.beginPath(); x.arc(px, py, 6 * s, 0, TAU); x.fill();
      for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(px + Math.cos(a + j - 1) * 8 * s, py + Math.sin(a + j - 1) * 8 * s, 2.5 * s, 0, TAU); x.fill(); }
    }
  }
  // anticorps (Y)
  if (k > 0.65) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + t * 0.3, d = R + lerp(80, 16, ease((k - 0.65) * 3)) * s, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      x.save(); x.translate(px, py); x.rotate(a - Math.PI / 2); x.strokeStyle = '#7ddc5a'; x.lineWidth = 3 * s;
      x.beginPath(); x.moveTo(0, 14 * s); x.lineTo(0, 0); x.lineTo(-8 * s, -10 * s); x.moveTo(0, 0); x.lineTo(8 * s, -10 * s); x.stroke(); x.restore();
    }
  }
  tag(x, k < 0.3 ? 'L\'ARNm entre dans la cellule' : k < 0.65 ? 'La cellule fabrique la protéine du virus' : 'Le système immunitaire apprend ✔', 14 * s, 30 * s, '#fff', 11 * s);
  tag(x, 'Moins d\'un an après le séquençage', w * 0.66, h - 50 * s, '#ffd34d', 9 * s);
}

function casgevy(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#2a0508'; x.fillRect(0, 0, w, h);
  const g = x.createLinearGradient(0, h * 0.2, 0, h * 0.85); g.addColorStop(0, '#5a0d14'); g.addColorStop(0.5, '#8a1a22'); g.addColorStop(1, '#5a0d14');
  x.fillStyle = g; x.fillRect(0, h * 0.2, w, h * 0.65);
  const R = rng(4);
  for (let i = 0; i < 26; i++) {
    const sp = 20 + R() * 30, px = ((R() * w + t * sp * s) % (w + 60 * s)) - 30 * s, py = h * (0.28 + R() * 0.5), sick = R() > ease(k * 1.2);
    x.save(); x.translate(px, py); x.rotate(Math.sin(t + i) * 0.4);
    if (sick) { x.fillStyle = '#b8323a'; x.beginPath(); x.arc(0, 0, 14 * s, 0.3, Math.PI - 0.3); x.arc(0, -8 * s, 12 * s, Math.PI - 0.5, 0.5, true); x.fill(); }
    else { x.fillStyle = '#e0414a'; x.beginPath(); x.arc(0, 0, 13 * s, 0, TAU); x.fill(); x.fillStyle = '#b8282f'; x.beginPath(); x.arc(0, 0, 6 * s, 0, TAU); x.fill(); }
    x.restore();
  }
  tag(x, `Globules sains : ${Math.round(lerp(20, 100, ease(k * 1.2)))} %`, 14 * s, 30 * s, '#fff', 11 * s);
  tag(x, 'Casgevy · 1re thérapie CRISPR · drépanocytose', 14 * s, h - 50 * s, '#ffb0b8', 9 * s);
}

function lenacapavir(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h);
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], cw = 34 * s, ox = 50 * s, oy = 62 * s;
  font(x, 10 * s, 700);
  months.forEach((m, i) => {
    const px = ox + i * cw;
    x.fillStyle = '#50567a'; x.fillText(m, px + 12 * s, oy - 8 * s);
    for (let d = 0; d < 15; d++) {
      const py = oy + d * 11 * s, gone = (i * 15 + d) / 180 < ease(k * 1.3);
      x.fillStyle = gone ? 'rgba(80,86,122,.12)' : '#9aa1c7'; x.beginPath(); x.arc(px + 15 * s, py, 3.2 * s, 0, TAU); x.fill();
    }
    if (i === 0 || i === 6) {
      const glow = 0.6 + 0.4 * Math.sin(t * 3);
      x.fillStyle = `rgba(255,92,138,${glow})`; x.beginPath(); x.roundRect(px + 2 * s, oy + 168 * s, 26 * s, 26 * s, 6 * s); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(px + 8 * s, oy + 188 * s); x.lineTo(px + 22 * s, oy + 174 * s); x.stroke();
    }
  });
  font(x, 15 * s, 800, '"Space Grotesk", system-ui'); x.fillStyle = '#161a2e'; x.fillText('Comprimé chaque jour  →  2 injections par an', ox, 30 * s);
  tag(x, 'Efficace à près de 100 % dans les essais', w * 0.52, h - 50 * s, '#ff8fb0', 9 * s);
}

// ======================= Environnement et planète
function paris(x, w, h, t, k) {
  const s = S(h);
  sky(x, w, h, '#0b1a3a', '#173068');
  const cx = w * 0.38, cy = h * 0.55, R = 96 * s;
  const g = x.createRadialGradient(cx - 30 * s, cy - 30 * s, 10 * s, cx, cy, R); g.addColorStop(0, '#5fa8ff'); g.addColorStop(1, '#123a7a');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
  const n = 195, signed = Math.floor(ease(k * 1.2) * n);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963 + t * 0.3, z = Math.sin(th) * r;
    if (z < 0) continue;
    x.fillStyle = i < signed ? '#7ddc5a' : 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(cx + Math.cos(th) * r * R, cy - y * R, (i < signed ? 2.6 : 1.6) * s, 0, TAU); x.fill();
  }
  // thermomètre plafonné à 1,5 °C
  const tx = w * 0.78, top = h * 0.18, bot = h * 0.82, lvl = lerp(0.9, 0.5, ease(k));
  x.fillStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.roundRect(tx - 10 * s, top, 20 * s, bot - top, 10 * s); x.fill();
  x.fillStyle = mix([255, 80, 80], [255, 200, 80], k); x.beginPath(); x.roundRect(tx - 6 * s, lerp(bot, top, lvl), 12 * s, (bot - top) * lvl, 6 * s); x.fill();
  const l15 = lerp(bot, top, 0.5);
  x.strokeStyle = '#7ddc5a'; x.setLineDash([4 * s, 3 * s]); x.lineWidth = 2 * s; x.beginPath(); x.moveTo(tx - 24 * s, l15); x.lineTo(tx + 24 * s, l15); x.stroke(); x.setLineDash([]);
  font(x, 12 * s, 800); x.fillStyle = '#7ddc5a'; x.fillText('1,5 °C', tx + 26 * s, l15 + 4 * s);
  tag(x, `COP21 · pays engagés : ${signed} / 195`, 14 * s, 30 * s, '#fff', 11 * s);
}

function kigali(x, w, h, t, k) {
  const s = S(h);
  sky(x, w, h, mix([150, 120, 110], [90, 160, 230], k), mix([220, 190, 160], [210, 235, 250], k));
  // couche d'ozone protectrice
  x.strokeStyle = `rgba(120,200,255,${0.3 + k * 0.5})`; x.lineWidth = 10 * s; x.beginPath(); x.arc(w / 2, h * 2.2, h * 2, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
  // climatiseur + frigo
  x.fillStyle = '#e8e8ec'; x.fillRect(40 * s, h * 0.55, 80 * s, 46 * s); x.fillRect(150 * s, h * 0.42, 52 * s, 110 * s);
  x.strokeStyle = '#9aa'; x.lineWidth = 2 * s; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(48 * s, h * 0.58 + i * 8 * s); x.lineTo(112 * s, h * 0.58 + i * 8 * s); x.stroke(); }
  x.fillStyle = '#ccd'; x.fillRect(196 * s, h * 0.47, 3 * s, 18 * s);
  x.fillStyle = '#5a5f6e'; x.fillRect(0, h * 0.86, w, h * 0.14);
  // nuages de HFC qui diminuent
  const R = rng(2), amount = 1 - ease(k * 1.2);
  for (let i = 0; i < 14; i++) {
    const life = (t * 0.25 + R()) % 1, px = (80 + R() * 120) * s + life * 160 * s, py = h * 0.5 - life * h * 0.4;
    x.fillStyle = `rgba(255,140,60,${0.45 * amount * (1 - life)})`; x.beginPath(); x.arc(px, py, (10 + life * 24) * s, 0, TAU); x.fill();
  }
  tag(x, `HFC émis : ${Math.round(amount * 100)} %`, 14 * s, 30 * s, '#fff', 11 * s);
  tag(x, 'Jusqu\'à ≈ 0,4 °C de réchauffement évité', w * 0.5, h * 0.78, '#7ddc5a', 10 * s);
}

function biodiversite(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#0d2a1f'; x.fillRect(0, 0, w, h);
  const cell = 15 * s, R = rng(12), pct = Math.round(lerp(17, 30, ease(k)));
  let total = 0; const cells = [];
  for (let gy = 1; gy < h / cell - 1; gy++) for (let gx = 1; gx < w / cell - 1; gx++) {
    const px = gx * cell + (gy % 2) * cell / 2, py = gy * cell;
    const land = Math.sin(px * 0.018 / s) + Math.cos(py * 0.03 / s) + Math.sin((px + py) * 0.011 / s) > 0.3;
    cells.push([px, py, land, R()]); total++;
  }
  cells.forEach(([px, py, land, r]) => {
    const prot = r < pct / 100;
    x.fillStyle = prot ? (land ? '#7ddc5a' : '#2ad4c9') : (land ? '#3f5a3a' : '#16384a');
    x.globalAlpha = prot ? 0.75 + 0.25 * Math.sin(t * 2 + px) : 0.8;
    x.beginPath(); x.arc(px, py, cell * 0.38, 0, TAU); x.fill();
  });
  x.globalAlpha = 1;
  // un papillon
  const bx = w * 0.5 + Math.sin(t * 0.7) * 120 * s, by = h * 0.5 + Math.sin(t * 1.3) * 50 * s, f = Math.abs(Math.sin(t * 9));
  x.fillStyle = '#ffd34d'; x.beginPath(); x.ellipse(bx - 6 * s, by, 7 * s * f + 1, 9 * s, 0.4, 0, TAU); x.ellipse(bx + 6 * s, by, 7 * s * f + 1, 9 * s, -0.4, 0, TAU); x.fill();
  tag(x, `Terres et mers protégées : ${pct} % → objectif 30 % en 2030`, 14 * s, 30 * s, '#fff', 11 * s);
  tag(x, 'Kunming-Montréal · décembre 2022', 14 * s, h - 50 * s, '#7ddc5a', 9 * s);
}

function hautemer(x, w, h, t, k) {
  const s = S(h);
  const g = x.createRadialGradient(w / 2, h / 2, 10 * s, w / 2, h / 2, w * 0.6); g.addColorStop(0, '#0b3a6a'); g.addColorStop(1, '#06203c');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // eaux nationales (bords) vs haute mer (centre)
  x.fillStyle = 'rgba(80,170,220,.35)'; x.fillRect(0, 0, w, 26 * s); x.fillRect(0, h - 26 * s, w, 26 * s); x.fillRect(0, 0, 26 * s, h); x.fillRect(w - 26 * s, 0, 26 * s, h);
  x.fillStyle = '#c9b48a'; x.fillRect(0, 0, w, 8 * s); x.fillRect(0, h - 8 * s, w, 8 * s);
  // vagues
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = s;
  for (let i = 0; i < 14; i++) { x.beginPath(); for (let px = 0; px < w; px += 10) x.lineTo(px, i * 22 * s + Math.sin(px * 0.03 + t + i) * 3 * s); x.stroke(); }
  // aires marines protégées qui apparaissent
  const zones = [[0.3, 0.4, 40], [0.62, 0.62, 52], [0.75, 0.3, 34], [0.45, 0.72, 30]];
  zones.forEach(([zx, zy, r], i) => {
    const v = clamp((k - i * 0.18) * 4); if (v <= 0) return;
    x.strokeStyle = `rgba(125,220,90,${v})`; x.setLineDash([6 * s, 4 * s]); x.lineWidth = 2.5 * s;
    x.beginPath(); x.arc(w * zx, h * zy, r * s * v, 0, TAU); x.stroke(); x.setLineDash([]);
    x.fillStyle = `rgba(125,220,90,${0.12 * v})`; x.fill();
  });
  // baleine
  const wx = (t * 18 * s) % (w + 120 * s) - 60 * s, wy = h * 0.5 + Math.sin(t * 0.8) * 20 * s;
  x.fillStyle = '#7aa6c8'; x.beginPath(); x.ellipse(wx, wy, 34 * s, 11 * s, 0, 0, TAU); x.fill();
  x.beginPath(); x.moveTo(wx - 30 * s, wy); x.lineTo(wx - 48 * s, wy - 10 * s + Math.sin(t * 3) * 4 * s); x.lineTo(wx - 48 * s, wy + 10 * s + Math.sin(t * 3) * 4 * s); x.fill();
  tag(x, 'Haute mer : ≈ 2/3 de l\'océan', 36 * s, 50 * s, '#fff', 11 * s);
  tag(x, 'Traité de l\'ONU · en vigueur le 17 janvier 2026', 36 * s, h - 50 * s, '#7ddc5a', 9 * s);
}

function renouvelables(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#0f1424'; x.fillRect(0, 0, w, h);
  const u = ease(clamp(k * 1.2)), year = Math.round(lerp(2015, 2025, u));
  const ren = lerp(23, 34.3, u), coal = lerp(39, 33.1, u), max = 45;
  const bars = [['Renouvelables', ren, '#7ddc5a'], ['Charbon', coal, '#6b6f7e']].sort((a, b) => b[1] - a[1]);
  bars.forEach(([name, v, col], i) => {
    const by = 90 * s + i * 70 * s, bw = (v / max) * 330 * s;
    x.fillStyle = col; x.beginPath(); x.roundRect(120 * s, by, bw, 44 * s, 8 * s); x.fill();
    font(x, 13 * s, 700); x.fillStyle = '#fff'; x.fillText(name, 16 * s, by + 27 * s);
    font(x, 16 * s, 800, '"Space Grotesk", system-ui'); x.fillText(v.toFixed(1).replace('.', ',') + ' %', 128 * s + bw, by + 28 * s);
  });
  font(x, 44 * s, 800, '"Space Grotesk", system-ui'); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillText(String(year), w - 140 * s, h - 30 * s);
  if (ren > coal) tag(x, 'Première fois : les renouvelables devant le charbon !', 16 * s, 56 * s, '#ffd34d', 10 * s);
  sun(x, w - 40 * s, 40 * s, 10 * s, '#ffe27a');
  tag(x, 'Part de l\'électricité mondiale · source : Ember', 16 * s, h - 50 * s, '#9aa1c7', 9 * s);
}

// ======================= Nuit de l'Info & futur
function cockpit(x, w, h, t, k) {
  const s = S(h);
  sky(x, w, h, '#f6a35a', '#ffe0a8'); sun(x, w * 0.75, h * 0.2, 16 * s, '#fff6d8');
  hills(x, w, h, h * 0.6, 22 * s, 0.008 / s, t * 0.05, '#e07a3a');
  hills(x, w, h, h * 0.74, 16 * s, 0.012 / s, 2, '#c4602a');
  // explorateur avec sa tablette
  const ex = w * 0.3 + Math.sin(t * 0.3) * 20 * s, ey = h * 0.8;
  x.fillStyle = '#2b1e14'; x.beginPath(); x.arc(ex, ey - 52 * s, 7 * s, 0, TAU); x.fill(); x.fillRect(ex - 6 * s, ey - 44 * s, 12 * s, 26 * s);
  x.strokeStyle = '#2b1e14'; x.lineWidth = 4 * s; x.beginPath(); x.moveTo(ex - 3 * s, ey - 18 * s); x.lineTo(ex - 6 * s + Math.sin(t * 3) * 3 * s, ey); x.moveTo(ex + 3 * s, ey - 18 * s); x.lineTo(ex + 6 * s - Math.sin(t * 3) * 3 * s, ey); x.stroke();
  x.fillStyle = '#4fe3ff'; x.fillRect(ex + 6 * s, ey - 38 * s, 10 * s, 7 * s);
  // tableau de bord
  x.fillStyle = 'rgba(6,12,30,.78)'; x.beginPath(); x.roundRect(w * 0.55, h * 0.3, w * 0.4, h * 0.5, 10 * s); x.fill();
  font(x, 10 * s, 700); x.fillStyle = '#4fe3ff';
  x.fillText(`T° ${Math.round(41 + Math.sin(t * 0.2) * 2)} °C`, w * 0.58, h * 0.38);
  x.fillText(`GPS 24°45'S 15°17'E`, w * 0.58, h * 0.46);
  x.fillText('Eau : 3,2 L', w * 0.58, h * 0.54);
  x.strokeStyle = '#ff5c8a'; x.lineWidth = 2 * s; x.beginPath();
  for (let i = 0; i < 60; i++) { const px = w * 0.58 + i * 2.6 * s, ph = (i + t * 20) % 20; const py = h * 0.68 - (ph > 9 && ph < 11 ? (ph < 10 ? 18 : -8) : 0) * s; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
  tag(x, 'Désert du Namib · sujet 2018', 14 * s, 30 * s, '#fff', 11 * s);
}

function coeur3d(x, w, h, t, k) {
  const s = S(h);
  x.fillStyle = '#10081c'; x.fillRect(0, 0, w, h);
  const cx = w * 0.5, cy = h * 0.58, sc = 80 * s, top = cy - sc, bot = cy + sc * 0.95, lvl = lerp(bot, top, ease(clamp(k / 0.75)));
  const beat = k > 0.8 ? 1 + Math.max(0, Math.sin(t * 7)) * 0.06 : 1;
  const heart = () => { x.beginPath(); x.moveTo(cx, cy + sc * 0.9); x.bezierCurveTo(cx - sc * 1.3, cy, cx - sc * 0.7, cy - sc * 1.1, cx, cy - sc * 0.45); x.bezierCurveTo(cx + sc * 0.7, cy - sc * 1.1, cx + sc * 1.3, cy, cx, cy + sc * 0.9); };
  x.save(); x.translate(cx, cy); x.scale(beat, beat); x.translate(-cx, -cy);
  heart(); x.strokeStyle = 'rgba(255,92,138,.25)'; x.setLineDash([4 * s, 4 * s]); x.lineWidth = 2 * s; x.stroke(); x.setLineDash([]);
  x.save(); heart(); x.clip();
  const g = x.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#ff7aa0'); g.addColorStop(1, '#b0183f');
  x.fillStyle = g; x.fillRect(cx - sc * 1.4, lvl, sc * 2.8, bot - lvl);
  x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = s; for (let y = bot; y > lvl; y -= 5 * s) { x.beginPath(); x.moveTo(cx - sc * 1.4, y); x.lineTo(cx + sc * 1.4, y); x.stroke(); }
  x.restore(); x.restore();
  // buse d'impression
  if (k < 0.78) {
    const nx = cx + Math.sin(t * 5) * sc * 0.9;
    x.fillStyle = '#c8ccd8'; x.fillRect(nx - 10 * s, lvl - 34 * s, 20 * s, 24 * s); x.beginPath(); x.moveTo(nx - 6 * s, lvl - 10 * s); x.lineTo(nx, lvl - 2 * s); x.lineTo(nx + 6 * s, lvl - 10 * s); x.fill();
    x.fillStyle = '#ff5c8a'; x.beginPath(); x.arc(nx, lvl, 3 * s, 0, TAU); x.fill();
    x.fillStyle = '#8a8fa0'; x.fillRect(cx - sc * 1.5, lvl - 38 * s, sc * 3, 4 * s);
  }
  tag(x, k < 0.8 ? `Impression : ${Math.round(ease(clamp(k / 0.75)) * 100)} %` : 'Le cœur bat ✔', 14 * s, 30 * s, '#ff8fb0', 11 * s);
  tag(x, 'Souvenir du futur · 2034', 14 * s, h - 50 * s, '#c98bff', 9 * s);
}

function musee(x, w, h, t, k) {
  const s = S(h);
  sky(x, w, h, '#1a1036', '#4a2a6a'); stars(x, w, h * 0.5, 80, 46, t);
  x.fillStyle = '#e8e2d6'; x.fillRect(w * 0.2, h * 0.3, w * 0.6, h * 0.5);
  x.beginPath(); x.moveTo(w * 0.16, h * 0.3); x.lineTo(w * 0.5, h * 0.1); x.lineTo(w * 0.84, h * 0.3); x.fill();
  for (let i = 0; i < 6; i++) { x.fillStyle = '#cfc6b6'; x.fillRect(w * (0.24 + i * 0.1), h * 0.34, 10 * s, h * 0.42); }
  const p = 0.8 + 0.2 * Math.sin(t * 3);
  x.strokeStyle = `rgba(201,139,255,${p})`; x.lineWidth = 6 * s; x.beginPath(); x.arc(w * 0.5, h * 0.58, 34 * s, 0, TAU); x.stroke();
  x.fillStyle = `rgba(143,107,255,${0.4 * p})`; x.fill();
  x.fillStyle = '#2b2240'; x.fillRect(0, h * 0.8, w, h * 0.2);
  for (let i = 0; i < 8; i++) { const px = ((t * 14 + i * 70) * s) % w, py = h * 0.86; x.fillStyle = `hsl(${i * 45},50%,60%)`; x.beginPath(); x.arc(px, py - 14 * s, 4 * s, 0, TAU); x.fill(); x.fillRect(px - 3 * s, py - 10 * s, 6 * s, 12 * s); }
  font(x, 12 * s, 800); x.fillStyle = '#2b2240'; x.textAlign = 'center'; x.fillText('MUSÉE DES RÉUSSITES', w * 0.5, h * 0.27); x.textAlign = 'left';
  tag(x, 'Ouverture : 2046 · imaginé en 2026', 14 * s, 30 * s, '#c98bff', 11 * s);
}

const MAP = {
  alexnet, alphago, transformer, alphafold, chatgpt,
  curiosity, rosetta, falcon9, webb, artemis,
  ips, crispr, arnm, casgevy, lenacapavir,
  paris, kigali, biodiversite, hautemer, renouvelables,
  cockpit, coeur3d, musee,
  nuitinfo: SCENES.nuit, surfeurs: SCENES.oceans, plastique: SCENES.oceans,
  baselune: SCENES.espace, reseau: SCENES.energie, traducteur: SCENES.langues,
};

Object.assign(EXTRA, MAP);

const LOOP = 14; // chaque reportage se rejoue en boucle (secondes)
export function drawExhibit(x, w, h, t, ex, memory = 1, roomColor = '#ffd34d') {
  const k = ((t + (ex.year % 7)) % LOOP) / LOOP;
  x.save();
  (MAP[ex.id] || SCENES.nuit)(x, w, h, t, k);
  x.restore();
  // habillage télé : bandeau année + titre
  const s = S(h), bh = 40 * s;
  x.fillStyle = 'rgba(6,8,26,.86)'; x.fillRect(0, h - bh, w, bh);
  x.fillStyle = roomColor; x.fillRect(0, h - bh, 5 * s, bh);
  font(x, 20 * s, 800, '"Space Grotesk", system-ui'); x.fillStyle = roomColor; x.fillText(String(ex.year), 14 * s, h - 13 * s);
  font(x, 13 * s, 700); x.fillStyle = '#fff';
  let title = ex.title; while (x.measureText(title).width > w - 80 * s && title.length > 8) title = title.slice(0, -2);
  x.fillText(title === ex.title ? title : title + '…', 70 * s, h - 15 * s);
  // souvenir qui s'efface : couleurs qui partent + parasites
  const m = clamp(memory);
  if (m < 0.98) {
    x.globalCompositeOperation = 'saturation'; x.fillStyle = `rgba(128,128,128,${(1 - m) * 1.1})`; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    const R = rng(Math.floor(t * 20));
    const bands = Math.floor((1 - m) * 14);
    for (let i = 0; i < bands; i++) { x.fillStyle = `rgba(255,255,255,${0.08 + R() * 0.15})`; x.fillRect(0, R() * h, w, (1 + R() * 4) * s); }
    if (m < 0.45) { x.fillStyle = `rgba(0,0,0,${(0.45 - m) * 1.2})`; x.fillRect(0, 0, w, h); }
  }
}
