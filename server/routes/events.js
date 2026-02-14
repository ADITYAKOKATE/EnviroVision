const express = require('express');
const { auth } = require('../middleware/auth');
const eventController = require('../controllers/eventController');
const router = express.Router();

router.get('/', eventController.getAllEvents);
router.post('/', auth(true), eventController.createEvent);
router.put('/:id/rsvp', auth(true), eventController.rsvpEvent);

module.exports = router;
