import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Allowed language codes for /api/translate proxy
const ALLOWED_LANGS = new Set([
  'autodetect', 'id', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'ar',
  'ms', 'su', 'th', 'vi', 'tl', 'hi', 'fa', 'tr',
  'es', 'fr', 'de', 'pt', 'ru', 'nl', 'it', 'sv', 'pl', 'el', 'he', 'la'
]);

const translateCache = new Map();
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_MAX = 250;

function getCachedTranslation(key) {
  const entry = translateCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    translateCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedTranslation(key, data) {
  if (translateCache.size >= CACHE_MAX) {
    const oldestKey = translateCache.keys().next().value;
    translateCache.delete(oldestKey);
  }
  translateCache.set(key, { at: Date.now(), data });
}

// Lightweight server-side proxy for live translations (no client API key needed)
app.get('/api/translate', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const from = typeof req.query.from === 'string' ? req.query.from.trim() : 'id';
  const to = typeof req.query.to === 'string' ? req.query.to.trim() : 'en';

  if (!q) {
    return res.status(400).json({ error: 'Text is required.' });
  }
  if (q.length > 500) {
    return res.status(400).json({ error: 'Text must be 500 characters or fewer.' });
  }
  if (!ALLOWED_LANGS.has(from) || !ALLOWED_LANGS.has(to) || to === 'autodetect') {
    return res.status(400).json({ error: 'Unsupported language pair.' });
  }
  if (from === to) {
    return res.json({ translatedText: q, detectedLanguage: from, alternatives: [] });
  }

  const cacheKey = `${from}|${to}|${q}`;
  const cached = getCachedTranslation(cacheKey);
  if (cached) {
    return res.json(cached);
  }

  try {
    const apiUrl = new URL('https://api.mymemory.translated.net/get');
    apiUrl.searchParams.set('q', q);
    apiUrl.searchParams.set('langpair', `${from}|${to}`);

    const upstream = await fetch(apiUrl.toString(), {
      signal: AbortSignal.timeout(7000)
    });

    if (!upstream.ok) {
      return res.status(502).json({ error: 'Translation service is temporarily unavailable.' });
    }

    const json = await upstream.json();
    const statusNum = Number(json.responseStatus || 200);
    if (statusNum === 429 || json.quotaFinished) {
      return res.status(429).json({ error: 'Daily free translation limit reached. Please try again later.' });
    }

    const translatedText = typeof json.responseData?.translatedText === 'string'
      ? json.responseData.translatedText
      : '';

    if (!translatedText) {
      return res.status(502).json({ error: 'No translation returned.' });
    }

    const detectedLanguage = typeof json.responseData?.detectedLanguage === 'string'
      ? json.responseData.detectedLanguage
      : null;

    const altSet = new Set();
    const mainLower = translatedText.trim().toLowerCase();
    if (Array.isArray(json.matches)) {
      for (const m of json.matches) {
        if (typeof m?.translation !== 'string') continue;
        const cand = m.translation.trim();
        if (!cand || cand.toLowerCase() === mainLower) continue;
        const quality = Number(m.quality || 0);
        if (quality >= 60 || Number(m.match || 0) >= 0.85) {
          altSet.add(cand);
        }
        if (altSet.size >= 2) break;
      }
    }

    const payload = {
      translatedText,
      detectedLanguage,
      alternatives: Array.from(altSet)
    };
    setCachedTranslation(cacheKey, payload);
    return res.json(payload);
  } catch (err) {
    console.error('Translation proxy error:', err?.message || err);
    return res.status(502).json({ error: 'Unable to reach translation service.' });
  }
});

// Serve static files from workspace root and public folder
app.use(express.static(__dirname, {
  extensions: ['html', 'htm']
}));
app.use(express.static(path.join(__dirname, 'public')));

// Route for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
