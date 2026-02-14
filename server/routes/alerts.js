const express = require('express');
const { auth } = require('../middleware/auth');
const Alert = require('../models/Alert');
const User = require('../models/User');
const router = express.Router();
const { sendSms } = require('../services/sms');

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

// POST /api/alerts - create an alert (admin only)
router.post('/', auth(true), requireAdmin, async (req, res) => {
  try {
    const { title, message, severity = 'info', scope = 'global', city = '' } = req.body || {};
    if (!title || !message) return res.status(400).json({ error: 'title and message are required' });
    if (scope === 'city' && !city) return res.status(400).json({ error: 'city is required for city scope' });
    const creator = await User.findById(req.user.id).select('_id');
    if (!creator) return res.status(404).json({ error: 'Creator not found' });
    const alert = await Alert.create({ title, message, severity, scope, city: scope === 'city' ? city : '', createdBy: creator._id });

    // broadcast over socket.io
    const io = req.app.get('io');
    const payload = {
      id: alert._id,
      title: alert.title,
      message: alert.message,
      severity: alert.severity,
      scope: alert.scope,
      city: alert.city,
      ts: alert.createdAt
    };
    if (io) {
      if (scope === 'global') {
        io.to('global').emit('alert:new', payload);
      } else if (scope === 'city' && city) {
        io.to(`city:${city}`).emit('alert:new', payload);
      }
    }

    // SMS dispatch (best-effort)
    try {
      const smsQuery = scope === 'city' ? { 'location.city': city } : {};
      const recipients = await User.find({ ...smsQuery, phone: { $exists: true, $ne: '' } })
        .select('phone name location')
        .lean();
      const smsBody = `[${(severity||'info').toUpperCase()}] ${title}\n${message}${scope==='city' && city ? `\nCity: ${city}` : ''}`.slice(0, 480);
      console.log(`[ALERT] SMS dispatch: scope=${scope}${scope==='city' ? ` city=${city}` : ''} recipients=${recipients?.length || 0}`);
      // fire-and-forget with summary logging when done
      Promise.allSettled((recipients || []).map(r => sendSms(r.phone, smsBody)))
        .then(results => {
          const ok = results.filter(r => r.status === 'fulfilled' && r.value && r.value.ok).length;
          const failed = (results?.length || 0) - ok;
          console.log(`[ALERT] SMS results: success=${ok} failed=${failed}`);
        })
        .catch(err => console.error('[ALERT] SMS dispatch error:', err?.message || err));
    } catch (e) {
      console.error('[ALERT] SMS scheduling error:', e?.message || e);
    }

    res.json({ alert });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create alert' });
  }
});

// GET /api/alerts/feed?scope=global|city&city=City
router.get('/feed', auth(false), async (req, res) => {
  try {
    const { scope = 'global', city } = req.query;
    const filter = {};
    if (scope === 'city') {
      if (!city) return res.status(400).json({ error: 'city is required for city scope' });
      filter.scope = 'city';
      filter.city = city;
    } else {
      filter.scope = 'global';
    }
    const alerts = await Alert.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ alerts });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load alerts' });
  }
});

// GET /api/alerts/my - get admin's recent alerts
router.get('/my', auth(true), requireAdmin, async (req, res) => {
  try {
    const alerts = await Alert.find({ createdBy: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json({ alerts });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load alerts' });
  }
});

// DELETE /api/alerts/:id - delete an alert (admin only)
router.delete('/:id', auth(true), requireAdmin, async (req, res) => {
  try {
    const alert = await Alert.findOne({ _id: req.params.id, createdBy: req.user.id });
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    await Alert.findByIdAndDelete(req.params.id);
    
    // Broadcast deletion over socket.io
    const io = req.app.get('io');
    if (io) {
      if (alert.scope === 'global') {
        io.to('global').emit('alert:deleted', { id: alert._id });
      } else if (alert.scope === 'city' && alert.city) {
        io.to(`city:${alert.city}`).emit('alert:deleted', { id: alert._id });
      }
    }
    
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to delete alert' });
  }
});

module.exports = router;


