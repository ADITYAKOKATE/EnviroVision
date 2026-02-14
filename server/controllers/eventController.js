const { z } = require('zod');
const Event = require('../models/Event');
const AppError = require('../utils/appError');

const eventSchema = z.object({
    title: z.string().min(5),
    description: z.string().min(10),
    type: z.enum(['plantation', 'cleanup', 'awareness', 'competition', 'other']),
    location: z.object({
        coordinates: z.array(z.number()).length(2),
        address: z.string()
    }),
    startDate: z.string().or(z.date()),
    endDate: z.string().or(z.date()).optional()
});

exports.getAllEvents = async (req, res, next) => {
    try {
        const events = await Event.find().sort({ startDate: 1 }).populate('organizer', 'name email');
        res.json({ status: 'success', data: { events } });
    } catch (error) {
        next(error);
    }
};

exports.createEvent = async (req, res, next) => {
    try {
        const validated = eventSchema.parse(req.body);

        // Ensure user is authenticated (handled by route middleware, but good to check)
        if (!req.user || !req.user.id) return next(new AppError('Not authenticated', 401));

        const event = await Event.create({
            ...validated,
            organizer: req.user.id
        });

        res.status(201).json({ status: 'success', data: { event } });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return next(new AppError(error.errors[0].message, 400));
        }
        next(error);
    }
};

exports.rsvpEvent = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return next(new AppError('Event not found', 404));

        if (event.participants.includes(req.user.id)) {
            return next(new AppError('Already RSVPed', 400));
        }

        event.participants.push(req.user.id);
        await event.save();

        res.json({ status: 'success', message: 'RSVP successful' });
    } catch (error) {
        next(error);
    }
};
