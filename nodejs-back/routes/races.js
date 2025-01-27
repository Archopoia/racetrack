const express = require('express');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// In-memory storage for races (pure JS, no TS interface)
let races = [];

// GET route for fetching races
router.get('/', async (req, res) => {
  // Example: filter for upcoming
  const upcoming = races.filter(race => race.status === 'upcoming');
  res.json(upcoming);
});

// POST route for creating a new race (protected by auth)
router.post('/', authMiddleware, async (req, res) => {
  const newRace = {
    session_id: Math.random().toString(36).substr(2, 9),
    ...req.body,
    createdAt: new Date()
  };

  races.push(newRace);
  return res.status(201).json(newRace);
});

module.exports = router;
