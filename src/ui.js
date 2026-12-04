// Interface (HTML) du musée — Licence MIT.
import { ROOMS, EXHIBITS, TYPE_LABEL } from './data.js';
import { icon, hydrateIcons } from './icons.js';
import { drawExhibit } from './exhibitscenes.js';
import { createEarthIntro } from './earth.js';

const $ = s => document.querySelector(s);
const hex = c => '#' + c.toString(16).padStart(6, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function createUI(api) {
  const S = api.settings;
  // accueil : la Terre en 3D
  let earth = createEarthIntro(document.querySelector('#intro'), { calm: () => !!S.calm });
  let current = null, tourIdx = -1, demoTimer = null, lastFocus = null;
  const tourOrder = [...api.exhibits].sort((a, b) => a.data.year - b.data.year);
  hydrateIcons();

  // ---------- utilitaires
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }
  function openOverlay(sel) { api.releasePointer(); lastFocus = document.activeElement; const el = $(sel); el.hidden = false; el.querySelector('button, input, a')?.focus(); }
  function closeOverlay(el) { el.hidden = true; if (el.id === 'panel') closePanel(); lastFocus?.focus?.(); }
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeOverlay(b.closest('.overlay, .side'))));
  const anyOverlay = () => [...document.querySelectorAll('.overlay')].some(o => !o.hidden);

  function speak(text, onend) {
    if (!('speechSynthesis' in window)) { if (!onend) toast('Synthèse vocale indisponible sur ce navigateur'); return false; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 1;
    if (onend) u.onend = onend;
    speechSynthesis.speak(u);
    return true;
  }

  function scramble(text, m) {
    if (!S.fade || m > 0.8) return text;
    const ratio = (1 - m) * 0.55;
    return text.replace(/[A-Za-zÀ-ÿ]/g, ch => (Math.random() < ratio ? '░' : ch));
  }

  // ---------- fiche d'œuvre
  function openExhibit(ex, { tour = false } = {}) {
    current = ex;
    const d = ex.data;
    const ri = ROOMS.findIndex(r => r.id === ex.room.id);
    $('#p-meta').textContent = `Galerie ${ri + 1} · ${ex.room.name}`;
    $('#p-num').textContent = `${String(EXHIBITS.indexOf(d) + 1).padStart(2, '0')} / ${EXHIBITS.length}`;
    $('#panel').style.setProperty('--room', hex(ex.room.color));
    $('#p-year').textContent = d.year;
    $('#p-year').classList.toggle('future', d.year > 2026);
    $('#p-title').textContent = d.title;
    const b = $('#p-type'); b.textContent = TYPE_LABEL[d.type]; b.className = 'badge ' + d.type;
    renderText();
    clearTimeout(restoreTimer);
    if (ex.memory < 0.99) restoreTimer = setTimeout(() => { if (current === ex) { api.restore(ex); renderText(); } }, 2500);
    $('#p-tour').hidden = !tour;
    if (tour) {
      $('#p-step').textContent = `${tourIdx + 1} / ${tourOrder.length}`;
      $('#p-tour-bar').style.width = ((tourIdx + 1) / tourOrder.length) * 100 + '%';
    }
    renderDemo(d.demo);
    $('#panel').hidden = false; $('#panel').scrollTop = 0;
    startScreen();
    api.onPanel(true);
    if (tour && autoplay) narrateThenNext(ex);
    else if (S.tts) speak(`${d.title}. ${d.year}. ${d.text}`);
    $('#p-close').focus({ preventScroll: true });
  }
  // mini-téléviseur de la fiche : le même reportage animé que l'écran de l'œuvre
  let screenRaf = 0, screenLast = 0, restoreTimer = 0;
  function startScreen() {
    cancelAnimationFrame(screenRaf);
    const cv = $('#p-screen'), x = cv.getContext('2d'), t0 = performance.now();
    const loop = now => {
      if (!current) return;
      screenRaf = requestAnimationFrame(loop);
      if (now - screenLast < (S.calm ? 160 : 50)) return; screenLast = now;
      const t = (now - t0) / 1000 * (S.calm ? 0.5 : 1);
      drawExhibit(x, cv.width, cv.height, t, current.data, S.fade ? current.memory : 1, hex(current.room.color));
    };
    screenRaf = requestAnimationFrame(loop);
  }
  function renderText() {
    if (!current) return;
    const m = current.memory;
    $('#p-mem').style.width = Math.round(m * 100) + '%';
    $('#p-mem-pct').textContent = Math.round(m * 100) + ' %';
    const t = $('#p-text');
    const txt = scramble(current.data.text, m), cut = txt.search(/[.!?…]\s/);
    t.innerHTML = cut > 0 ? `<span class="lead">${esc(txt.slice(0, cut + 1))}</span>${esc(txt.slice(cut + 2))}` : esc(txt);
    t.classList.toggle('glitch', S.fade && m < 0.5);
    t.setAttribute('aria-label', current.data.text);
    $('#p-mem-state').textContent = m >= 0.99 ? 'Souvenir intact ✔' : 'Restauration en cours…';
  }
  function closePanel() {
    $('#panel').hidden = true; current = null; clearInterval(demoTimer); demoTimer = null; cancelAnimationFrame(screenRaf); clearTimeout(restoreTimer);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (tourIdx >= 0) stopTour();
    api.onPanel(false);
  }
  $('#p-close').addEventListener('click', closePanel);
  $('#p-speak').addEventListener('click', () => current && speak(`${current.data.title}. ${current.data.text}`));

  // ---------- démos des anciens sujets
  function renderDemo(kind) {
    clearInterval(demoTimer); demoTimer = null;
    const box = $('#p-demo'); box.innerHTML = '';
    if (kind === 'cockpit') demoCockpit(box);
    if (kind === 'surf') demoSurf(box);
  }

  function demoCockpit(box) {
    box.innerHTML = `<div class="demo"><h3>Démo interactive · cockpit « Seul dans le Namib »</h3>
      <div class="gauges">
        <div>Sol<b id="g-sol">—</b></div><div>Air<b id="g-air">—</b></div>
        <div>Hygrométrie<b id="g-hum">—</b></div><div>Pouls<b id="g-bpm">—</b></div>
      </div>
      <div class="alert" id="g-alert" hidden></div>
      <h3 style="margin-top:.8rem">Check-list de sortie</h3>
      ${['Eau (6 L)', 'Radio chargée', 'GPS + balise', 'Trousse de secours', 'Robot QrX16 apparié'].map(i => `<label><input type="checkbox" class="ck"> ${i}</label>`).join('')}
      <p id="ck-status" aria-live="polite">Sortie non autorisée</p>
      <h3>Télé-assistance : test de vigilance</h3>
      <button id="vig">Démarrer le test</button> <span id="vig-res" aria-live="polite"></span></div>`;
    let t = 0;
    const tick = () => {
      t++;
      const sol = 66 + Math.sin(t / 3) * 4, air = 45 + Math.sin(t / 4) * 3, hum = 8 + Math.cos(t / 5) * 3, bpm = 92 + Math.round(Math.sin(t / 2) * 12);
      $('#g-sol').textContent = sol.toFixed(1) + ' °C'; $('#g-air').textContent = air.toFixed(1) + ' °C';
      $('#g-hum').textContent = hum.toFixed(0) + ' %'; $('#g-bpm').textContent = bpm + ' bpm';
      const al = $('#g-alert');
      if (air > 46.5 || bpm > 100) { al.hidden = false; al.textContent = '⚠ Risque de coup de chaleur : reportez la sortie, hydratez-vous.'; } else al.hidden = true;
    };
    tick(); demoTimer = setInterval(tick, 1000);
    box.querySelectorAll('.ck').forEach(c => c.addEventListener('change', () => {
      const all = [...box.querySelectorAll('.ck')].every(x => x.checked);
      $('#ck-status').textContent = all ? '✅ Paquetage complet : sortie autorisée' : 'Sortie non autorisée';
    }));
    const vig = $('#vig'); let start = 0, waiting = null;
    vig.addEventListener('click', () => {
      if (waiting) { clearTimeout(waiting); waiting = null; vig.textContent = 'Trop tôt ! Recommencer'; return; }
      if (start) {
        const ms = Math.round(performance.now() - start); start = 0;
        vig.textContent = 'Recommencer'; vig.style.background = '';
        $('#vig-res').textContent = `${ms} ms — ${ms < 450 ? 'vigilance normale' : 'fatigue détectée'} · transmis au QG`;
        return;
      }
      vig.textContent = 'Attendez le vert…'; $('#vig-res').textContent = '';
      waiting = setTimeout(() => { waiting = null; start = performance.now(); vig.textContent = 'CLIQUEZ !'; vig.style.background = '#2e9d4a'; }, 1200 + Math.random() * 2000);
    });
  }

  function demoSurf(box) {
    const KEY = 'musee2046.surf';
    const load = () => JSON.parse(localStorage.getItem(KEY) || '[]');
    box.innerHTML = `<div class="demo"><h3>Démo interactive · carnet de session (données Surfrider)</h3>
      <form id="surf-form">
        <label>Spot <select name="spot"><option>Biarritz – Côte des Basques</option><option>Hossegor – La Gravière</option><option>Lacanau</option><option>Autre</option></select></label>
        <label>Durée (min) <input name="dur" type="number" min="5" max="480" value="90" required></label>
        <label>Pollution visible : ${['déchets', 'mousse', 'eau trouble', 'odeur'].map(p => `<label style="display:inline;margin-right:.5rem"><input type="checkbox" name="pol" value="${p}"> ${p}</label>`).join('')}</label>
        <label>Produits : ${['crème solaire', 'parfum', 'autre'].map(p => `<label style="display:inline;margin-right:.5rem"><input type="checkbox" name="prod" value="${p}"> ${p}</label>`).join('')}</label>
        <button class="primary">Enregistrer la session</button> <button type="button" id="surf-csv">Exporter CSV</button>
      </form>
      <p id="surf-stats" aria-live="polite"></p><div class="surf-bars" id="surf-bars" aria-hidden="true"></div></div>`;
    const render = () => {
      const s = load();
      const total = s.reduce((a, x) => a + x.dur, 0), pol = s.filter(x => x.pol.length).length;
      $('#surf-stats').textContent = s.length ? `${s.length} session(s) · ${Math.round(total / 60 * 10) / 10} h dans l'eau · pollution signalée ${pol} fois` : 'Aucune session encore.';
      const last = s.slice(-12), max = Math.max(60, ...last.map(x => x.dur));
      $('#surf-bars').innerHTML = last.map(x => `<div style="height:${(x.dur / max) * 100}%;${x.pol.length ? 'background:#ff5c8a' : ''}" title="${x.dur} min"></div>`).join('');
    };
    $('#surf-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const s = load(); s.push({ date: new Date().toISOString(), spot: f.get('spot'), dur: +f.get('dur'), pol: f.getAll('pol'), prod: f.getAll('prod') });
      localStorage.setItem(KEY, JSON.stringify(s)); render(); toast('Session enregistrée 🌊');
    });
    $('#surf-csv').addEventListener('click', () => {
      const rows = [['date', 'spot', 'duree_min', 'pollution', 'produits'], ...load().map(x => [x.date, x.spot, x.dur, x.pol.join('|'), x.prod.join('|')])];
      const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'sessions-surf.csv'; a.click();
    });
    render();
  }

  // ---------- visite guidée
  function tourGo(i) {
    tourIdx = (i + tourOrder.length) % tourOrder.length;
    const ex = tourOrder[tourIdx];
    $('#panel').hidden = true;
    api.goToExhibit(ex, () => openExhibit(ex, { tour: true }));
  }
  function startTour() { hideIntro(); api.start(); tourGo(0); toast('Visite guidée : de 2007 à 2046'); }
  function stopTour() { tourIdx = -1; $('#p-tour').hidden = true; setAuto(false); }
  let autoplay = false, autoTimer = null;
  function setAuto(on) {
    autoplay = on; clearTimeout(autoTimer);
    const b = $('#p-auto'); b.innerHTML = icon(on ? 'pause' : 'play');
    b.setAttribute('aria-label', on ? 'Mettre en pause la lecture automatique' : 'Lecture automatique');
    b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on);
    if (!on && 'speechSynthesis' in window) speechSynthesis.cancel();
  }
  function narrateThenNext(ex) {
    clearTimeout(autoTimer);
    const next = () => { autoTimer = setTimeout(() => { if (autoplay && current === ex) tourGo(tourIdx + 1); }, 1500); };
    if (!speak(`${ex.data.title}. ${ex.data.year}. ${ex.data.text}`, next)) autoTimer = setTimeout(next, 12000);
  }
  $('#p-auto').addEventListener('click', () => { setAuto(!autoplay); if (autoplay && current) narrateThenNext(current); });
  $('#p-next').addEventListener('click', () => tourGo(tourIdx + 1));
  $('#p-prev').addEventListener('click', () => tourGo(tourIdx - 1));
  $('#p-stop').addEventListener('click', () => { stopTour(); closePanel(); });

  // ---------- accueil / HUD
  function hideIntro() { $('#intro').hidden = true; if (earth) { earth.stop(); earth = null; } ['#hud', '#crosshair', '#minimap', '#timeline'].forEach(s => ($(s).hidden = false)); if (matchMedia('(pointer: coarse)').matches) $('#dpad').hidden = false; }
  $('#btn-enter').addEventListener('click', async () => {
    if (earth) { $('#btn-enter').disabled = true; await earth.dive(); $('#btn-enter').disabled = false; }
    hideIntro(); api.start();
    if (!localStorage.getItem(TUTO_KEY)) setTimeout(() => coachStart(), 900); else api.lockPointer();
  });
  $('#btn-guide').addEventListener('click', () => openGuide('start'));
  $('#btn-tour').addEventListener('click', startTour);
  $('#hud-tour').addEventListener('click', startTour);
  const openText = () => { buildTextMode(); openOverlay('#textmode'); };
  $('#btn-text').addEventListener('click', openText);
  $('#hud-text').addEventListener('click', openText);
  $('#skip-text').addEventListener('click', e => { e.preventDefault(); openText(); });
  $('#hud-settings').addEventListener('click', () => openOverlay('#settings'));
  $('#hud-help').addEventListener('click', () => openGuide('start'));
  // voyage vers 2046 : traverser le portail et regarder le journal du futur
  $('#btn-2046').addEventListener('click', () => { hideIntro(); api.start(); api.travel(); });
  $('#hud-2046').addEventListener('click', () => { closePanel(); api.travel(); });
  $('#hud-expo').addEventListener('click', () => { renderExpo(); openOverlay('#expo'); });

  // ---------- guide du musée (onglets accessibles)
  const tabs = [...document.querySelectorAll('#help [role=tab]')];
  function selectTab(tab, focus) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  $('#guide-rooms').innerHTML = ROOMS.map(r => `<li style="--room:${hex(r.color)}"><button data-room="${r.id}"><b>${esc(r.name)}</b><span>${esc(r.intro)}</span><small>${EXHIBITS.filter(e => e.room === r.id).map(e => e.year).join(' · ')}</small></button></li>`).join('');
  $('#guide-rooms').querySelectorAll('[data-room]').forEach(b => b.addEventListener('click', () => {
    const ri = api.world.roomInfo.find(r => r.id === b.dataset.room);
    $('#help').hidden = true; $('#intro').hidden || (hideIntro(), api.start());
    api.teleport(ri.entry.x, ri.entry.z);
  }));
  function openGuide(tab) { selectTab($('#tab-' + tab)); openOverlay('#help'); }
  $('#guide-settings').addEventListener('click', () => { $('#help').hidden = true; openOverlay('#settings'); });
  $('#guide-tuto').addEventListener('click', () => { $('#help').hidden = true; if (!$('#intro').hidden) { hideIntro(); api.start(); } coachStart(); });

  // ---------- tutoriel interactif (coach marks)
  const TUTO_KEY = 'musee2046.tuto';
  const touch = matchMedia('(pointer: coarse)').matches;
  const STEPS = [
    { title: 'Bienvenue au musée', text: "Vous êtes dans la grande galerie : 2006 est derrière vous, 2046 vous attend au bout, derrière le portail." },
    { target: '#app', title: 'Regarder et se déplacer', text: touch ? 'Glissez le doigt pour regarder, utilisez la croix pour avancer.' : 'Cliquez dans la scène pour regarder à la souris (Échap pour libérer). Avancez avec Z Q S D, W A S D ou les flèches.' },
    { target: '#coach-memory', title: 'La mémoire du futur', text: "Vos souvenirs s'effacent avec le temps. Ouvrez une œuvre et regardez son reportage pour la restaurer." },
    { target: '#timeline', title: 'La frise du temps', text: 'Chaque point est une œuvre. Cliquez-en un pour vous y téléporter directement.' },
    { target: '#minimap', title: 'Le plan', text: 'Votre position en jaune. Cliquez une salle pour y aller, ou appuyez sur M pour agrandir.' },
    { target: '.hud-actions', title: 'Tout est ici', text: 'Visite guidée commentée, guide par une IA, exposition éphémère, mode texte, thème clair/sombre, réglages et ce guide (?).' },
    { title: 'À vous de jouer !', text: touch ? 'Touchez une œuvre pour ouvrir sa fiche.' : 'Visez une œuvre et appuyez sur E (ou cliquez) pour ouvrir sa fiche.', last: true },
  ];
  let step = -1;
  const coach = $('#coach'), spot = $('#coach-spot');
  function coachStart() { api.releasePointer(); step = 0; coach.hidden = false; renderCoach(); $('#coach-next').focus(); }
  function coachEnd() { step = -1; coach.hidden = true; spot.hidden = true; localStorage.setItem(TUTO_KEY, '1'); }
  function renderCoach() {
    const st = STEPS[step];
    $('#coach-step').textContent = `Étape ${step + 1} sur ${STEPS.length}`;
    $('#coach-title').textContent = st.title; $('#coach-text').textContent = st.text;
    $('#coach-dots').innerHTML = STEPS.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('');
    $('#coach-prev').disabled = step === 0;
    $('#coach-next').textContent = st.last ? 'Commencer la visite' : 'Suivant';
    placeCoach();
  }
  function placeCoach() {
    if (step < 0) return;
    const st = STEPS[step], el = st.target && document.querySelector(st.target);
    coach.classList.remove('top', 'bottom', 'center');
    if (!el || st.target === '#app') {
      spot.hidden = st.target !== '#app';
      if (st.target === '#app') Object.assign(spot.style, { left: '30%', top: '25%', width: '40%', height: '40%' });
      coach.classList.add('center'); coach.style.left = coach.style.top = '';
      return;
    }
    const r = el.getBoundingClientRect(), pad = 8;
    spot.hidden = false;
    Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const below = r.top + r.height / 2 < innerHeight / 2;
    coach.classList.add(below ? 'top' : 'bottom');
    const w = Math.min(360, innerWidth - 32);
    coach.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left + r.width / 2 - w / 2)) + 'px';
    coach.style.top = below ? r.bottom + pad + 14 + 'px' : Math.max(16, r.top - pad - 14 - coach.offsetHeight) + 'px';
  }
  addEventListener('resize', placeCoach);
  $('#coach-next').addEventListener('click', () => { if (STEPS[step].last) coachEnd(); else { step++; renderCoach(); } });
  $('#coach-prev').addEventListener('click', () => { if (step > 0) { step--; renderCoach(); } });
  $('#coach-skip').addEventListener('click', coachEnd);

  // ---------- réglages
  document.querySelectorAll('[data-set]').forEach(inp => {
    const k = inp.dataset.set;
    if (inp.type === 'checkbox') inp.checked = !!S[k]; else inp.value = S[k];
    inp.addEventListener('input', () => {
      S[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'range' ? +inp.value : inp.value;
      api.saveSettings(); renderText(); syncTheme();
    });
  });

  // ---------- thème clair / sombre (mêmes données, autre ambiance)
  function syncTheme() {
    const light = S.theme === 'light';
    document.querySelectorAll('.theme-toggle').forEach(b => {
      b.innerHTML = icon(light ? 'moon' : 'sun');
      b.setAttribute('aria-pressed', String(light));
      b.title = light ? 'Passer en mode sombre' : 'Passer en mode clair';
    });
    const sel = document.querySelector('[data-set=theme]'); if (sel) sel.value = S.theme;
  }
  document.querySelectorAll('.theme-toggle').forEach(b => b.addEventListener('click', () => {
    const t = api.toggleTheme(); syncTheme(); toast(t === 'light' ? '☀️ Mode clair' : '🌙 Mode sombre');
  }));
  syncTheme();

  // ---------- mode texte
  function buildTextMode() {
    $('#text-content').innerHTML = ROOMS.map(r => `<section><h3 style="color:${hex(r.color)}">${esc(r.name)}</h3><p>${esc(r.intro)}</p>
      ${EXHIBITS.filter(e => e.room === r.id).map(e => `<article><h4>${e.year} — ${esc(e.title)}</h4><p><em>${TYPE_LABEL[e.type]}</em></p><p>${esc(e.text)}</p>
      <button data-say="${e.id}">${icon("volume-2")}Écouter</button> <button data-visit="${e.id}">${icon("compass")}Voir en 3D</button></article>`).join('')}</section>`).join('');
    $('#text-content').querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => { const e = EXHIBITS.find(x => x.id === b.dataset.say); speak(`${e.title}. ${e.text}`); }));
    $('#text-content').querySelectorAll('[data-visit]').forEach(b => b.addEventListener('click', () => {
      const ex = api.exhibits.find(x => x.data.id === b.dataset.visit);
      $('#textmode').hidden = true; hideIntro(); api.start(); api.goToExhibit(ex, () => openExhibit(ex));
    }));
  }

  // ---------- exposition éphémère
  // Partagée via le serveur (/api/expo) : les visiteurs ET les IA (MCP) y exposent.
  // Si le site est servi en statique sans serveur, on retombe sur le localStorage.
  const EXPO = 'musee2046.expo';
  const loadLocal = () => JSON.parse(localStorage.getItem(EXPO) || '[]');
  let shared = null; // null = inconnu, false = pas de serveur, true = serveur disponible
  async function loadExpo() {
    if (shared !== false) {
      try {
        const r = await fetch('/api/expo', { headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error(r.status);
        shared = true;
        return await r.json();
      } catch { shared = false; }
    }
    return loadLocal();
  }
  async function renderExpo() {
    const list = await loadExpo();
    $('#expo-list').innerHTML = list.length ? list.slice().reverse().map(x => `<li><strong>${esc(x.year)} — ${esc(x.title)}</strong>${x.source === 'ia' ? ' <span class="badge-ia">🤖 proposé via IA</span>' : ''}<br>${esc(x.text)}<br><small>Proposé par ${esc(x.author || 'Anonyme')}</small></li>`).join('') : '<li>Aucune œuvre pour l\'instant : soyez la première ou le premier !</li>';
    api.onExpo(list.length);
  }
  $('#expo-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target, f = new FormData(form);
    const item = { title: f.get('title'), year: +f.get('year'), text: f.get('text'), author: f.get('author') };
    if (shared !== false) {
      try {
        const r = await fetch('/api/expo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) });
        const res = await r.json();
        if (!r.ok) return toast(res.error || "Impossible d'exposer cette œuvre");
        form.reset(); await renderExpo();
        return toast(res.status === 'pending' ? 'Merci ! Votre œuvre sera visible après modération.' : 'Votre souvenir est exposé ✨');
      } catch { shared = false; }
    }
    const list = loadLocal(); list.push(item);
    localStorage.setItem(EXPO, JSON.stringify(list)); form.reset(); renderExpo(); toast('Votre souvenir est exposé ✨');
  });
  loadExpo().then(l => api.onExpo(l.length));

  // ---------- visite guidée par une IA (serveur MCP)
  // Le visiteur ouvre une session et reçoit un code ; l'IA, via l'outil MCP guide_live_visitor,
  // envoie des événements prédéfinis (aller à une œuvre, restaurer un souvenir). Aucun code n'est exécuté.
  let live = null; // { code, es }
  const bubble = $('#ai-bubble');
  function showBubble(text) {
    if (!text) { bubble.hidden = true; return; }
    bubble.textContent = text; bubble.hidden = false;
    clearTimeout(showBubble.t); showBubble.t = setTimeout(() => (bubble.hidden = true), 12000 + text.length * 60);
  }
  function setLiveStatus(msg) { $('#live-status').textContent = msg; }
  function findEx(id) { return api.exhibits.find(x => x.data.id === id); }
  async function startLive() {
    openOverlay('#live');
    if (live) return;
    $('#live-code').textContent = $('#live-code-2').textContent = '····';
    setLiveStatus('Connexion au musée…');
    let code;
    try {
      const r = await fetch('/api/live/session', { method: 'POST' });
      if (!r.ok) throw new Error((await r.json()).error);
      ({ code } = await r.json());
    } catch (err) {
      return setLiveStatus(`Guide IA indisponible : ${err.message || 'serveur injoignable (site statique ?)'}`);
    }
    const es = new EventSource(`/api/live/${code}`);
    live = { code, es };
    $('#live-code').textContent = $('#live-code-2').textContent = code;
    $('#hud-live').classList.add('on');
    es.addEventListener('hello', () => setLiveStatus("✅ Prêt : en attente des instructions de l'IA."));
    es.addEventListener('goto', ev => {
      const { exhibit, narration } = JSON.parse(ev.data);
      const ex = findEx(exhibit); if (!ex) return;
      $('#live').hidden = true; $('#intro').hidden = true;
      hideIntro(); api.start(); closePanel();
      api.goToExhibit(ex, () => {
        openExhibit(ex);
        showBubble(narration);
        if (narration) speak(narration); else if (!S.tts) speak(`${ex.data.title}. ${ex.data.text}`);
      });
    });
    es.addEventListener('restore', ev => {
      const ex = findEx(JSON.parse(ev.data).exhibit); if (!ex) return;
      api.restore(ex); if (current === ex) renderText();
    });
    es.addEventListener('expo', ev => {
      const { count, title } = JSON.parse(ev.data);
      api.onExpo(count); if (title) toast(`✨ Nouvelle œuvre exposée : ${title}`);
      if (!$('#expo').hidden) renderExpo();
    });
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) { stopLive(); setLiveStatus('Visite IA terminée ou expirée.'); toast('Visite IA terminée'); }
      else setLiveStatus('Connexion perdue, reconnexion…');
    };
  }
  function stopLive() {
    live?.es.close(); live = null;
    $('#hud-live').classList.remove('on'); showBubble('');
  }
  $('#btn-live').addEventListener('click', startLive);
  $('#hud-live').addEventListener('click', startLive);
  $('#live-stop').addEventListener('click', () => { stopLive(); closeOverlay($('#live')); toast('Visite IA arrêtée'); });

  // ---------- frise chronologique
  const tl = $('#timeline');
  tl.innerHTML = '<div class="axis"></div>' + [2006, 2016, 2026, 2036, 2046].map(y => `<span class="tick" style="left:${3 + (y - 2006) / 40 * 94}%">${y}</span>`).join('') + `<span class="now" style="left:${3 + 20 / 40 * 94}%">aujourd'hui</span>`;
  const perYear = {};
  api.exhibits.forEach(ex => {
    const y = ex.data.year, n = (perYear[y] = (perYear[y] || 0) + 1);
    const b = document.createElement('button'); b.className = 'dot';
    b.style.left = 3 + (y - 2006) / 40 * 94 + '%'; b.style.top = n > 1 ? '25%' : '50%';
    b.style.background = hex(ex.room.color);
    b.setAttribute('aria-label', `${y} : ${ex.data.title}`); b.title = `${y} — ${ex.data.title}`;
    b.addEventListener('click', () => { closePanel(); api.goToExhibit(ex, () => openExhibit(ex)); });
    ex.dot = b; tl.appendChild(b);
  });

  // ---------- plan (minimap)
  const mm = $('#minimap'), ctx = mm.getContext('2d');
  const B = { x1: -23, x2: 23, z1: -131, z2: 1 }; // entrée en bas, on « monte » vers 2046
  const toMap = (x, z) => [(x - B.x1) / (B.x2 - B.x1) * mm.width, (z - B.z1) / (B.z2 - B.z1) * mm.height];
  const fromMap = (px, py) => [B.x1 + px / mm.width * (B.x2 - B.x1), B.z1 + py / mm.height * (B.z2 - B.z1)];
  function drawMap(p) {
    ctx.clearRect(0, 0, mm.width, mm.height);
    api.world.walk.forEach(r => {
      if (r.door) return;
      const [a, b] = toMap(r.x1, r.z1), [c, d] = toMap(r.x2, r.z2);
      ctx.fillStyle = r.color ? hex(r.color) + (S.theme === 'light' ? '66' : '55') : (S.theme === 'light' ? 'rgba(30,30,70,0.1)' : 'rgba(255,255,255,0.12)');
      ctx.fillRect(a, b, c - a, d - b);
    });
    api.exhibits.forEach(ex => { const [x, y] = toMap(ex.pos.x, ex.pos.z); ctx.globalAlpha = 0.3 + ex.memory * 0.7; ctx.fillStyle = hex(ex.room.color); ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    const [px, py] = toMap(p.x, p.z);
    ctx.save(); ctx.translate(px, py); ctx.rotate(-p.yaw); ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  mm.addEventListener('click', e => {
    const r = mm.getBoundingClientRect();
    const [x, z] = fromMap((e.clientX - r.left) / r.width * mm.width, (e.clientY - r.top) / r.height * mm.height);
    api.teleport(x, z);
  });

  return {
    openExhibit, closePanel, drawMap, toast, renderText,
    isPanelOpen: () => !$('#panel').hidden,
    current: () => current,
    anyOverlay, openText, startTour,
    toggleMap: () => mm.classList.toggle('big'),
    roomBanner(room) {
      const b = $('#room-banner');
      b.style.setProperty('--room', hex(room.color));
      b.querySelector('h3').textContent = room.name;
      b.querySelector('p').textContent = room.intro;
      b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    },
    openHelp: () => openGuide('start'),
    coachActive: () => step >= 0,
    closeTop() {
      if (step >= 0) return coachEnd(), true;
      const o = [...document.querySelectorAll('.overlay')].find(x => !x.hidden && x.id !== 'intro' && x.id !== 'tv'); if (o) return closeOverlay(o), true; if (!$('#panel').hidden) return closePanel(), true; return false; },
    updateHUD(avg, restored, total) {
      $('#memory-fill').style.width = Math.round(avg * 100) + '%';
      $('#memory-text').textContent = Math.round(avg * 100) + ' %';
      $('#restored-text').textContent = `${restored} / ${total} restaurés`;
      document.querySelector('.memory .bar').setAttribute('aria-valuenow', Math.round(avg * 100));
      api.exhibits.forEach(ex => ex.dot.classList.toggle('faded', ex.memory < 0.5));
      const low = avg < 0.45 && api.settings.fade;
      const mem = document.querySelector('.memory');
      if (low && !mem.classList.contains('low')) toast('⚠ Vos souvenirs s\'effacent ! Restaurez-les vite.');
      mem.classList.toggle('low', low);
    },
    win() { openOverlay('#win'); },
  };
}
