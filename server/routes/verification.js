const express = require('express');
const router = express.Router();
const mlService = require('../services/mlService');

// POST /api/verification/news
router.post('/news', async (req, res) => {
    const { title, content, source } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const result = await mlService.verifyNews(title, content || '', source || 'Unknown');
    res.json(result);
});

module.exports = router;
