// « Images de 2046 » : un reportage animé (canvas 2D) par sujet du journal. Tout est dessiné par le code. — Licence MIT.
// drawFootage(ctx, w, h, t, id, k) — t : secondes écoulées, k : avancement du reportage (0 → 1).

export const PLACES = {
  seisme: 'Ceinture de feu du Pacifique', chlorophyll: 'Plaines céréalières, Europe', neurovox: 'Centre de neuro-réadaptation, Tunis', aether: 'Orbite basse → pôle sud lunaire', atlantique: 'Fond de l’Atlantique Nord', climat: 'Observatoire de Mauna Loa, Hawaï', oceans: 'Pacifique Nord', espace: 'Pôle Sud de la Lune', sante: 'Kisumu, Kenya',
  energie: 'Réseau électrique mondial', langues: 'Maison des langues, Dakar', forets: 'Sahel, Niger', nuit: 'Partout en France',
};

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = k => 1 - (1 - clamp(k)) ** 3;
export const mix = (c1, c2, k) => `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], clamp(k)))).join(',')})`;

export function sky(x, w, h, top, bottom) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
}
export function sun(x, cx, cy, r, color, glow = 3) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r * glow);
  g.addColorStop(0, color); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * glow, 0, 7); x.fill();
}
export function stars(x, w, h, n, seed, t, a = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const sx = r() * w, sy = r() * h, tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
    x.fillStyle = `rgba(255,255,255,${(0.3 + 0.7 * tw) * a * r()})`; x.fillRect(sx, sy, 1.6, 1.6);
  }
}
export function hills(x, w, h, base, amp, freq, phase, color) {
  x.fillStyle = color; x.beginPath(); x.moveTo(0, h);
  for (let px = 0; px <= w; px += 8) x.lineTo(px, base + Math.sin(px * freq + phase) * amp + Math.sin(px * freq * 2.7 + phase * 2) * amp * 0.35);
  x.lineTo(w, h); x.fill();
}
export function label(x, text, px, py, color = '#fff', size = 18) {
  x.font = `700 ${size}px Inter, system-ui, sans-serif`;
  const tw = x.measureText(text).width;
  x.fillStyle = 'rgba(6,9,28,.72)'; x.beginPath(); x.roundRect(px - 12, py - size - 6, tw + 24, size + 18, 8); x.fill();
  x.fillStyle = color; x.fillText(text, px, py);
}
const LX = 0.04, LY = 0.4; // position des compteurs (zone libre de l'écran)

// ---------- 1. Climat : le ciel se dégage, éoliennes, courbe du CO₂ qui redescend
function climat(x, w, h, t, k) {
  sky(x, w, h, mix([120, 110, 100], [70, 150, 230], k * 1.3), mix([190, 170, 140], [200, 230, 250], k * 1.3));
  sun(x, w * 0.8, h * 0.22, 34, mix([255, 220, 160], [255, 250, 220], k));
  hills(x, w, h, h * 0.72, 22, 0.006, 1, '#5d8f4e');
  // éoliennes
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.08 + i * 0.16), by = h * (0.7 - (i % 2) * 0.03), hh = 150 - (i % 3) * 25;
    x.strokeStyle = '#f4f6f8'; x.lineWidth = 5; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx, by - hh); x.stroke();
    const a0 = t * (1.4 + i * 0.1) + i;
    x.save(); x.translate(bx, by - hh); x.rotate(a0);
    for (let b = 0; b < 3; b++) { x.rotate(Math.PI * 2 / 3); x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(0, -36, 5, 38, 0, 0, 7); x.fill(); }
    x.fillStyle = '#dfe4ea'; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill(); x.restore();
  }
  hills(x, w, h, h * 0.86, 14, 0.01, 3, '#3f7037');
  // courbe CO₂ : monte jusqu'en 2030 puis redescend, tracée progressivement
  const gx = w * 0.05, gy = h * 0.44, gw = w * 0.38, gh = h * 0.19;
  x.fillStyle = 'rgba(8,12,30,.55)'; x.fillRect(gx - 14, gy - 30, gw + 28, gh + 52);
  label(x, 'CO₂ atmosphérique (ppm)', gx, gy - 8, '#cfe3ff', 15);
  x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1;
  for (let i = 0; i <= 3; i++) { x.beginPath(); x.moveTo(gx, gy + i * gh / 3); x.lineTo(gx + gw, gy + i * gh / 3); x.stroke(); }
  const f = u => { const yr = 2000 + u * 46; const v = yr < 2030 ? 370 + (yr - 2000) * 2.2 : 436 - (yr - 2030) * 2.4; return v; };
  const until = ease(k * 1.2);
  x.strokeStyle = '#ff6b6b'; x.lineWidth = 3; x.beginPath();
  for (let u = 0; u <= until; u += 0.01) {
    const v = f(u), px = gx + u * gw, py = gy + gh - (v - 360) / 90 * gh;
    if (u === 0) x.moveTo(px, py); else x.lineTo(px, py);
    if (u > 0.65) x.strokeStyle = '#7ddc5a';
  }
  x.stroke();
  const u = until, cx = gx + u * gw, cy = gy + gh - (f(u) - 360) / 90 * gh;
  x.fillStyle = u > 0.65 ? '#7ddc5a' : '#ff6b6b'; x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fill();
  label(x, String(Math.round(2000 + u * 46)), cx + 8, cy - 8, '#fff', 14);
}

