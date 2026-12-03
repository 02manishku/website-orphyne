/* Orphyne Node server.
   - POST /api/brief   saves a project brief from the home-page intake form
   - GET  /api/health  liveness check
   - in production, serves the built React app (dist/) with SPA fallback */
import express from 'express';
import { appendFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const DATA_DIR = path.join(__dirname, 'data');
const BRIEFS_FILE = path.join(DATA_DIR, 'briefs.jsonl');

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || (isProd ? 3000 : process.env.API_PORT || 3001));

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* very small in-memory rate limit: 5 briefs / 10 min per IP */
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/brief', async (req, res) => {
  const body = req.body || {};
  if (str(body.website, 200)) return res.json({ ok: true }); // honeypot field: silently drop bots
  if (rateLimited(req.ip)) return res.status(429).json({ ok: false, error: 'Too many requests, try again later.' });

  const brief = {
    receivedAt: new Date().toISOString(),
    choices: Array.isArray(body.choices) ? body.choices.map(c => str(c, 60)).filter(Boolean).slice(0, 12) : [],
    name: str(body.name, 120),
    email: str(body.email, 200),
    company: str(body.company, 160),
    budget: str(body.budget, 60),
    timeline: str(body.timeline, 60),
    message: str(body.message, 4000),
  };
  if (!brief.email || !EMAIL_RE.test(brief.email)) {
    return res.status(400).json({ ok: false, error: 'A valid email is required.' });
  }
  if (!brief.choices.length && !brief.message) {
    return res.status(400).json({ ok: false, error: 'Tell us what to build.' });
  }
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await appendFile(BRIEFS_FILE, JSON.stringify(brief) + '\n', 'utf8');
    console.log(`[brief] ${brief.email} → ${brief.choices.join(', ') || '(message only)'}`);
    res.json({ ok: true });
  } catch (err) {
    console.error('[brief] could not save', err);
    res.status(500).json({ ok: false, error: 'Could not save the brief.' });
  }
});

app.use('/api', (_req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

if (isProd && existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: '7d', immutable: true }));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`[orphyne] ${isProd ? 'serving dist + api' : 'api'} on http://localhost:${PORT}`);
});
