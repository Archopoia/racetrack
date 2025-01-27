// routes/raceSessions.ts
import express from 'express';
import { sessions } from '../data'; // Import your in-memory data structure
import { Server } from 'socket.io'; // Import Socket.IO
import { v4 as uuidv4 } from 'uuid'; // <-- for generating unique IDs

const router = express.Router();
let io: Server | undefined; // or let io: any if you're not using TypeScript

// Function to set the Socket.IO instance
export const setSocketIO = (socketIO: Server) => {
    io = socketIO;
};

// POST endpoint to create a race session
router.post('/', (req, res) => {
    console.log('Received request body:', req.body);
    const { session_id, session_status, race_mode, date, drivers } = req.body;

    // Validate input
    if (!session_id || !session_status || !race_mode || !date) {
        return res.status(400).json({ message: 'Invalid input' });
    }

    // Create a new race session with a genuine unique 'id'
    const newSession = {
        id: uuidv4(),
        session_id,
        session_status,
        race_mode,
        date,
        drivers: drivers || []
    };

    sessions.push(newSession);

    // Emit an event to notify connected clients
    if (io) {
        io.emit('raceSessionCreated', newSession);
    }

    res.status(201).json(newSession);
});

// GET endpoint to fetch all race sessions
router.get('/', (req, res) => {
    res.json(sessions); // Return the entire sessions array; front end can filter if needed
});

// DELETE endpoint to remove a specific race session
router.delete('/:id', (req, res) => {
    const { id } = req.params;
    const index = sessions.findIndex((session) => session.id === id);
    if (index === -1) {
        return res.status(404).json({ message: 'Session not found' });
    }

    sessions.splice(index, 1);
    if (io) {
        io.emit('raceSessionDeleted', id);
    }

    return res.status(200).json({ message: 'Session deleted' });
});

// PUT endpoint to update a session
router.put('/:id', (req, res) => {
    const { id } = req.params;
    const { session_status, race_mode, date, drivers } = req.body;

    const sessionIndex = sessions.findIndex((s) => s.id === id);
    if (sessionIndex === -1) {
        return res.status(404).json({ message: 'Session not found' });
    }

    const existingSession = sessions[sessionIndex];

    if (session_status !== undefined) existingSession.session_status = session_status;
    if (race_mode !== undefined) existingSession.race_mode = race_mode;
    if (date !== undefined) existingSession.date = date;

    if (Array.isArray(drivers)) {
        existingSession.drivers = drivers;
    }

    sessions[sessionIndex] = existingSession;

    // 1) Broadcast the update
    if (io) {
        io.emit('raceSessionUpdated', existingSession);
    }

    // 2) If the session_status is changed to 'started', find the subsequent session
    if (session_status === 'started' && io) {
        const nextIndex = sessionIndex + 1;
        if (nextIndex < sessions.length) {
            const nextSession = sessions[nextIndex];
            if (nextSession) {
                // Emit an event instructing next-race page to switch
                io.emit('nextRaceChange', nextSession);
            }
        }
    }

    return res.status(200).json(existingSession);
});

export default router;
