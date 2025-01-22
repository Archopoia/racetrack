import express, { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();

router.post('/receptionist', async (req: Request, res: Response) => {
  const { key } = req.body;

  if (key !== process.env.RECEPTIONIST_KEY) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return res.status(401).json({ success: false, message: 'Invalid access key' });
  }

  const token = jwt.sign({ role: 'receptionist' }, process.env.JWT_SECRET!, { expiresIn: '8h' });
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 8 * 60 * 60 * 1000 // 8 hours
  });

  res.json({ success: true });
});

router.get('/check', authMiddleware, (req, res) => {
  res.json({ success: true });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  // Validate user credentials (this is just a placeholder)
  if (username === 'your_username' && password === 'your_password') {
    const token = jwt.sign({ role: 'user' }, process.env.JWT_SECRET!, { expiresIn: '1h' });

    // Set the token in cookies
    res.cookie('token', token, { httpOnly: true });
    return res.status(200).json({ message: 'Login successful' });
  }

  return res.status(401).json({ message: 'Invalid credentials' });
});

export default router;