const express = require('express');
const jwt = require('jsonwebtoken');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/receptionist', async (req, res) => {
  const { key } = req.body;

  // 500ms delay if invalid key
  if (key !== process.env.RECEPTIONIST_KEY) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return res.status(401).json({ success: false, message: 'Invalid access key' });
  }

  // Generate JWT for receptionist
  const token = jwt.sign({ role: 'receptionist' }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 8 * 60 * 60 * 1000 // 8 hours
  });

  return res.json({ success: true });
});

// Simple route to check if the token is valid
router.get('/check', authMiddleware, (req, res) => {
  return res.json({ success: true });
});

// Placeholder login route
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  // Validate user credentials (just a placeholder)
  if (username === 'your_username' && password === 'your_password') {
    const token = jwt.sign({ role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.cookie('token', token, { httpOnly: true });
    return res.status(200).json({ message: 'Login successful' });
  }

  return res.status(401).json({ message: 'Invalid credentials' });
});

module.exports = router;
