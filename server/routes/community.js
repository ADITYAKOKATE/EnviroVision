const express = require('express');
const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const router = express.Router();

// Helpers
function toObjectId(id) {
  try { return new mongoose.Types.ObjectId(id); } catch { return null; }
}

// POST /api/community/posts
router.post('/posts', auth(true), async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select('role name location').lean();
    if (!me || (me.role !== 'org' && me.role !== 'admin')) return res.status(403).json({ error: 'Only organizations or admin can post' });
    const { text, media, scope = 'global', city = '' } = req.body;
    const post = await Post.create({
      author: req.user.id,
      text: text || '',
      media: Array.isArray(media) ? media : [],
      scope: scope === 'city' ? 'city' : 'global',
      targetCity: scope === 'city' ? String(city || '').trim() : ''
    });
    const populated = await post.populate('author', 'name location role');
    res.json({ post: populated });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// GET /api/community/posts - feed (supports query params: scope=global|following|city&city=CityName)
router.get('/posts', auth(false), async (req, res) => {
  try {
    const { scope = 'global', city } = req.query;
    const match = {};

    // Restrict to organization authors only
    let orgUserIds = [];
    if (scope === 'city' && city) {
      const orgUsersInCity = await User.find({ role: 'org', 'location.city': city }).select('_id').lean();
      orgUserIds = orgUsersInCity.map(u => u._id);
    } else if (scope === 'following' && req.user && !req.user.guest) {
      const me = await User.findById(req.user.id).select('following').lean();
      const followingOrg = await User.find({ _id: { $in: me?.following || [] }, role: 'org' }).select('_id').lean();
      orgUserIds = followingOrg.map(u => u._id);
      // also include my own posts if I am org
      const meDoc = await User.findById(req.user.id).select('role').lean();
      if (meDoc?.role === 'org') orgUserIds.push(req.user.id);
    } else {
      const allOrgs = await User.find({ role: 'org' }).select('_id').lean();
      orgUserIds = allOrgs.map(u => u._id);
    }

    match.author = { $in: orgUserIds };
    if (scope === 'city') {
      if (!city) return res.status(400).json({ error: 'city is required for city scope' });
      const usersInCity = await User.find({ 'location.city': city }).select('_id').lean();
      match.author = { $in: usersInCity.map(u => u._id) };
    } else if (scope === 'following' && req.user && !req.user.guest) {
      const me = await User.findById(req.user.id).select('following').lean();
      match.author = { $in: [...(me?.following || []), toObjectId(req.user.id)].filter(Boolean) };
    }
    // Include admin or org posts targeted to a city when city scope is chosen
    if (scope === 'city' && city) {
      match.$or = [
        match.author ? { author: match.author } : {},
        { scope: 'city', targetCity: city }
      ].filter(Boolean);
      delete match.author; // handled in $or
    } else if (scope === 'global') {
      match.$or = [
        match.author ? { author: match.author } : null,
        { scope: 'global' },
        { scope: { $exists: false } }
      ].filter(Boolean);
      delete match.author;
    }

    const posts = await Post.find(match)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('author', 'name location role')
      .lean();
    res.json({ posts });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// POST /api/community/posts/:id/like
router.post('/posts/:id/like', auth(true), async (req, res) => {
  const { id } = req.params;
  const post = await Post.findByIdAndUpdate(
    id,
    { $addToSet: { likes: req.user.id } },
    { new: true }
  ).populate('author', 'name location role');
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json({ post });
});

// POST /api/community/posts/:id/unlike
router.post('/posts/:id/unlike', auth(true), async (req, res) => {
  const { id } = req.params;
  const post = await Post.findByIdAndUpdate(
    id,
    { $pull: { likes: req.user.id } },
    { new: true }
  ).populate('author', 'name location role');
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json({ post });
});

// Comments
router.post('/posts/:id/comments', auth(true), async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Text is required' });
    const { id } = req.params;
    const comment = await Comment.create({ post: id, author: req.user.id, text });
    await Post.findByIdAndUpdate(id, { $inc: { commentsCount: 1 } });
    const populated = await comment.populate('author', 'name location role');
    res.json({ comment: populated });
  } catch (e) {
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

router.get('/posts/:id/comments', auth(false), async (req, res) => {
  try {
    const { id } = req.params;
    const comments = await Comment.find({ post: id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('author', 'name location role')
      .lean();
    res.json({ comments });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Follow / Unfollow
router.post('/users/:id/follow', auth(true), async (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot follow yourself' });
  await User.findByIdAndUpdate(req.user.id, { $addToSet: { following: targetId } });
  await User.findByIdAndUpdate(targetId, { $addToSet: { followers: req.user.id } });
  res.json({ ok: true });
});

router.post('/users/:id/unfollow', auth(true), async (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot unfollow yourself' });
  await User.findByIdAndUpdate(req.user.id, { $pull: { following: targetId } });
  await User.findByIdAndUpdate(targetId, { $pull: { followers: req.user.id } });
  res.json({ ok: true });
});

router.get('/users/:id/profile', auth(false), async (req, res) => {
  const u = await User.findById(req.params.id).select('name location followers following').lean();
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json({
    user: {
      id: u._id,
      name: u.name,
      location: u.location,
      followersCount: (u.followers || []).length,
      followingCount: (u.following || []).length
    }
  });
});

// GET /api/community/posts/my - get admin's recent posts
router.get('/posts/my', auth(true), async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select('role').lean();
    if (!me || me.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    const posts = await Post.find({ author: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('author', 'name location role')
      .lean();
    res.json({ posts });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// DELETE /api/community/posts/:id - delete a post (admin only)
router.delete('/posts/:id', auth(true), async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select('role').lean();
    if (!me || me.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    const post = await Post.findOne({ _id: req.params.id, author: req.user.id });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    await Post.findByIdAndDelete(req.params.id);
    // Also delete associated comments
    await Comment.deleteMany({ post: req.params.id });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

// TEST ROUTE (Dev only)
router.post('/test-alert', auth(true), async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const alertService = require('../services/alertService');
  await alertService.runCycle();
  res.json({ success: true, message: 'Alert cycle triggered' });
});

module.exports = router;
