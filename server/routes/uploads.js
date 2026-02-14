const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { auth } = require('../middleware/auth');

const router = express.Router();

const uploadsRoot = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsRoot)) {
  fs.mkdirSync(uploadsRoot, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsRoot),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '');
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${safeBase || 'file'}-${unique}${ext}`);
  }
});

function fileFilter(req, file, cb) {
  const allowed = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/ogg'
  ];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Unsupported file type'));
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024, files: 5 }
});

router.post('/chat', auth.optional || ((req, res, next) => next()), upload.array('files', 5), (req, res) => {
  const files = req.files || [];
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const items = files.map((f) => ({
    url: `${baseUrl}/uploads/${f.filename}`,
    type: f.mimetype.startsWith('video') ? 'video' : 'image'
  }));
  res.json({ media: items });
});

module.exports = router;


