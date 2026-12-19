import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export async function register(req, res, next) {
  try {
    const { name, email, password, profile } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password,
      profile: profile || {},
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.json({ user: req.user.toSafeObject() });
}

export async function updateProfile(req, res, next) {
  try {
    const allowedFields = [
      'educationStage',
      'currentQualification',
      'interests',
      'preferredDirection',
      'budgetConstraint',
      'location',
      'careerGoals',
      'preferredLanguage',
    ];

    const updates = {};
    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      req.user.name = req.body.name.trim();
    }

    const incomingProfile = req.body.profile || req.body;
    for (const field of allowedFields) {
      if (incomingProfile[field] !== undefined) {
        if (field === 'interests' && typeof incomingProfile[field] === 'string') {
          updates[`profile.${field}`] = incomingProfile[field]
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);
        } else {
          updates[`profile.${field}`] = incomingProfile[field];
        }
      }
    }

    Object.entries(updates).forEach(([path, value]) => {
      req.user.set(path, value);
    });

    await req.user.save();
    res.json({ user: req.user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}
