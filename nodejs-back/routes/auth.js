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

/**
 * Unified login endpoint.
 *
 * Supports two modes:
 * 1. Role & key based login (expects { role, key } in the request body).
 * 2. Username & password login (placeholder logic) if { username, password } are provided.
 */
router.post("/login", async (req, res) => {
  const { role, key, username, password } = req.body;

  // If username/password are provided, use placeholder login (for non-role users)
  if (username && password) {
    // Placeholder credential check – replace with your own logic if needed
    if (username === "your_username" && password === "your_password") {
      const token = jwt.sign({ role: "user" }, process.env.JWT_SECRET, { expiresIn: "1h" });
      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 1 * 60 * 60 * 1000, // 1 hour
      });
      return res.status(200).json({ message: "Login successful", token });
    } else {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return res.status(401).json({ message: "Invalid credentials" });
    }
  }

  // Role & key based login: ensure role is provided
  if (!role) {
    return res.status(400).json({ message: "Role is required" });
  }

  // For all roles, if the provided key does not match, delay 500ms then return error
  if (!users[role] || key !== users[role]) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return res.status(401).json({ message: "Invalid credentials" });
  }

  // Generate and send the token
  const token = generateToken(role);
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
  });

  return res.json({ success: true, role, token });
});

/**
 * Check endpoint to verify token validity.
 * Uses the authMiddleware to ensure the token is valid.
 */
router.get("/check", authMiddleware, (req, res) => {
  return res.json({ success: true, user: req.user });
});

/**
 * Logout endpoint.
 * Clears the authentication token cookie.
 */
router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  return res.status(200).json({ message: "Logged out successfully" });
});

export default router;
