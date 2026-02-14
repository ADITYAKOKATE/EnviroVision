const express = require('express');
const axios = require('axios');

const router = express.Router();

// GET /api/proxy/image?url=
router.get('/image', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Missing url' });
  try {
    const resp = await axios.get(url, { responseType: 'stream', headers: { Referer: url } });
    const contentType = resp.headers['content-type'] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    resp.data.pipe(res);
  } catch (err) {
    res.status(502).json({ error: 'Failed to fetch image' });
  }
});

module.exports = router;


