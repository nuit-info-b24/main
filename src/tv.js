// « Planète 2046 · Le Journal » — le JT du futur, de l'autre côté du portail. — Licence MIT.
import { SEGMENTS, TICKER, CHANNEL } from './news.js';
import { icon } from './icons.js';
import { drawFootage, PLACES } from './footage.js';

const $ = s => document.querySelector(s);
const fmt = (v, d) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

export function createTV({ settings, onClose, onVisit, toast }) {
  const root = $('#tv');
  let idx = 0, playing = false, timer = null, raf = 0, clockTimer = null, globeRaf = 0;

  // ---------- habillage fixe
  $('#tv-channel').textContent = CHANNEL.name;
  $('#tv-show').textContent = CHANNEL.show;
  $('#tv-anchor').textContent = CHANNEL.anchor;
  $('#tv-ticker').innerHTML = [...TICKER, ...TICKER].map(t => `<span>${t}</span>`).join('');
  $('#tv-rundown').innerHTML = SEGMENTS.map((s, i) =>
    `<button role="tab" data-i="${i}" style="--seg:${s.color}" aria-label="${s.cat} : ${s.title}">${icon(s.icon)}<span>${s.cat}</span></button>`).join('');
  $('#tv-rundown').querySelectorAll('button').forEach(b => b.addEventListener('click', () => show(+b.dataset.i, true)));

  // ---------- horloge : aujourd'hui, mais en 2046
  function tick() {
    const d = new Date(); d.setFullYear(2046);
    $('#tv-clock').textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      + ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // ---------- images du reportage (canvas animé, un décor par sujet)
  const cv = $('#tv-footage'), cx = cv.getContext('2d');
  let segStart = performance.now(), t0 = performance.now();
  const SEG_LEN = 16000; // durée de l'« histoire » racontée par les images
  function drawGlobe(now = performance.now()) {
    const t = settings.calm ? 0 : (now - t0) / 1000;
    const k = settings.calm ? 1 : Math.min(1, (now - segStart) / SEG_LEN);
    drawFootage(cx, cv.width, cv.height, t, SEGMENTS[idx].id, k);
    const s = Math.floor((now - segStart) / 1000);
    $('#tv-tc').textContent = ` ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    globeRaf = requestAnimationFrame(drawGlobe);
  }

  // ---------- reportage
  function show(i, user) {
    idx = (i + SEGMENTS.length) % SEGMENTS.length;
    const s = SEGMENTS[idx];
    root.style.setProperty('--seg', s.color);
    $('#tv-cat').innerHTML = icon(s.icon) + s.cat;
    $('#tv-title').textContent = s.title;
    $('#tv-lead').textContent = s.lead;
    $('#tv-sub').textContent = s.script;
    $('#tv-num').textContent = `${idx + 1} / ${SEGMENTS.length}`;
    $('#tv-place').textContent = PLACES[s.id] || '';
    segStart = performance.now();
    $('#tv-rundown').querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', String(j === idx)));
    $('#tv-stats').innerHTML = s.stats.map(([label, a, b, unit, d]) => {
      const pct = Math.max(a, b) ? Math.round((b / Math.max(a, b)) * 100) : 0;
      return `<div class="tv-stat"><span class="l">${label}</span>
        <div class="tv-vs"><span class="y26">2026 · ${fmt(a, d)}${unit}</span><b class="y46" data-a="${a}" data-b="${b}" data-d="${d}" data-u="${unit}">${fmt(a, d)}${unit}</b></div>
        <div class="tv-meter"><i style="--w:${pct}%"></i></div></div>`;
    }).join('');
    // neige de changement de chaîne
    if (user) { const sc = $('#tv-screen'); sc.classList.remove('switch'); void sc.offsetWidth; sc.classList.add('switch'); }
    // relance l'animation d'entrée
    const st = $('#tv-story'); st.classList.remove('in'); void st.offsetWidth; st.classList.add('in');
    animateCounters();
    clearTimeout(timer);
    if (playing) narrate(); else if (user && 'speechSynthesis' in window) speechSynthesis.cancel();
  }

  function animateCounters() {
    cancelAnimationFrame(raf);
    const els = [...root.querySelectorAll('.y46')], t0 = performance.now(), dur = settings.calm ? 0 : 1600;
    const step = now => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - (1 - k) ** 3;
      els.forEach(el => { const a = +el.dataset.a, b = +el.dataset.b; el.textContent = fmt(a + (b - a) * e, +el.dataset.d) + el.dataset.u; });
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // ---------- présentatrice : lecture vocale puis reportage suivant
  function narrate() {
    clearTimeout(timer);
    const s = SEGMENTS[idx], next = () => { timer = setTimeout(() => { if (playing && !root.hidden) show(idx + 1); }, 1400); };
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(s.script); u.lang = 'fr-FR'; u.rate = 1.02; u.onend = next;
      speechSynthesis.speak(u);
    } else timer = setTimeout(next, 10000);
  }
  function setPlaying(on) {
    playing = on;
    const b = $('#tv-play');
    b.innerHTML = icon(on ? 'pause' : 'play') + `<span>${on ? 'Pause' : 'Lecture'}</span>`;
    b.setAttribute('aria-pressed', String(on));
    root.classList.toggle('paused', !on);
    if (on) narrate(); else { clearTimeout(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  }

  $('#tv-prev').addEventListener('click', () => show(idx - 1, true));
  $('#tv-next').addEventListener('click', () => show(idx + 1, true));
  $('#tv-play').addEventListener('click', () => setPlaying(!playing));
  $('#tv-visit').addEventListener('click', () => { const id = SEGMENTS[idx].exhibit; close(); onVisit(id); });
  $('#tv-back').addEventListener('click', () => close());
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { show(idx + 1, true); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { show(idx - 1, true); e.preventDefault(); }
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { setPlaying(!playing); e.preventDefault(); }
    else if (e.key === 'Escape') { close(); e.preventDefault(); }
    e.stopPropagation();
  });

  function open() {
    root.hidden = false;
    root.classList.remove('on'); void root.offsetWidth; root.classList.add('on'); // allumage cathodique
    tick(); clockTimer = setInterval(tick, 15000);
    cancelAnimationFrame(globeRaf); drawGlobe();
    show(0);
    setPlaying(true);
    $('#tv-play').focus({ preventScroll: true });
    toast?.('Connexion établie avec 2046');
  }
  function close() {
    if (root.hidden) return;
    setPlaying(false);
    root.hidden = true;
    clearInterval(clockTimer); cancelAnimationFrame(globeRaf); cancelAnimationFrame(raf);
    onClose?.();
  }

  return { open, close, isOpen: () => !root.hidden };
}

// Écran 3D « Planète 2046 » placé dans la galerie (texture redessinée en continu)
export function drawHallScreen(ctx, w, h, t) {
  const seg = SEGMENTS[Math.floor(t / 6) % SEGMENTS.length];
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0b1030'); g.addColorStop(1, '#1b0d33');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // bandeau de chaîne
  ctx.fillStyle = '#e11d48'; ctx.fillRect(0, 0, w, 62);
  ctx.fillStyle = '#fff'; ctx.font = '700 34px system-ui, sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText('PLANÈTE 2046', 24, 32);
  ctx.font = '600 24px system-ui, sans-serif';
  const live = Math.floor(t * 1.5) % 2 ? '● EN DIRECT' : '○ EN DIRECT';
  ctx.fillText(live, w - 190, 32);
  // catégorie + titre
  ctx.fillStyle = seg.color; ctx.fillRect(24, 100, 10, 120);
  ctx.font = '700 26px system-ui, sans-serif'; ctx.fillText(seg.cat.toUpperCase(), 52, 116);
  ctx.fillStyle = '#fff'; ctx.font = '700 40px system-ui, sans-serif';
  const words = seg.title.split(' '); let line = '', y = 168;
  for (const word of words) {
    if (ctx.measureText(line + word).width > w - 90) { ctx.fillText(line, 52, y); line = ''; y += 48; }
    line += word + ' ';
  }
  ctx.fillText(line, 52, y);
  // appel au voyage
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillText('Traversez le portail pour regarder le journal de 2046 →', 52, h - 92);
  // bandeau défilant
  ctx.fillStyle = '#ffd34d'; ctx.fillRect(0, h - 50, w, 50);
  ctx.fillStyle = '#1a1400'; ctx.font = '700 24px system-ui, sans-serif';
  const txt = TICKER.join('   •   ') + '   •   ';
  const tw = ctx.measureText(txt).width, off = (t * 90) % tw;
  ctx.fillText(txt, -off, h - 25); ctx.fillText(txt, tw - off, h - 25);
}
