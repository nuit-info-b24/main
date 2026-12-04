// Visites pilotées par IA : un visiteur ouvre une session (code à 4 lettres),
// son navigateur écoute un flux SSE, et l'IA y pousse des événements prédéfinis. — Licence MIT.
import { randomInt } from 'node:crypto';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O (confusion avec 1 et 0)
const TTL = 30 * 60_000;
const MAX_SESSIONS = 300;
const sessions = new Map(); // code -> { clients:Set<res>, expires, events }

function newCode() {
  for (let i = 0; i < 50; i++) {
    const c = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    if (!sessions.has(c)) return c;
  }
  throw new Error('plus de code disponible');
}

export function createSession() {
  purge();
  if (sessions.size >= MAX_SESSIONS) throw new Error('trop de visites en cours');
  const code = newCode();
  sessions.set(code, { clients: new Set(), expires: Date.now() + TTL, events: 0 });
  return { code, expiresAt: new Date(Date.now() + TTL).toISOString() };
}

export function sessionInfo(code) {
  const s = sessions.get(code);
  if (!s || s.expires < Date.now()) return null;
  return { code, connected: s.clients.size, expiresAt: new Date(s.expires).toISOString() };
}

/** Branche un navigateur (réponse HTTP) sur le flux SSE d'une session. */
export function attach(code, req, res) {
  const s = sessions.get(code);
  if (!s || s.expires < Date.now()) return false;
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write(`event: hello\ndata: ${JSON.stringify({ code })}\n\n`);
  s.clients.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => { clearInterval(ping); s.clients.delete(res); });
  return true;
}

/**
 * Envoie un événement à une session. Seuls des types connus sont acceptés :
 * le navigateur n'exécute jamais de code ni de HTML venant de l'IA.
 */
const ALLOWED = new Set(['goto', 'restore', 'say', 'expo']);
export function push(code, type, data) {
  if (!ALLOWED.has(type)) throw new Error('type d\'événement inconnu');
  const s = sessions.get(code);
  if (!s || s.expires < Date.now()) return -1;
  if (++s.events > 500) return -2; // garde-fou
  s.expires = Math.max(s.expires, Date.now() + 10 * 60_000); // une visite active reste ouverte
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  s.clients.forEach(r => r.write(msg));
  return s.clients.size;
}

/** Diffuse à toutes les visites (ex. nouvelle œuvre dans l'expo éphémère). */
export function broadcast(type, data) {
  for (const code of sessions.keys()) push(code, type, data);
}

function purge() {
  const now = Date.now();
  for (const [c, s] of sessions) if (s.expires < now && !s.clients.size) sessions.delete(c);
}
setInterval(purge, 60_000).unref();
