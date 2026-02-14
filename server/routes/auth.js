const express = require('express');
const { auth } = require('../middleware/auth');
const authController = require('../controllers/authController');
const router = express.Router();

router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.post('/guest', authController.guestLogin);
router.get('/me', auth(false), authController.getMe);
router.put('/me', auth(true), authController.updateMe);

module.exports = router;