// ---------- 2. Océans : les déchets disparaissent, dauphins et surfeur
function oceans(x, w, h, t, k) {
  sky(x, w, h, '#4aa3e0', '#cdeefc');
  sun(x, w * 0.2, h * 0.2, 30, '#fff7d6');
  const R = rng(5);
  for (let layer = 0; layer < 5; layer++) {
    const base = h * (0.5 + layer * 0.1), amp = 6 + layer * 4, sp = 0.6 + layer * 0.3;
    x.fillStyle = `hsl(${190 - layer * 4}, ${70 - layer * 5}%, ${48 - layer * 6}%)`;
    x.beginPath(); x.moveTo(0, h);
    for (let px = 0; px <= w; px += 6) x.lineTo(px, base + Math.sin(px * 0.012 + t * sp + layer) * amp + Math.sin(px * 0.031 - t * sp * 1.3) * amp * 0.4);
    x.lineTo(w, h); x.fill();
    // déchets flottants qui s'effacent au fil du reportage
    for (let i = 0; i < 9; i++) {
      const px = (R() * w + t * 10 * (layer + 1)) % w, py = base + Math.sin(px * 0.012 + t * sp + layer) * amp - 4;
      const gone = clamp((k * 1.4 - R() * 0.9) * 3);
      if (gone >= 1) continue;
      x.globalAlpha = 1 - gone;
      x.fillStyle = ['#ff6b6b', '#ffd34d', '#ffffff', '#ff9ff3'][i % 4];
      x.save(); x.translate(px, py); x.rotate(Math.sin(t + i) * 0.5); x.fillRect(-6, -3, 12 + (i % 3) * 4, 5); x.restore();
      x.globalAlpha = 1;
    }
  }
  // dauphins qui sautent (de plus en plus nombreux)
  for (let i = 0; i < 3; i++) {
    if (k < i * 0.25) continue;
    const ph = ((t * 0.35 + i * 0.33) % 1), px = w * (0.45 + i * 0.17) + ph * 120, py = h * 0.6 - Math.sin(ph * Math.PI) * 90;
    if (ph > 0.95) continue;
    x.save(); x.translate(px, py); x.rotate(-Math.cos(ph * Math.PI) * 0.9);
    x.fillStyle = '#3d5a73'; x.beginPath(); x.ellipse(0, 0, 34, 10, 0, 0, 7); x.fill();
    x.beginPath(); x.moveTo(-30, 0); x.lineTo(-46, -10); x.lineTo(-46, 10); x.fill();
    x.beginPath(); x.moveTo(0, -8); x.lineTo(8, -20); x.lineTo(12, -6); x.fill(); x.restore();
  }
  // surfeur sentinelle
  const sx = w * 0.18 + Math.sin(t * 0.6) * 40, sy = h * 0.62 + Math.sin(sx * 0.012 + t * 0.6) * 8;
  x.save(); x.translate(sx, sy); x.rotate(Math.sin(t) * 0.08);
  x.fillStyle = '#ffd34d'; x.beginPath(); x.ellipse(0, 0, 40, 6, 0, 0, 7); x.fill();
  x.strokeStyle = '#1b2140'; x.lineWidth = 6; x.lineCap = 'round';
  x.beginPath(); x.moveTo(-10, -4); x.lineTo(-4, -30); x.lineTo(8, -4); x.moveTo(-4, -30); x.lineTo(0, -52); x.moveTo(-18, -44); x.lineTo(0, -42); x.lineTo(20, -48); x.stroke();
  x.fillStyle = '#1b2140'; x.beginPath(); x.arc(2, -62, 8, 0, 7); x.fill();
  x.fillStyle = '#2ad4c9'; x.beginPath(); x.arc(22, -50, 4, 0, 7); x.fill(); // capteur
  x.restore();
  label(x, `Déchets détectés : ${Math.round(lerp(100, 3, ease(k)))} %`, w * LX, h * LY, '#2ad4c9', 22);
}

