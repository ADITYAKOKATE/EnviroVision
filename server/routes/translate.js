const express = require('express');
const axios = require('axios');

// Simple in-memory cache
const cache = new Map(); // key: `${src}|${target}|${text}` -> translated
const router = express.Router();

// POST /api/translate { texts: string[], target: string, source?: string }
router.post('/', async (req, res) => {
  try {
    const { texts, target, source } = req.body || {};
    if (!Array.isArray(texts) || !target) {
      return res.status(400).json({ error: 'texts[] and target are required' });
    }

    const src = source || 'auto';
    const results = [];
    const toFetch = [];
    const indices = [];

    // Check cache first
    for (let i = 0; i < texts.length; i++) {
      const text = String(texts[i] || '');
      const key = `${src}|${target}|${text}`;
      if (cache.has(key)) {
        results[i] = cache.get(key);
      } else {
        results[i] = null;
        toFetch.push(text);
        indices.push(i);
      }
    }

    if (toFetch.length > 0) {
      // Use LibreTranslate public instance; you can swap to a paid one if needed
      const endpoint = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.de/translate';
      for (const [idx, text] of toFetch.entries()) {
        try {
          const r = await axios.post(endpoint, { q: text, source: src, target, format: 'text' }, { headers: { 'Content-Type': 'application/json' } });
          const translated = r.data?.translatedText || text;
          const i = indices[idx];
          results[i] = translated;
          cache.set(`${src}|${target}|${text}`, translated);
        } catch {
          const i = indices[idx];
          results[i] = toFetch[idx];
        }
      }
    }

    return res.json({ translations: results });
  } catch (e) {
    return res.status(500).json({ error: 'Translation failed' });
  }
});

module.exports = router;


