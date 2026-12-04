// Serveur du Musée 2046 : site statique + API de l'expo éphémère + visites pilotées + MCP. — Licence MIT.
import express from 'express';
import { fileURLToPath } from 'node:url';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { createMcpServer } from './mcp.js';
import { addExpo, listExpo } from './store.js';
import { attach, broadcast, createSession } from './live.js';
import { accessLevel, clean, injectionFlags, rateLimit, MCP_TOKEN, ADMIN_TOKEN } from './security.js';

const PORT = Number(process.env.PORT) || 8080;
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // derrière le proxy de Render/Railway

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// ---------- site statique (seulement index.html et src/, jamais server/ ni data/)
app.get('/', (req, res) => res.sendFile('index.html', { root: ROOT }));
app.use('/src', express.static(ROOT + 'src', { maxAge: '1h' }));

// ---------- API publique du site
const api = express.Router();
api.use(rateLimit({ windowMs: 60_000, max: 120 }));
api.use(express.json({ limit: '8kb' }));

api.get('/health', (req, res) => res.json({ ok: true, mcp: '/mcp', writeEnabled: !!MCP_TOKEN }));

api.get('/expo', (req, res) => res.json(listExpo().map(({ id, title, year, text, author, source }) => ({ id, title, year, text, author, source }))));

const ExpoForm = z.object({
  title: z.string().min(1).max(60),
  year: z.coerce.number().int().min(2026).max(2046),
  text: z.string().min(1).max(400),
  author: z.string().max(40).optional().default(''),
});
const postLimit = rateLimit({ windowMs: 10 * 60_000, max: 10 });
api.post('/expo', postLimit, (req, res) => {
  const p = ExpoForm.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Formulaire invalide', details: p.error.issues.map(i => `${i.path.join('.')}: ${i.message}`) });
  const item = { title: clean(p.data.title, 60), year: p.data.year, text: clean(p.data.text, 400), author: clean(p.data.author, 40) || 'Anonyme' };
  if (!item.title || !item.text) return res.status(400).json({ error: 'Titre ou description vide' });
  const flags = injectionFlags(item.title, item.text, item.author);
  const saved = addExpo({ ...item, source: 'site', status: flags.length ? 'pending' : 'published', flags });
  if (saved.status === 'published') broadcast('expo', { count: listExpo().length, title: saved.title });
  res.status(201).json({ id: saved.id, status: saved.status });
});

const sessionLimit = rateLimit({ windowMs: 10 * 60_000, max: 20 });
api.post('/live/session', sessionLimit, (req, res) => {
  try { res.status(201).json(createSession()); } catch (e) { res.status(503).json({ error: e.message }); }
});
api.get('/live/:code', (req, res) => {
  const code = String(req.params.code).toUpperCase();
  if (!/^[A-HJ-NP-Z]{4}$/.test(code) || !attach(code, req, res)) res.status(404).json({ error: 'Visite inconnue ou expirée' });
});
app.use('/api', api);

// ---------- MCP (Streamable HTTP, sans état : un serveur par requête)
app.post('/mcp', rateLimit({ windowMs: 60_000, max: 90 }), express.json({ limit: '64kb' }), async (req, res) => {
  const level = accessLevel(req);
  if (level === 'invalid') {
    res.setHeader('WWW-Authenticate', 'Bearer realm="musee-2046"');
    return res.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: 'Jeton invalide' }, id: null });
  }
  const server = createMcpServer(level);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => { transport.close(); server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (e) {
    console.error('MCP', e);
    if (!res.headersSent) res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Erreur interne' }, id: null });
  }
});
const noSession = (req, res) => res.status(405).set('Allow', 'POST').json({ jsonrpc: '2.0', error: { code: -32000, message: 'Méthode non autorisée (serveur sans état : utilisez POST)' }, id: null });
app.get('/mcp', noSession);
app.delete('/mcp', noSession);

app.use((req, res) => res.status(404).send('Introuvable'));

app.listen(PORT, () => {
  console.log(`🌙 Musée 2046 sur http://localhost:${PORT}  ·  MCP : http://localhost:${PORT}/mcp`);
  console.log(`   écriture via MCP : ${MCP_TOKEN ? 'activée (MCP_TOKEN)' : 'DÉSACTIVÉE (définissez MCP_TOKEN)'} · admin : ${ADMIN_TOKEN ? 'activé' : 'désactivé'}`);
});