// ---------- 3. Espace : base lunaire, Terre qui se lève, astronaute
function espace(x, w, h, t, k) {
  x.fillStyle = '#03040c'; x.fillRect(0, 0, w, h);
  stars(x, w, h * 0.7, 220, 9, t);
  const ex = w * 0.5, ey = lerp(h * 0.66, h * 0.4, ease(k * 1.5)), er = 70;
  const eg = x.createRadialGradient(ex - 20, ey - 20, 10, ex, ey, er);
  eg.addColorStop(0, '#9fd3ff'); eg.addColorStop(0.6, '#2b6cc4'); eg.addColorStop(1, '#0b2a5c');
  x.fillStyle = eg; x.beginPath(); x.arc(ex, ey, er, 0, 7); x.fill();
  x.fillStyle = 'rgba(125,220,90,.75)';
  for (const [a, b, r] of [[-20, -10, 18], [15, 15, 22], [-30, 25, 12]]) { x.beginPath(); x.ellipse(ex + a + Math.sin(t * 0.1) * 4, ey + b, r, r * 0.6, 0.4, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(ex + 10, ey - 30, 30, 6, 0.2, 0, 7); x.fill();
  // sol lunaire
  hills(x, w, h, h * 0.68, 10, 0.004, 2, '#8d8f98');
  const R = rng(3);
  for (let i = 0; i < 18; i++) { const cx = R() * w, cy = h * (0.75 + R() * 0.22), r = 8 + R() * 26; x.fillStyle = 'rgba(60,62,70,.55)'; x.beginPath(); x.ellipse(cx, cy, r, r * 0.3, 0, 0, 7); x.fill(); }
  // dômes de la base, fenêtres allumées
  for (let i = 0; i < 4; i++) {
    const dx = w * (0.12 + i * 0.13), dy = h * 0.72, r = 44 - i * 5;
    x.fillStyle = '#dfe3ea'; x.beginPath(); x.arc(dx, dy, r, Math.PI, 0); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = 2; x.beginPath(); x.arc(dx, dy, r * 0.65, Math.PI, 0); x.stroke();
    for (let j = 0; j < 3; j++) { x.fillStyle = (Math.sin(t * 2 + i + j) > -0.6) ? '#ffd34d' : '#6b5a20'; x.fillRect(dx - r * 0.5 + j * r * 0.38, dy - r * 0.38, 7, 6); }
    if (i < 3) { x.fillStyle = '#c8ccd4'; x.fillRect(dx + r - 2, dy - 8, w * 0.13 - 2 * r + 8, 8); }
  }
  // antenne qui clignote
  x.strokeStyle = '#c8ccd4'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.12, h * 0.72 - 44); x.lineTo(w * 0.12, h * 0.72 - 90); x.stroke();
  x.fillStyle = Math.sin(t * 4) > 0 ? '#ff3b3b' : '#5a1010'; x.beginPath(); x.arc(w * 0.12, h * 0.72 - 92, 4, 0, 7); x.fill();
  // astronaute qui marche
  const ax = (w * 0.55 + t * 18) % (w + 80) - 40, ay = h * 0.8, step = Math.sin(t * 4);
  x.save(); x.translate(ax, ay);
  x.strokeStyle = '#f2f2f2'; x.lineWidth = 9; x.lineCap = 'round';
  x.beginPath(); x.moveTo(0, -20); x.lineTo(-6 + step * 8, 8); x.moveTo(0, -20); x.lineTo(6 - step * 8, 8); x.stroke();
  x.fillStyle = '#f2f2f2'; x.fillRect(-11, -50, 22, 32); x.fillStyle = '#c8ccd4'; x.fillRect(-17, -48, 8, 24);
  x.beginPath(); x.arc(0, -60, 12, 0, 7); x.fill();
  x.fillStyle = '#ffb347'; x.beginPath(); x.ellipse(3, -60, 8, 6, 0, 0, 7); x.fill();
  x.restore();
  label(x, `Habitants : ${Math.round(lerp(0, 40, ease(k)))}`, w * LX, h * LY, '#ffb347', 22);
}

// ---------- 4. Santé : la carte passe du rouge au vert, le moustique est barré
function sante(x, w, h, t, k) {
  sky(x, w, h, '#0b1430', '#132044');
  const R = rng(17), cell = 22, cx = w * 0.5, cy = h * 0.52;
  for (let gy = 0; gy < h / cell; gy++) for (let gx = 0; gx < w / cell; gx++) {
    const px = gx * cell + (gy % 2) * cell / 2, py = gy * cell;
    // silhouette approximative d'un continent
    const dx = (px - cx) / (w * 0.22), dy = (py - cy) / (h * 0.42);
    const shape = dx * dx + dy * dy * (dy > 0 ? 1.8 : 1) + Math.sin(px * 0.02) * 0.08 + Math.cos(py * 0.03) * 0.08;
    if (shape > 1) continue;
    const reach = (px / w) * 0.8 + R() * 0.2, healed = clamp((ease(k * 1.15) - reach) * 6);
    const red = [255, 92, 120], green = [125, 220, 90];
    x.fillStyle = mix(red, green, healed);
    x.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + gx + gy) ** 2;
    x.beginPath(); x.arc(px, py, cell * 0.33, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  // moustique qui volette, puis barré
  const mx = w * 0.6 + Math.sin(t * 3) * 20, my = h * 0.52 + Math.cos(t * 4.3) * 14;
  x.save(); x.translate(mx, my);
  x.strokeStyle = '#e9e9f0'; x.lineWidth = 2;
  x.fillStyle = 'rgba(220,230,255,.5)';
  const flap = Math.sin(t * 40) * 0.5;
  x.beginPath(); x.ellipse(-8, -10, 16, 6, -0.6 + flap, 0, 7); x.fill(); x.beginPath(); x.ellipse(8, -10, 16, 6, 0.6 - flap, 0, 7); x.fill();
  x.fillStyle = '#2b2b33'; x.beginPath(); x.ellipse(0, 0, 6, 18, 0, 0, 7); x.fill();
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0, -4 + i * 6); x.lineTo(s * 22, 6 + i * 8); x.stroke(); }
  x.beginPath(); x.moveTo(0, -18); x.lineTo(0, -34); x.stroke();
  x.restore();
  if (k > 0.35) {
    const a = clamp((k - 0.35) * 4);
    x.strokeStyle = `rgba(255,70,90,${a})`; x.lineWidth = 7;
    x.beginPath(); x.arc(w * 0.6, h * 0.52, 52, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(w * 0.6 - 37, h * 0.52 + 37); x.lineTo(w * 0.6 + 37, h * 0.52 - 37); x.stroke();
  }
  label(x, `Cas de paludisme : ${Math.round(lerp(600000, 0, ease(k))).toLocaleString('fr-FR')}`, w * LX, h * LY, '#fff', 22);
}

// ---------- 5. Énergie : le soleil d'un côté éclaire la nuit de l'autre
function energie(x, w, h, t, k) {
  x.fillStyle = '#071028'; x.fillRect(0, 0, w, h);
  stars(x, w, h, 120, 4, t, 0.6);
  // planisphère simplifié
  const R = rng(23), conts = Array.from({ length: 7 }, () => [R() * w, h * (0.3 + R() * 0.45), 60 + R() * 110, 40 + R() * 60]);
  const term = w * (0.5 + Math.sin(t * 0.15) * 0.12); // terminateur jour / nuit
  const day = x.createLinearGradient(term - 120, 0, term + 120, 0);
  day.addColorStop(0, 'rgba(70,140,220,.55)'); day.addColorStop(1, 'rgba(10,20,50,0)');
  x.fillStyle = day; x.fillRect(0, 0, term + 120, h);
  for (const [cx, cy, rx, ry] of conts) {
    x.fillStyle = cx < term ? '#4f9a5c' : '#1d2a3e'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0.3, 0, 7); x.fill();
  }
  // panneaux solaires côté jour
  sun(x, w * 0.08, h * 0.14, 26, '#ffe27a');
  for (let i = 0; i < 10; i++) {
    const px = 40 + i * 40, py = h * 0.78;
    if (px > term) break;
    x.fillStyle = '#1f3c88'; x.save(); x.translate(px, py); x.transform(1, 0, -0.4, 1, 0, 0); x.fillRect(0, 0, 30, 16); x.restore();
  }
  // villes la nuit, de plus en plus allumées grâce aux câbles
  const lit = ease(k * 1.3);
  for (let i = 0; i < 70; i++) {
    const c = conts[i % conts.length], px = c[0] + (R() - 0.5) * c[2] * 1.4, py = c[1] + (R() - 0.5) * c[3] * 1.2;
    if (px < term) continue;
    const on = R() < lit;
    x.fillStyle = on ? '#ffd34d' : 'rgba(255,211,77,.12)'; x.beginPath(); x.arc(px, py, on ? 2.6 : 1.6, 0, 7); x.fill();
  }
  // câbles intercontinentaux avec impulsions de lumière
  const cables = [[0, 4], [1, 5], [2, 6], [0, 6], [3, 5]];
  cables.forEach(([a, b], i) => {
    const A = conts[a], B = conts[b], mx = (A[0] + B[0]) / 2, my = Math.min(A[1], B[1]) - 120;
    x.strokeStyle = 'rgba(255,211,77,.45)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(A[0], A[1]); x.quadraticCurveTo(mx, my, B[0], B[1]); x.stroke();
    for (let p = 0; p < 3; p++) {
      const u = ((t * 0.35 + p / 3 + i * 0.13) % 1), q = 1 - u;
      const px = q * q * A[0] + 2 * q * u * mx + u * u * B[0], py = q * q * A[1] + 2 * q * u * my + u * u * B[1];
      sun(x, px, py, 3, '#fff3b0', 4);
    }
  });
  label(x, `Jours 100 % renouvelable : ${Math.round(lerp(0, 30, ease(k)))}`, w * LX, h * LY, '#ffd34d', 22);
}

