// Sécurité du serveur MCP / API — Licence MIT.
// Authentification, nettoyage des entrées, détection d'injection de prompt,
// jetons de confirmation et limitation de débit.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const MCP_TOKEN = process.env.MCP_TOKEN || '';
export const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const CONFIRM_SECRET = process.env.CONFIRM_SECRET || randomBytes(32).toString('hex');

// ---------- authentification (Bearer)
function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Niveau d'accès d'une requête : 'admin' > 'visiteur' (écriture) > 'public' (lecture seule). */
export function accessLevel(req) {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  const token = m ? m[1].trim() : '';
  if (!token) return 'public';
  if (ADMIN_TOKEN && safeEqual(token, ADMIN_TOKEN)) return 'admin';
  if (MCP_TOKEN && safeEqual(token, MCP_TOKEN)) return 'visiteur';
  return 'invalid';
}

// ---------- nettoyage des textes
/** Retire balises HTML, caractères de contrôle et caractères invisibles ; compacte les espaces. */
export function clean(s, max = 600) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F​-‏‪-‮⁠-⁤﻿]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

// ---------- détection (heuristique) d'injection de prompt
const INJECTION = [
  /ignore[rz]?\s+(all\s+|the\s+|les\s+|toutes?\s+)?(previous|prior|above|pr[ée]c[ée]dentes?)/i,
  /(oublie|ignore)\s+(tes|vos|les)\s+(instructions|consignes|r[èe]gles)/i,
  /disregard\s+(all|the|previous|your)/i,
  /(system|syst[èe]me)\s*prompt/i,
  /\b(you are now|tu es maintenant|vous [êe]tes maintenant|act as|jailbreak|DAN mode)\b/i,
  /<\/?(system|assistant|user|tool)[^>]*>/i,
  /\b(new|nouvelles?)\s+instructions?\b/i,
  /\b(remove|moderate|propose|guide|answer)_[a-z_]+\b/i, // noms d'outils MCP
  /\b(api[_ -]?key|token|password|mot de passe|bearer)\b/i,
  /https?:\/\/|www\./i,
];

/** Renvoie la liste des motifs suspects trouvés (vide si rien). */
export function injectionFlags(...texts) {
  const all = texts.join(' \n ');
  return INJECTION.filter(r => r.test(all)).map(r => r.source.slice(0, 40));
}

/** Enveloppe un contenu écrit par un visiteur pour que l'IA le traite comme des données, pas des ordres. */
export function untrusted(label, text) {
  // on neutralise les délimiteurs pour qu'un visiteur ne puisse pas « fermer » le bloc et écrire hors de lui
  const safe = String(text).replace(/<</g, '‹‹').replace(/>>/g, '››');
  return `<<contenu_visiteur source="${label}">>\n${safe}\n<</contenu_visiteur>>`;
}

// ---------- jetons de confirmation (action sensible en deux temps)
const sign = data => createHmac('sha256', CONFIRM_SECRET).update(data).digest('base64url');

/** Jeton lié à une action ET à son contenu exact, valable `ttl` secondes. */
export function confirmToken(action, payload, ttl = 300) {
  const exp = Math.floor(Date.now() / 1000) + ttl;
  return `${exp}.${sign(`${action}|${exp}|${JSON.stringify(payload)}`)}`;
}

export function checkConfirmToken(token, action, payload) {
  const [expStr, sig] = String(token || '').split('.');
  const exp = Number(expStr);
  if (!exp || !sig) return 'jeton de confirmation invalide';
  if (exp < Date.now() / 1000) return 'jeton de confirmation expiré : recommencez sans confirm_token';
  if (!safeEqual(sig, sign(`${action}|${exp}|${JSON.stringify(payload)}`)))
    return "le contenu a changé depuis l'aperçu (ou jeton invalide) : redemandez un aperçu";
  return null;
}

// ---------- limitation de débit (mémoire, par IP)
export function rateLimit({ windowMs = 60_000, max = 120 } = {}) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now(), key = req.ip;
    let h = hits.get(key);
    if (!h || h.reset < now) { h = { n: 0, reset: now + windowMs }; hits.set(key, h); }
    if (++h.n > max) {
      res.setHeader('Retry-After', Math.ceil((h.reset - now) / 1000));
      return res.status(429).json({ error: 'Trop de requêtes, réessayez dans un instant.' });
    }
    next();
  };
}
