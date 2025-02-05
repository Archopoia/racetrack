import express from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const router = express.Router();
const users = {
  receptionist: process.env.RECEPTIONIST_KEY,
  security: process.env.SECURITY_KEY,
  tracker: process.env.TRACKER_KEY,
};

const generateToken = (role) => {
  return jwt.sign({ role }, process.env.JWT_SECRET, { expiresIn: "8h" });
};

router.post("/login", (req, res) => {
  const { role, key } = req.body;

  if (!users[role] || key !== users[role]) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = generateToken(role);

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
  });

  return res.json({ success: true, role, token });
});

router.get("/check", (req, res) => {
  try {
    let token = req.cookies.token;

    if (!token && req.headers.authorization) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = jwt.verify(token, process.env.JWT_SECRET);
    return res.json({ success: true, user });
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  return res.status(200).json({ message: "Logged out successfully" });
});

export default router;