// ---------- 6. Langues : bulles de dialogue entre des personnes du monde entier
const WORDS = ['Bonjour', 'مرحبا', 'Hello', 'Jambo', 'Hola', '你好', 'Kia ora', 'Salam', 'Ciao', 'Olá', 'Привет', 'Mbote', 'नमस्ते', 'Azul', 'Dia dhuit', 'Sawubona'];
function langues(x, w, h, t, k) {
  sky(x, w, h, '#1d1036', '#3a1e5c');
  const n = 9, cx = w / 2, cy = h * 0.6, rx = w * 0.34, ry = h * 0.2;
  const pos = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + t * 0.05; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  // liens qui se tissent au fil du reportage
  const links = Math.floor(lerp(3, 26, ease(k)));
  for (let l = 0; l < links; l++) {
    const a = pos[l % n], b = pos[(l * 4 + 3) % n];
    x.strokeStyle = `hsla(${(l * 40) % 360},80%,70%,.35)`; x.lineWidth = 2;
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
  }
  pos.forEach(([px, py], i) => {
    const hue = (i * 47) % 360;
    x.fillStyle = `hsl(${hue},45%,${45 + (i % 3) * 10}%)`;
    x.beginPath(); x.arc(px, py - 26, 13, 0, 7); x.fill();
    x.beginPath(); x.ellipse(px, py + 4, 17, 22, 0, Math.PI, 0); x.fill();
    // bulle
    const cycle = (t * 0.4 + i * 0.37) % 1;
    if (cycle < 0.7) {
      const word = WORDS[(i + Math.floor(t * 0.4 + i * 0.37)) % WORDS.length];
      x.globalAlpha = Math.min(1, cycle * 6, (0.7 - cycle) * 6);
      x.font = '700 20px Inter, system-ui, sans-serif';
      const tw = x.measureText(word).width + 24, by = py - 70 - cycle * 20;
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect(px - tw / 2, by - 18, tw, 34, 14); x.fill();
      x.beginPath(); x.moveTo(px - 6, by + 15); x.lineTo(px, by + 26); x.lineTo(px + 6, by + 15); x.fill();
      x.fillStyle = '#2b1a4a'; x.textAlign = 'center'; x.fillText(word, px, by + 6); x.textAlign = 'left';
      x.globalAlpha = 1;
    }
  });
  label(x, `Langues traduites : ${Math.round(lerp(250, 1200, ease(k))).toLocaleString('fr-FR')}`, w * LX, h * LY, '#c98bff', 22);
}

