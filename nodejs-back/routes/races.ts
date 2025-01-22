import express from 'express';
import { authMiddleware } from '../middleware/auth';
import type { RaceSession } from '../types/race';

const router = express.Router();

let races: RaceSession[] = []; // In-memory storage for races

// GET route for fetching races
router.get('/', async (req, res) => {
  res.json(races.filter(race => race.status === 'upcoming'));
});

// POST route for creating a new race
router.post('/', authMiddleware, async (req, res) => {
  const newRace: RaceSession = {
    id: Math.random().toString(36).substr(2, 9),
    ...req.body,
    createdAt: new Date()
  };

  races.push(newRace);
  res.status(201).json(newRace);
});

export default router;