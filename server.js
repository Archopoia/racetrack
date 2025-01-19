const express = require('express');
const app = express();
const http = require('http').Server(app);
const io = require('socket.io')(http);

// Shared data structures
let races = [];
let currentRace = {
    drivers: [],
    status: 'WAITING',
    lapTimes: {},
    fastestLaps: {}
};

// Authentication middleware
const AUTH_KEYS = {
    frontDesk: process.env.FRONT_DESK_KEY,
    raceControl: process.env.RACE_CONTROL_KEY,
    lapTracker: process.env.LAP_TRACKER_KEY
};

// Serve static files
app.use(express.static('public'));

// Socket.IO connections
io.on('connection', (socket) => {
    // Authentication events
    socket.on('auth', (data) => {
        // Handle auth here
    });

    // Race management events
    socket.on('race:new', (data) => {
        // Name 1's events
    });

    // Race control events
    socket.on('race:start', () => {
        // Name 2's events
    });

    // Lap tracking events
    socket.on('lap:recorded', (data) => {
        // Name 3's events
    });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});