// ---------- 7. Forêts : le Sahel reverdit, les arbres poussent d'ouest en est
function forets(x, w, h, t, k) {
  sky(x, w, h, mix([240, 190, 120], [120, 190, 240], k), mix([250, 225, 180], [215, 240, 250], k));
  sun(x, w * 0.85, h * 0.2, 34, '#fff3c4');
  hills(x, w, h, h * 0.62, 18, 0.005, 0.5, mix([222, 184, 120], [150, 190, 110], k));
  hills(x, w, h, h * 0.74, 12, 0.008, 2, mix([205, 160, 95], [96, 160, 80], k * 1.1));
  const R = rng(31), grow = ease(k * 1.15);
  const trees = Array.from({ length: 46 }, (_, i) => ({ px: (i / 46) * w + R() * 20, py: h * (0.64 + R() * 0.2), s: 0.6 + R() * 0.7 }));
  trees.sort((a, b) => a.py - b.py).forEach(tr => {
    const g = clamp((grow - tr.px / w * 0.85) * 4);
    if (g <= 0) return;
    const s = tr.s * g * (tr.py / h), sway = Math.sin(t * 1.5 + tr.px) * 2;
    x.fillStyle = '#6b4a2b'; x.fillRect(tr.px - 3 * s, tr.py - 40 * s, 6 * s, 40 * s);
    x.fillStyle = '#3f8f43'; x.beginPath(); x.arc(tr.px + sway, tr.py - 52 * s, 24 * s, 0, 7); x.fill();
    x.fillStyle = '#58a85a'; x.beginPath(); x.arc(tr.px - 10 * s + sway, tr.py - 44 * s, 16 * s, 0, 7); x.fill();
  });
  // oiseaux qui reviennent
  x.strokeStyle = '#2b2b33'; x.lineWidth = 2;
  for (let i = 0; i < Math.floor(k * 8); i++) {
    const bx = (w * 0.1 + i * 70 + t * 40) % w, by = h * 0.25 + Math.sin(i * 2 + t) * 20, f = Math.sin(t * 8 + i) * 5;
    x.beginPath(); x.moveTo(bx - 10, by - f); x.lineTo(bx, by); x.lineTo(bx + 10, by - f); x.stroke();
  }
  label(x, `Terres restaurées : ${Math.round(lerp(4, 100, ease(k)))} M ha`, w * LX, h * LY, '#7ddc5a', 22);
}

