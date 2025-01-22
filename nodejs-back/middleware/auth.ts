import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';

// Extend the Request interface to include cookies and user
export interface AuthRequest extends Request {
  cookies: {
    token?: string; // Optional token property
  };
  user?: { role: string }; // Add user property
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role: string };
    req.user = decoded; // Now this is valid
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};