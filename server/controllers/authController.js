const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const User = require('../models/User');
const AppError = require('../utils/appError');

const signToken = (user) => {
    const payload = {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role
    };
    return jwt.sign(payload, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
};

// Zod Schemas
const signupSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    location: z.object({
        city: z.string().optional(),
        country: z.string().optional(),
        lat: z.number().optional(),
        lon: z.number().optional()
    }).optional(),
    phone: z.string().optional()
});

const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required')
});

exports.signup = async (req, res, next) => {
    try {
        const validatedData = signupSchema.parse(req.body);
        const { name, email, password, location, phone } = validatedData;

        const exists = await User.findOne({ email: email.toLowerCase() });
        if (exists) {
            return next(new AppError('Email already in use.', 409));
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email: email.toLowerCase(),
            passwordHash,
            location: location || {},
            phone: phone || ''
        });

        const token = signToken(user);
        res.status(201).json({
            status: 'success',
            token,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    location: user.location,
                    phone: user.phone
                }
            }
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return next(new AppError(error.errors[0].message, 400));
        }
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const lowerEmail = email.toLowerCase();

        // Special admin bootstrap
        if (lowerEmail === 'admin@gmail.com' && password === 'admin1234') {
            let adminUser = await User.findOne({ email: lowerEmail });
            if (!adminUser) {
                const passwordHash = await bcrypt.hash(password, 10);
                adminUser = await User.create({
                    name: 'Administrator',
                    email: lowerEmail,
                    passwordHash,
                    role: 'admin',
                    location: {}
                });
            } else if (adminUser.role !== 'admin') {
                adminUser.role = 'admin';
                await adminUser.save();
            }
            const token = signToken(adminUser);
            return res.json({
                status: 'success',
                token,
                data: {
                    user: {
                        id: adminUser._id,
                        name: adminUser.name,
                        email: adminUser.email,
                        role: adminUser.role,
                        location: adminUser.location
                    }
                }
            });
        }

        const user = await User.findOne({ email: lowerEmail });
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return next(new AppError('Invalid credentials.', 401));
        }

        const token = signToken(user);
        res.json({
            status: 'success',
            token,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    location: user.location,
                    phone: user.phone
                }
            }
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return next(new AppError(error.errors[0].message, 400));
        }
        next(error);
    }
};

exports.guestLogin = (req, res) => {
    const payload = { guest: true };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '2d' });
    res.json({
        status: 'success',
        token,
        data: {
            user: { id: null, name: 'Guest', email: '', guest: true }
        }
    });
};

exports.getMe = async (req, res, next) => {
    try {
        if (!req.user || req.user.guest) {
            return res.json({ status: 'success', data: { user: { guest: true } } });
        }

        const user = await User.findById(req.user.id).lean();
        if (!user) {
            return next(new AppError('User not found', 404));
        }

        res.json({
            status: 'success',
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    location: user.location,
                    phone: user.phone
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateMe = async (req, res, next) => {
    try {
        const { name, email, phone, location } = req.body;
        const updates = {};
        if (name) updates.name = name;
        if (email) updates.email = email;
        if (phone) updates.phone = phone;

        // Smart Location Update
        if (location) {
            updates.location = { ...location };

            // If coordinates provided, try to resolve City & Region
            if (location.lat && location.lon) {
                try {
                    const axios = require('axios');
                    const { getRegionForCity } = require('../utils/regionMapper');

                    // 1. Reverse Geocode (Nominatim)
                    const geoRes = await axios.get('https://nominatim.openstreetmap.org/reverse', {
                        params: { lat: location.lat, lon: location.lon, format: 'json', addressdetails: 1 },
                        headers: { 'User-Agent': 'EnviroVision/1.0' },
                        timeout: 4000
                    });

                    if (geoRes.data && geoRes.data.address) {
                        const addr = geoRes.data.address;

                        // Prioritize granular location (suburb/neighbourhood) over broad city
                        // This ensures "Khargar" is detected instead of "Panvel"
                        const city = addr.suburb || addr.neighbourhood || addr.quarter ||
                            addr.city || addr.town || addr.village || addr.city_district;
                        const country = addr.country || 'India';

                        if (city) {
                            updates.location.city = city;
                            updates.location.country = country;

                            // 2. Map to Region
                            updates.location.region = getRegionForCity(city);
                        }
                    }
                } catch (e) {
                    console.warn('[ProfileUpdate] Geo-resolution failed:', e.message);
                    // Fallback: if city provided manually, use it to map region
                    if (location.city) {
                        const { getRegionForCity } = require('../utils/regionMapper');
                        updates.location.region = getRegionForCity(location.city);
                    }
                }
            } else if (location.city) {
                // Manual city entry
                const { getRegionForCity } = require('../utils/regionMapper');
                updates.location.region = getRegionForCity(location.city);
            }
        }

        const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });

        res.json({
            status: 'success',
            data: { user }
        });
    } catch (error) {
        next(error);
    }
};
