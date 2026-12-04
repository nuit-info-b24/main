// Stockage partagé de l'exposition éphémère (fichier JSON, écritures atomiques) — Licence MIT.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = process.env.DATA_DIR || fileURLToPath(new URL('../data/', import.meta.url));
const FILE = join(DIR, 'expo.json');
const MAX_ITEMS = 500;
mkdirSync(DIR, { recursive: true });

let items = [];
try { items = JSON.parse(readFileSync(FILE, 'utf8')); } catch { items = []; }

function save() {
  const tmp = FILE + '.tmp';
  writeFileSync(tmp, JSON.stringify(items, null, 2));
  renameSync(tmp, FILE); // atomique : jamais de fichier à moitié écrit
}

/** Œuvres publiées (ou toutes, pour la modération). */
export function listExpo({ includePending = false } = {}) {
  return items.filter(x => includePending || x.status === 'published');
}

export function getExpo(id) { return items.find(x => x.id === id) || null; }

/** Ajoute une œuvre. `status` = 'published' ou 'pending' (en attente de modération). */
export function addExpo({ title, year, text, author, source, status, flags = [] }) {
  const item = { id: randomUUID().slice(0, 8), title, year, text, author: author || 'Anonyme', source, status, flags, createdAt: new Date().toISOString() };
  items.push(item);
  if (items.length > MAX_ITEMS) items = items.slice(-MAX_ITEMS);
  save();
  return item;
}

export function setExpoStatus(id, status) {
  const it = getExpo(id); if (!it) return null;
  it.status = status; save(); return it;
}

export function removeExpo(id) {
  const it = getExpo(id); if (!it) return null;
  items = items.filter(x => x.id !== id); save(); return it;
}
