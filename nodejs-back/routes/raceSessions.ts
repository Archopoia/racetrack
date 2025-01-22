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
    console.log('Received request body:', req.body); // Log the request body
    const { session_id, session_status, race_mode, date, drivers } = req.body;

    // Validate input
    if (!session_id || !session_status || !race_mode || !date) {
        return res.status(400).json({ message: 'Invalid input' });
    }

    // Create a new race session with a genuine unique 'id'
    const newSession = {
        id: uuidv4(),             // <-- Use a real unique ID
        session_id,
        session_status,
        race_mode,
        date,
        drivers: drivers || []    // in case drivers array is passed
    };

    // Save to in-memory data structure
    sessions.push(newSession);

    // Emit an event to notify connected clients
    if (io) {
        io.emit('raceSessionCreated', newSession);
    }

    // Respond with the created session
    res.status(201).json(newSession);
});

// GET endpoint to fetch all race sessions
router.get('/', (req, res) => {
    res.json(sessions); // Return the entire sessions array
});

// DELETE endpoint to remove a specific race session
router.delete('/:id', (req, res) => {
    // This param name (`:id`) must match what you're using in the frontend
    const { id } = req.params;

    // Find the race session in memory
    const index = sessions.findIndex((session) => session.id === id);
    if (index === -1) {
        return res.status(404).json({ message: 'Session not found' });
    }

    // Remove it
    sessions.splice(index, 1);

    if (io) {
        io.emit('raceSessionDeleted', id);
    }

    // Return success
    return res.status(200).json({ message: 'Session deleted' });
});

router.put('/:id', (req, res) => {
    const { id } = req.params;
    // request body might contain partial or full data
    const { session_status, race_mode, date, drivers } = req.body;

    // Find the existing session in memory
    const sessionIndex = sessions.findIndex((s) => s.id === id);
    if (sessionIndex === -1) {
        return res.status(404).json({ message: 'Session not found' });
    }

    // Update the existing session with any fields provided
    const existingSession = sessions[sessionIndex];

    if (session_status !== undefined) existingSession.session_status = session_status;
    if (race_mode !== undefined) existingSession.race_mode = race_mode;
    if (date !== undefined) existingSession.date = date;

    // If you want to replace drivers entirely in one go:
    if (Array.isArray(drivers)) {
        existingSession.drivers = drivers;
    }

    // Save back to the array
    sessions[sessionIndex] = existingSession;

    // Optionally emit a socket event if you want to broadcast changes
    if (io) {
        io.emit('raceSessionUpdated', existingSession);
    }

    return res.status(200).json(existingSession);
});


export default router;
