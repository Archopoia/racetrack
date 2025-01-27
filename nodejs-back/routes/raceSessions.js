const express = require('express');
const { sessions } = require('../data');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid'); // unique IDs

const router = express.Router();
let io; // We'll store the Socket.IO instance here

// Expose a function to set the Socket.IO instance
function setSocketIO(socketIO) {
    io = socketIO;
}

// POST endpoint to create a race session
router.post('/', (req, res) => {
    console.log('Received request body:', req.body);
    const { session_id, session_status, race_mode, date, drivers } = req.body;

    // Validate input
    if (!session_id || !session_status || !race_mode || !date) {
        return res.status(400).json({ message: 'Invalid input' });
    }

    // Create a new race session with a unique 'id'
    const newSession = {
        id: uuidv4(),
        session_id,
        session_status,
        race_mode,
        date,
        drivers: drivers || []
    };

    sessions.push(newSession);

    // Emit event if socket exists
    if (io) {
        io.emit('raceSessionCreated', newSession);
    }

    return res.status(201).json(newSession);
});

// GET endpoint: returns entire sessions array
router.get('/', (req, res) => {
    return res.json(sessions);
});

// DELETE endpoint
router.delete('/:id', (req, res) => {
    const { id } = req.params;
    const index = sessions.findIndex(session => session.id === id);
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

    const sessionIndex = sessions.findIndex(s => s.id === id);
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

    // Broadcast the updated session
    if (io) {
        io.emit('raceSessionUpdated', existingSession);
    }

    // If the session changed to 'started', broadcast next session
    if (session_status === 'started' && io) {
        const nextIndex = sessionIndex + 1;
        if (nextIndex < sessions.length) {
            const nextSession = sessions[nextIndex];
            if (nextSession) {
                io.emit('nextRaceChange', nextSession);
            }
        }
    }

    return res.status(200).json(existingSession);
});

module.exports = {
    router,
    setSocketIO
};
