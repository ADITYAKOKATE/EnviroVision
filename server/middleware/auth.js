const jwt = require('jsonwebtoken');

function auth(required = true) {
  return function(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      if (required) return res.status(401).json({ error: 'Unauthorized' });
      req.user = null; return next();
    }
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
      req.user = payload;
      return next();
    } catch (e) {
      if (required) return res.status(401).json({ error: 'Invalid token' });
      req.user = null; return next();
    }
  }
}

module.exports = { auth };


