const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const ChatMessage = require('./models/ChatMessage');
const User = require('./models/User');
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Respect proxy headers for correct client IP detection (for rate limiting)
app.set('trust proxy', 1);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3000 // limit each IP to 3000 requests per windowMs (relaxed for dev)
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Debug logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/envirovision')
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'EnviroVision API is running',
    timestamp: new Date().toISOString()
  });
});

// API routes will be added here
app.use('/api/auth', require('./routes/auth'));
app.use('/api/weather', require('./routes/weather'));
app.use('/api/pollution', require('./routes/pollution'));
// app.use('/api/news', require('./routes/news'));
app.use('/api/community', require('./routes/community'));
app.use('/api/geocode', require('./routes/geocode'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/proxy', require('./routes/proxy'));
app.use('/api/translate', require('./routes/translate'));
app.use('/api/events', require('./routes/events'));
// app.use('/api/predictions', require('./routes/predictions')); // Deprecated

// app.use('/api/hazards', require('./routes/hazards'));
app.use('/api/verification', require('./routes/verification'));
app.use('/api/news', require('./routes/newsRoutes'));
// Serve uploaded files with permissive CORP so they can be embedded cross-origin (client dev server)
const uploadsDir = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsDir, {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  }
}));
// Upload routes
app.use('/api/uploads', require('./routes/uploads'));

// Error handling middleware
// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  const statusCode = err.statusCode || 500;
  const status = err.status || 'error';

  res.status(statusCode).json({
    status,
    message: err.message || 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack, error: err })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true
  }
});

// Initialize EnviroBot Alert Service
const alertService = require('./services/alertService');
alertService.start(io);

// make io available to routes
// make io available to routes
app.set('io', io);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '') || '';
  if (!token) {
    console.log('[Socket.IO] Guest connection attempt');
    return next();
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    socket.user = payload;
    console.log('[Socket.IO] Authenticated user:', payload.email);
  } catch (e) {
    console.warn('[Socket.IO] Token verification failed:', e.message);
  }
  next();
});

io.on('connection', async (socket) => {
  console.log('[Socket.IO] New connection:', socket.id);
  const userPayload = socket.user || { guest: true };
  let userDoc = null;
  if (userPayload && userPayload.id) {
    userDoc = await User.findById(userPayload.id).lean();
  }
  const city = userDoc?.location?.city || 'Unknown';
  const region = userDoc?.location?.region || city; // Fallback to city if no region

  // Join rooms
  socket.join('global');
  if (region && region !== 'Unknown') socket.join(`region:${region}`);

  // Send recent messages for rooms
  async function sendRecent(roomType, roomKey) {
    const messages = await ChatMessage.find({ roomType, roomKey }).sort({ createdAt: -1 }).limit(50).lean();
    socket.emit('chat:history', { roomType, roomKey, messages: messages.reverse() });
  }
  await sendRecent('global', 'global');
  if (region && region !== 'Unknown') await sendRecent('region', region);

  socket.on('chat:send', async (data) => {
    const { roomType, text, media } = data || {};
    if ((!text || !text.trim()) && (!Array.isArray(media) || media.length === 0)) return;
    if (!roomType) return;

    // Determine key: global -> global, region -> region name
    const roomKey = roomType === 'global' ? 'global' : (userDoc?.location?.region || userDoc?.location?.city || 'Unknown');
    const authorId = userPayload?.id || null;
    const authorSnapshot = {
      name: userDoc?.name || 'Guest',
      location: { city: userDoc?.location?.city || 'Unknown', country: userDoc?.location?.country || '' }
    };
    const sanitizedMedia = (Array.isArray(media) ? media : [])
      .filter(m => m && typeof m.url === 'string' && typeof m.type === 'string')
      .map(m => ({ url: m.url, type: m.type === 'video' ? 'video' : 'image' }));
    const message = new ChatMessage({
      roomType,
      roomKey,
      author: authorId,
      authorSnapshot,
      text: text?.trim(),
      media: sanitizedMedia
    });

    await message.save();

    // Broadcast to room
    const targetRoom = roomType === 'global' ? 'global' : `region:${roomKey}`;
    io.to(targetRoom).emit('chat:new', message);
  });

  socket.on('disconnect', () => { });
});

server.listen(PORT, () => {
  console.log(`EnviroVision server running on port ${PORT}`);
});
