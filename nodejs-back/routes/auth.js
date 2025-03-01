import express from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import authMiddleware from "../middleware/auth.js";

dotenv.config();

const router = express.Router();

// Environment-based keys for role-based login
const users = {
  receptionist: process.env.RECEPTIONIST_KEY,
  security: process.env.SECURITY_KEY,
  tracker: process.env.TRACKER_KEY,
};

// Token generator (default expiry 8h)
const generateToken = (role, expiresIn = "8h") => {
  return jwt.sign({ role }, process.env.JWT_SECRET, { expiresIn });
};

// Function to handle token response
const sendTokenResponse = (res, role, token) => {
  return res.json({ success: true, role, token }); // Send token only (no cookie)
};

// Function to handle invalid credentials
const handleInvalidCredentials = async (res, message) => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return res.status(401).json({ message });
};

/**
 * Unified login endpoint.
 */
router.post("/login", async (req, res) => {
  const { role, key, username, password } = req.body;

  // If username/password are provided, use placeholder login (for non-role users)
  if (username && password) {
    if (username === "your_username" && password === "your_password") {
      const token = generateToken("user", "1h");
      return sendTokenResponse(res, "user", token, 1 * 60 * 60 * 1000); // 1 hour
    } else {
      return handleInvalidCredentials(res, "Invalid credentials");
    }
  }

  // Role & key based login
  if (!role) {
    return res.status(400).json({ message: "Role is required" });
  }

  if (!users[role] || key !== users[role]) {
    return handleInvalidCredentials(res, "Invalid access key");
  }

  const token = generateToken(role);
  return sendTokenResponse(res, role, token, 8 * 60 * 60 * 1000); // 8 hours
});

/**
 * Check endpoint to verify token validity.
 * Uses the authMiddleware to ensure the token is valid.
 */
router.get("/check", authMiddleware(), (req, res) => {
  return res.json({ success: true, user: req.user });
});

/**
 * Logout endpoint.
 */
router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  return res.status(200).json({ message: "Logged out successfully" });
});

/**
 * Protected routes with role-based access control
 */

// 🔹 Receptionist can access Front Desk
router.get("/front-desk", authMiddleware(["receptionist"]), (req, res) => {
  res.json({ message: "Welcome! You have access to the front desk interface." });
});

// 🔹 Only Security can access Security Dashboard
router.get("/security-dashboard", authMiddleware(["security"]), (req, res) => {
  res.json({ message: "Welcome, Security! You have access to the dashboard." });
});

// 🔹 Only Trackers can access the Tracker Panel
router.get("/tracker-panel", authMiddleware(["tracker"]), (req, res) => {
  res.json({ message: "Welcome, Tracker! You can access the tracker panel." });
});

export default router;