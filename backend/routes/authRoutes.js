import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

// =========================
// REGISTER ROUTE
// =========================
router.post('/register', async (req, res) => {
  const { name, email, password, role, mobile, organization, location } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create and save new user with conditional fields based on role
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role,
      ...(role === 'user' && { mobile }), // Add mobile number for users
      ...(role === 'recycler' && { organization, location }), // Add organization and location for recyclers
    });

    await newUser.save();

    res.status(201).json({ message: 'User registered successfully' });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// =========================
// LOGIN ROUTE
// =========================
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Check user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Match password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Return token + user info including mobile/organization/location based on role
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mobile: user.mobile, // Include mobile number if user
        organization: user.organization, // Include organization if recycler
        location: user.location, // Include location if recycler
      },
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
