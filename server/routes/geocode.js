const express = require('express');
const axios = require('axios');
const router = express.Router();

// GET /api/geocode/suggest?query=del
router.get('/suggest', async (req, res) => {
  const q = (req.query.query || '').trim();
  const limit = Math.min(parseInt(req.query.limit || '6', 10), 10);
  const key = process.env.OPENWEATHER_API_KEY;
  if (!q) return res.status(400).json({ error: 'query is required' });
  if (!key) return res.status(500).json({ error: 'Missing OPENWEATHER_API_KEY. Set it in server/.env' });
  try {
    const resp = await axios.get('https://api.openweathermap.org/geo/1.0/direct', {
      params: { q, limit, appid: key }
    });
    const items = (resp.data || []).map(x => ({
      name: x.name,
      state: x.state || '',
      country: x.country || '',
      lat: x.lat,
      lon: x.lon
    }));
    res.json({ suggestions: items });
  } catch (e) {
    res.status(e?.response?.status || 500).json({ error: e?.response?.data?.message || 'Failed to fetch suggestions' });
  }
});

module.exports = router;