// ---------- 8. Nuit de l'Info : campus la nuit, écrans allumés, horloge 16:39 → 08:01
function seisme(x, w, h, t, k) {
  sky(x, w, h, '#050814', '#14203a');
  stars(x, w, h, 120, 7, t, 0.8);
  // la Terre, ses failles qui palpitent et les ondes de choc
  const cx = w * 0.66, cy = h * 0.56, R = h * 0.3;
  const g = x.createRadialGradient(cx - R * 0.35, cy - R * 0.35, R * 0.1, cx, cy, R);
  g.addColorStop(0, '#2f7fb8'); g.addColorStop(0.7, '#123e66'); g.addColorStop(1, '#061a2e');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
  const r = rng(28);
  x.fillStyle = '#3d5a3a';
  for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(cx + (r() - 0.5) * R * 1.4, cy + (r() - 0.5) * R * 1.3, R * (0.15 + r() * 0.25), R * (0.1 + r() * 0.18), r() * 3, 0, 7); x.fill(); }
  const ex = cx + R * 0.15, ey = cy - R * 0.1, pulse = 0.6 + 0.4 * Math.sin(t * 6);
  x.strokeStyle = `rgba(255,140,60,${0.55 + 0.45 * pulse})`; x.lineWidth = 2.5; x.shadowColor = '#ff7a2a'; x.shadowBlur = 14;
  for (let a = 0; a < 6; a++) {
    x.beginPath(); x.moveTo(ex, ey); let px = ex, py = ey; const ang = a * 1.05 + 0.3;
    for (let s = 0; s < 9; s++) { px += Math.cos(ang + (r() - 0.5) * 1.2) * R * 0.09; py += Math.sin(ang + (r() - 0.5) * 1.2) * R * 0.09; x.lineTo(px, py); }
    x.stroke();
  }
  x.shadowBlur = 0;
  for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1; x.strokeStyle = `rgba(180,225,255,${(1 - q) * 0.8})`; x.lineWidth = 2; x.beginPath(); x.arc(ex, ey, q * R * 1.3, 0, 7); x.stroke(); }
  x.restore();
  // sismogramme qui se dessine
  const gx = w * 0.05, gy = h * 0.44, gw = w * 0.38, gh = h * 0.22;
  x.fillStyle = 'rgba(8,12,30,.6)'; x.fillRect(gx - 14, gy - 34, gw + 28, gh + 56);
  label(x, 'Sismogramme · 2028', gx, gy - 12, '#ffd2a6', 15);
  x.strokeStyle = '#ff7a45'; x.lineWidth = 2; x.beginPath();
  const until = ease(k * 1.3);
  for (let u = 0; u <= until; u += 0.004) {
    const burst = Math.exp(-(((u - 0.45) * 7) ** 2)), amp = 0.04 + burst * 0.95;
    const v = Math.sin(u * 420 + Math.sin(u * 97) * 3) * amp * (0.6 + 0.4 * Math.sin(u * 53));
    const px = gx + u * gw, py = gy + gh / 2 - v * gh / 2;
    if (u === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.stroke();
  label(x, 'Magnitude record · 30 pays touchés', gx, gy + gh + 12, '#cfe3ff', 14);
}

// ---------- Chronologie III (PDF « Musée virtuel », récit d'anticipation)
// 03-A · Chlorophyll-AI (2034) : micro-drones et capteurs sauvent les cultures
function chlorophyll(x, w, h, t, k) {
  sky(x, w, h, mix([120, 105, 90], [150, 190, 230], k), mix([170, 150, 120], [220, 230, 200], k));
  sun(x, w * 0.82, h * 0.2, 28, 'rgba(255,240,200,.9)');
  hills(x, w, h, h * 0.62, 12, 0.008, 2, '#6f7b46');
  // rangées de cultures : malades (brunes) qui reverdissent à mesure que les drones passent
  const r = rng(34);
  for (let row = 0; row < 5; row++) {
    const y = h * (0.66 + row * 0.055), s = 0.6 + row * 0.12;
    for (let i = 0; i < 26; i++) {
      const px = (i + (row % 2) * 0.5) / 25 * w, healed = clamp(k * 1.6 - (i / 26) * 0.8 + r() * 0.2);
      x.fillStyle = mix([140, 100, 50], [60, 160, 70], healed);
      x.beginPath(); x.ellipse(px, y, 9 * s, 14 * s, 0, 0, 7); x.fill();
    }
  }
  // micro-drones et faisceaux hyperspectraux
  for (let d = 0; d < 4; d++) {
    const dx = ((t * 0.08 + d * 0.27) % 1.2 - 0.1) * w, dy = h * (0.36 + 0.05 * Math.sin(t * 2 + d));
    x.fillStyle = 'rgba(120,255,170,.18)'; x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx - 40, h * 0.92); x.lineTo(dx + 40, h * 0.92); x.fill();
    x.fillStyle = '#e9eef2'; x.fillRect(dx - 12, dy - 3, 24, 6);
    x.fillStyle = '#7dffb0'; x.beginPath(); x.arc(dx, dy + 4, 3, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2;
    for (const o of [-14, 14]) { x.beginPath(); x.ellipse(dx + o, dy - 5, 8, 2, Math.sin(t * 30 + d), 0, 7); x.stroke(); }
  }
  label(x, 'Bio-Sentinel · infection détectée 5 jours avant les symptômes', w * LX, h * 0.5, '#9dffc2', 15);
}

// 03-C · Neuro-Vox (2036) : la pensée devient parole
function neurovox(x, w, h, t, k) {
  sky(x, w, h, '#0b1026', '#1b1440');
  stars(x, w, h, 60, 36, t, 0.5);
  const cx = w * 0.66, cy = h * 0.58, R = h * 0.2;
  // silhouette de profil
  x.fillStyle = '#26214a'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  x.beginPath(); x.moveTo(cx - R * 0.5, cy + R * 0.8); x.lineTo(cx + R * 0.35, cy + R * 0.9); x.lineTo(cx + R * 0.25, cy + R * 1.9); x.lineTo(cx - R * 0.7, cy + R * 1.9); x.fill();
  x.beginPath(); x.moveTo(cx + R * 0.9, cy - R * 0.1); x.lineTo(cx + R * 1.15, cy + R * 0.25); x.lineTo(cx + R * 0.92, cy + R * 0.3); x.fill();
  // bandeau neuronal et ondes du cortex de la parole
  x.strokeStyle = '#c98bff'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, R * 1.02, Math.PI * 1.05, Math.PI * 1.85); x.stroke();
  const sx = cx + R * 0.15, sy = cy - R * 0.1;
  for (let i = 0; i < 4; i++) { const q = (t * 0.6 + i / 4) % 1; x.strokeStyle = `rgba(201,139,255,${(1 - q) * 0.8})`; x.lineWidth = 2; x.beginPath(); x.arc(sx, sy, R * 0.15 + q * R * 0.5, 0, 7); x.stroke(); }
  // signal → parole de synthèse
  x.strokeStyle = '#7fd4ff'; x.lineWidth = 2; x.beginPath();
  for (let u = 0; u <= 1; u += 0.01) { const px = cx + R * 1.25 + u * w * 0.12, py = cy - R * 0.4 + Math.sin(u * 40 + t * 8) * 10 * Math.sin(u * Math.PI); if (u === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.stroke();
  const msg = '« Je suis là. Je vous entends. »', n = Math.floor(clamp(k * 1.4) * msg.length);
  label(x, msg.slice(0, n) || ' ', w * LX, h * 0.5, '#f3e8ff', 20);
  label(x, 'Cortex de la parole → voix de synthèse', w * LX, h * 0.58, '#c9b6ff', 14);
}

// 03-B · Le convoi Aether (2039) : navettes de l'exode entre l'orbite et la Lune
function aether(x, w, h, t, k) {
  sky(x, w, h, '#02030c', '#0a0f2a');
  stars(x, w, h, 140, 39, t, 0.9);
  // Terre fracturée en bas à gauche, Lune en haut à droite
  const ex = w * 0.12, ey = h * 1.02, eR = h * 0.38;
  const g = x.createRadialGradient(ex, ey - eR * 0.3, eR * 0.2, ex, ey, eR);
  g.addColorStop(0, '#3d7fb8'); g.addColorStop(1, '#0c2440'); x.fillStyle = g; x.beginPath(); x.arc(ex, ey, eR, 0, 7); x.fill();
  x.strokeStyle = 'rgba(255,140,60,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(ex - eR * 0.2, ey - eR * 0.95); x.lineTo(ex + eR * 0.05, ey - eR * 0.6); x.lineTo(ex - eR * 0.1, ey - eR * 0.3); x.stroke();
  const mx = w * 0.84, my = h * 0.36, mR = h * 0.12;
  x.fillStyle = '#cfd3da'; x.beginPath(); x.arc(mx, my, mR, 0, 7); x.fill();
  x.fillStyle = '#aeb3bd'; [[-.3, -.2, .22], [.25, .2, .16], [.1, -.35, .1]].forEach(([a, b, c]) => { x.beginPath(); x.arc(mx + a * mR, my + b * mR, c * mR, 0, 7); x.fill(); });
  // dômes d'habitat lunaire
  x.fillStyle = 'rgba(160,220,255,.85)'; x.beginPath(); x.arc(mx - mR * 0.2, my + mR * 0.72, mR * 0.18, Math.PI, 0); x.fill();
  // trajectoire et navettes à propulsion nucléaire thermique
  const P = u => [lerp(ex + eR * 0.6, mx - mR, u), lerp(ey - eR * 0.9, my + mR * 0.3, u) - Math.sin(u * Math.PI) * h * 0.22];
  x.setLineDash([6, 8]); x.strokeStyle = 'rgba(255,200,120,.45)'; x.lineWidth = 2; x.beginPath();
  for (let u = 0; u <= 1; u += 0.02) { const [px, py] = P(u); if (u === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.stroke(); x.setLineDash([]);
  for (let s = 0; s < 3; s++) {
    const u = (t * 0.05 + s / 3) % 1, [px, py] = P(u), [qx, qy] = P(Math.min(1, u + 0.01)), a = Math.atan2(qy - py, qx - px);
    x.save(); x.translate(px, py); x.rotate(a);
    sun(x, -16, 0, 4, 'rgba(120,200,255,.9)', 3);
    x.fillStyle = '#eef1f6'; x.beginPath(); x.moveTo(14, 0); x.lineTo(-10, -6); x.lineTo(-10, 6); x.fill();
    x.restore();
  }
  label(x, 'Liaisons régulières orbite basse ↔ Lune', w * LX, h * 0.5, '#ffd59a', 15);
}

// 03-D · La cité Atlantique (2044) : métropole abyssale sous biodômes
function atlantique(x, w, h, t, k) {
  sky(x, w, h, '#0a3d5c', '#021324');
  // rayons de lumière qui descendent de la surface
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.1 + i * 0.17) + Math.sin(t * 0.3 + i) * 20;
    x.fillStyle = 'rgba(160,220,255,.05)'; x.beginPath(); x.moveTo(bx - 20, 0); x.lineTo(bx + 20, 0); x.lineTo(bx + 90, h); x.lineTo(bx - 30, h); x.fill();
  }
  // fond marin
  x.fillStyle = '#0b2232'; x.beginPath(); x.moveTo(0, h);
  for (let px = 0; px <= w; px += 10) x.lineTo(px, h * 0.86 + Math.sin(px * 0.01) * 8); x.lineTo(w, h); x.fill();
  // biodômes illuminés
  const domes = [[0.5, 0.86, 0.2], [0.72, 0.87, 0.12], [0.86, 0.88, 0.08], [0.33, 0.88, 0.1]];
  domes.forEach(([u, v, s], i) => {
    const cx = w * u, cy = h * v, R = h * s * (0.6 + 0.4 * ease(k * 1.5));
    const g = x.createRadialGradient(cx, cy - R * 0.4, R * 0.1, cx, cy, R);
    g.addColorStop(0, 'rgba(160,255,240,.55)'); g.addColorStop(1, 'rgba(40,140,170,.25)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, Math.PI, 0); x.fill();
    x.strokeStyle = 'rgba(180,255,245,.7)'; x.lineWidth = 1.5; x.stroke();
    for (let j = 0; j < 5; j++) { const bx = cx + (j - 2) * R * 0.3, bh = R * (0.3 + ((j * 37 + i * 11) % 5) * 0.1); x.fillStyle = `rgba(255,230,160,${0.5 + 0.3 * Math.sin(t * 2 + j)})`; x.fillRect(bx - 3, cy - bh, 6, bh); }
  });
  // turbines marémotrices
  for (const u of [0.12, 0.2]) {
    const tx = w * u, ty = h * 0.74;
    x.strokeStyle = '#8fb3c4'; x.lineWidth = 3; x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx, h * 0.88); x.stroke();
    x.save(); x.translate(tx, ty); x.rotate(t * 1.5);
    for (let b = 0; b < 3; b++) { x.rotate(Math.PI * 2 / 3); x.fillStyle = '#cfe3ec'; x.beginPath(); x.ellipse(0, -16, 3, 16, 0, 0, 7); x.fill(); }
    x.restore();
  }
  // bulles et poissons
  const r = rng(44);
  for (let i = 0; i < 40; i++) { const bx = r() * w, by = ((r() * h - t * 30 * (0.5 + r())) % h + h) % h; x.fillStyle = 'rgba(200,240,255,.35)'; x.beginPath(); x.arc(bx, by, 1 + r() * 2.5, 0, 7); x.fill(); }
  for (let i = 0; i < 5; i++) { const fx = ((t * 25 * (1 + i * 0.2) + i * 200) % (w + 60)) - 30, fy = h * (0.25 + i * 0.07); x.fillStyle = '#ffb347'; x.beginPath(); x.ellipse(fx, fy, 10, 4, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(fx - 9, fy); x.lineTo(fx - 16, fy - 5); x.lineTo(fx - 16, fy + 5); x.fill(); }
  label(x, '500 000 habitants · géothermie et marées', w * LX, h * 0.5, '#a8fff0', 15);
}

function nuit(x, w, h, t, k) {
  sky(x, w, h, mix([10, 14, 40], [60, 90, 160], k * k), mix([30, 25, 70], [250, 170, 120], k * k));
  stars(x, w, h * 0.5, 140, 12, t, 1 - k);
  x.fillStyle = '#f5f0d0'; x.beginPath(); x.arc(w * 0.82, h * lerp(0.18, 0.5, k), 26, 0, 7); x.fill();
  // pluie de code
  x.font = '14px monospace';
  for (let c = 0; c < 40; c++) {
    const col = c * (w / 40), y = ((t * (40 + (c % 5) * 12) + c * 97) % (h + 200)) - 100;
    x.fillStyle = `rgba(79,140,255,${0.08 + (c % 4) * 0.05})`;
    for (let r = 0; r < 6; r++) x.fillText('01{}<>;=/'[Math.floor((c + r + t * 3) % 9)], col, y - r * 16);
  }
  // bâtiment universitaire, fenêtres allumées
  const bx = w * 0.1, by = h * 0.4, bw = w * 0.62, bh = h * 0.6;
  x.fillStyle = '#141a33'; x.fillRect(bx, by, bw, bh);
  x.fillStyle = '#0f1428'; x.beginPath(); x.moveTo(bx - 20, by); x.lineTo(bx + bw / 2, by - 60); x.lineTo(bx + bw + 20, by); x.fill();
  for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
    const on = Math.sin(c * 3.1 + r * 7.3) > -0.5 || Math.sin(t * 0.5 + c + r) > 0.6;
    const px = bx + 24 + c * (bw - 48) / 10, py = by + 24 + r * 60;
    x.fillStyle = on ? (Math.sin(c + r * 2) > 0 ? '#ffd34d' : '#8fb5ff') : '#1d2440';
    x.fillRect(px, py, 30, 36);
    if (on) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(px + 8, py + 20, 14, 16); } // silhouette devant l'écran
  }
  // horloge de la Nuit
  const start = 16 * 60 + 39, total = (24 * 60 + 8 * 60 + 1) - start, m = Math.round(start + total * k) % (24 * 60);
  const hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(m % 60).padStart(2, '0');
  x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(w * 0.74, h * 0.66, 220, 90);
  x.font = '700 54px "Space Grotesk", system-ui, sans-serif'; x.fillStyle = '#ffd34d'; x.fillText(`${hh}:${mm}`, w * 0.74 + 22, h * 0.66 + 64);
  label(x, '#NuitInfo2046 · 40e édition', w * LX, h * LY, '#ffd34d', 22);
}

export const SCENES = { seisme, chlorophyll, neurovox, aether, atlantique, climat, oceans, espace, sante, energie, langues, forets, nuit };

export const EXTRA = {}; // scènes ajoutées par exhibitscenes.js
export function drawFootage(x, w, h, t, id, k) {
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  x.save();
  x.translate(0, -h * 0.18);
  // lent travelling caméra (effet « Ken Burns »)
  const z = 1 + 0.06 * k;
  x.translate(w / 2, h / 2); x.scale(z, z); x.translate(-w / 2 - k * 12, -h / 2);
  (SCENES[id] || EXTRA[id] || climat)(x, w, h, t, clamp(k));
  x.restore();
  // grain et vignettage : aspect « image filmée »
  const v = x.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  x.fillStyle = v; x.fillRect(0, 0, w, h);
  const R = rng(Math.floor(t * 24));
  x.fillStyle = 'rgba(255,255,255,.035)';
  for (let i = 0; i < 160; i++) x.fillRect(R() * w, R() * h, 1.5, 1.5);
}
