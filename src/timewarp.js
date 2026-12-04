// Tunnel temporel : on traverse les années, de 2026 à 2046 (et retour). Canvas 2D plein écran. — Licence MIT.
import { EXHIBITS, FUTURE, ROOMS } from './data.js';

const hex = n => '#' + n.toString(16).padStart(6, '0');
const roomColor = id => hex(ROOMS.find(r => r.id === id)?.color ?? 0xffffff);
const ease = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;

// repères de chaque année traversée (œuvres du musée)
function eventsBetween(a, b) {
  const lo = Math.min(a, b), hi = Math.max(a, b), map = {};
  [...EXHIBITS, ...FUTURE].filter(e => e.year >= lo && e.year <= hi).forEach(e => { (map[e.year] ||= []).push({ t: e.title, c: e.room ? roomColor(e.room) : '#c98bff' }); });
  return map;
}

export function timeWarp({ from = 2026, to = 2046, duration = 3800, calm = false, light = false } = {}) {
  if (calm) return Promise.resolve();
  return new Promise(resolve => {
    const cv = document.createElement('canvas');
    cv.id = 'warp'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const live = document.createElement('div');
    live.className = 'sr-only'; live.setAttribute('role', 'status');
    live.textContent = `Voyage dans le temps : de ${from} à ${to}`;
    document.body.appendChild(live);
    const x = cv.getContext('2d');
    let W, H, dpr;
    const fit = () => { dpr = Math.min(devicePixelRatio, 1.5); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    fit(); addEventListener('resize', fit);

    const forward = to > from, years = Math.abs(to - from), dir = forward ? 1 : -1;
    const events = eventsBetween(from, to);
    // étoiles filantes en 3D (x, y, z)
    const stars = Array.from({ length: 520 }, () => ({ x: (Math.random() - 0.5) * 30, y: (Math.random() - 0.5) * 30, z: Math.random() * 60 + 1, h: Math.random() }));
    // une plaque « année » tous les 1/years de la durée, placée en spirale autour de l'axe
    const plates = Array.from({ length: years + 1 }, (_, i) => ({ year: from + i * dir, a: i * 2.1, at: i / years }));
    const t0 = performance.now();
    let last = t0, caption = null;

    function frame(now) {
      const k = Math.min(1, (now - t0) / duration), dt = Math.min(0.05, (now - last) / 1000); last = now;
      const speed = 8 + 110 * Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 2;   // accélère puis freine
      const cx = W / 2, cy = H / 2, f = Math.min(W, H) * 0.9;
      const yearNow = Math.round(from + dir * years * ease(k));

      // fond : nébuleuse dont la teinte glisse du passé (or) vers le futur (violet)
      const hue = forward ? 45 + 220 * k : 265 - 220 * k;
      const bg = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
      if (light) { bg.addColorStop(0, `hsl(${hue},100%,96%)`); bg.addColorStop(0.35, `hsl(${hue},80%,80%)`); bg.addColorStop(1, `hsl(${hue + 30},60%,48%)`); }
      else { bg.addColorStop(0, `hsl(${hue},80%,22%)`); bg.addColorStop(0.45, `hsl(${hue + 20},70%,9%)`); bg.addColorStop(1, '#02030a'); }
      x.globalAlpha = 0.55; x.fillStyle = bg; x.fillRect(0, 0, W, H); x.globalAlpha = 1; // traînées de mouvement

      // anneaux du tunnel
      x.lineWidth = 2 * dpr;
      for (let i = 0; i < 14; i++) {
        let z = ((i * 4.5 - (now - t0) / 1000 * speed * 0.35) % 63 + 63) % 63 + 0.5;
        const r = f * 7 / z;
        if (r > Math.max(W, H) * 1.2) continue;
        x.strokeStyle = `hsla(${hue + i * 12},90%,${light ? 45 : 68}%,${Math.min(0.6, 3 / z)})`;
        x.beginPath(); x.ellipse(cx, cy, r, r * 0.92, 0, 0, Math.PI * 2); x.stroke();
      }

      // étoiles en traits
      x.lineCap = 'round';
      for (const s of stars) {
        const pz = s.z; s.z -= speed * dt;
        if (s.z < 0.6) { s.z = 60; s.x = (Math.random() - 0.5) * 30; s.y = (Math.random() - 0.5) * 30; continue; }
        const x1 = cx + s.x / pz * f, y1 = cy + s.y / pz * f, x2 = cx + s.x / s.z * f, y2 = cy + s.y / s.z * f;
        x.strokeStyle = `hsla(${hue + s.h * 80},100%,${light ? 35 : 80}%,${Math.min(1, 6 / s.z)})`;
        x.lineWidth = Math.max(1, 3 / s.z * dpr * 2);
        x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
      }

      // années qui foncent vers nous
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const p of plates) {
        const z = 0.9 + (p.at - k) * 110;               // passe à côté du visiteur au moment de son année
        if (z < 0.35 || z > 16) continue;
        const R = 3.4, px = cx + Math.cos(p.a) * R / z * f, py = cy + Math.sin(p.a) * R * 0.7 / z * f;
        const size = Math.min(500, 1.4 / z * f * 0.5);
        const alpha = Math.min(1, (16 - z) / 5) * Math.min(1, z / 1.2);
        const ev = events[p.year];
        x.globalAlpha = alpha;
        x.font = `800 ${size}px "Space Grotesk", system-ui, sans-serif`;
        x.fillStyle = ev ? ev[0].c : (light ? '#2a2350' : '#ffffff');
        x.shadowColor = ev ? ev[0].c : `hsl(${hue},100%,70%)`; x.shadowBlur = light ? 0 : 30 * dpr;
        x.fillText(String(p.year), px, py);
        x.shadowBlur = 0; x.globalAlpha = 1;
      }
      if (events[yearNow]) caption = { y: yearNow, list: events[yearNow], at: now };

      // compteur central
      const big = Math.min(W, H) * 0.16;
      x.font = `700 ${big}px "Space Grotesk", system-ui, sans-serif`;
      x.fillStyle = light ? 'rgba(20,16,50,.92)' : 'rgba(255,255,255,.95)';
      x.shadowColor = `hsl(${hue},100%,60%)`; x.shadowBlur = light ? 0 : 40 * dpr;
      x.fillText(String(yearNow), cx, cy); x.shadowBlur = 0;
      x.font = `600 ${big * 0.14}px Inter, system-ui, sans-serif`;
      x.fillStyle = light ? 'rgba(20,16,50,.7)' : 'rgba(255,255,255,.7)';
      x.fillText(forward ? 'VOYAGE VERS LE FUTUR' : 'RETOUR VERS 2026', cx, cy - big * 0.72);
      // barre de progression 2026 ─── 2046
      const bw = Math.min(W * 0.5, 640 * dpr), by = cy + big * 0.75;
      x.fillStyle = light ? 'rgba(20,16,50,.15)' : 'rgba(255,255,255,.15)'; x.fillRect(cx - bw / 2, by, bw, 4 * dpr);
      x.fillStyle = `hsl(${hue},95%,${light ? 45 : 65}%)`; x.fillRect(cx - bw / 2, by, bw * ease(k), 4 * dpr);
      x.font = `600 ${13 * dpr}px Inter, system-ui, sans-serif`; x.fillStyle = light ? 'rgba(20,16,50,.65)' : 'rgba(255,255,255,.65)';
      x.textAlign = 'left'; x.fillText(String(from), cx - bw / 2, by + 18 * dpr);
      x.textAlign = 'right'; x.fillText(String(to), cx + bw / 2, by + 18 * dpr); x.textAlign = 'center';
      // légende de l'année traversée
      if (caption && now - caption.at < 900) {
        x.globalAlpha = 1 - (now - caption.at) / 900;
        x.font = `600 ${18 * dpr}px Inter, system-ui, sans-serif`;
        caption.list.forEach((e, i) => { x.fillStyle = e.c; x.fillText(`${caption.y} · ${e.t}`, cx, by + (44 + i * 26) * dpr); });
        x.globalAlpha = 1;
      }

      // éclair final
      if (k > 0.86) { x.fillStyle = `rgba(255,255,255,${((k - 0.86) / 0.14) ** 2})`; x.fillRect(0, 0, W, H); }

      if (k < 1) requestAnimationFrame(frame);
      else {
        removeEventListener('resize', fit);
        cv.classList.add('out'); live.remove();
        setTimeout(() => cv.remove(), 500);
        resolve();
      }
    }
    x.fillStyle = light ? '#fff' : '#02030a'; x.fillRect(0, 0, W, H);
    requestAnimationFrame(frame);
  });
}
