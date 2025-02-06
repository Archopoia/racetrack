import express from "express";
import { sessions } from "../data.js";
import { v4 as uuidv4 } from "uuid"; // unique IDs

const router = express.Router();
let io; // We'll store the Socket.IO instance here

// Expose a function to set the Socket.IO instance
export function setSocketIO(socketIO) {
    io = socketIO;
}

// POST endpoint to create a race session
router.post("/", (req, res) => {
    console.log("Received request body:", req.body);

    // We expect these fields from the client:
    // session_id, session_status, race_mode, session_start_time, drivers
    const { session_id, session_status, race_mode, session_start_time, drivers } = req.body;

    // Validate input
    if (!session_id || !session_status || !race_mode || !session_start_time) {
        return res.status(400).json({ message: "Invalid input" });
    }

    // Create a new race session object
    // We could also use uuidv4() if we want a random internal ID
    // but here we trust the client-sent 'session_id' as the unique key
    const newSession = {
        session_id, // the unique identifier from the client
        session_status,
        race_mode,
        session_start_time,
        drivers: drivers || [],
    };

    sessions.push(newSession);

    // Emit event if socket exists
    if (io) {
        io.emit("raceSessionCreated", newSession);
    }

    return res.status(201).json(newSession);
});

// GET endpoint: returns entire sessions array
router.get("/", (req, res) => {
    return res.json(sessions);
});

// DELETE endpoint
router.delete("/:session_id", (req, res) => {
    const { session_id } = req.params;
    const index = sessions.findIndex((session) => session.session_id === session_id);
    if (index === -1) {
        return res.status(404).json({ message: "Session not found" });
    }

    sessions.splice(index, 1);

    if (io) {
        io.emit("raceSessionDeleted", session_id);
    }

    return res.status(200).json({ message: "Session deleted" });
});

// PUT endpoint to update a session
router.put("/:session_id", (req, res) => {
    const { session_id } = req.params;
    const { session_status, race_mode, session_start_time, drivers } = req.body;

    const sessionIndex = sessions.findIndex((s) => s.session_id === session_id);
    if (sessionIndex === -1) {
        return res.status(404).json({ message: "Session not found" });
    }

    const existingSession = sessions[sessionIndex];
    if (session_status !== undefined) existingSession.session_status = session_status;
    if (race_mode !== undefined) existingSession.race_mode = race_mode;
    if (session_start_time !== undefined) existingSession.session_start_time = session_start_time;

    if (Array.isArray(drivers)) {
        existingSession.drivers = drivers;
    }

    sessions[sessionIndex] = existingSession;

    // Broadcast the updated session
    if (io) {
        io.emit("raceSessionUpdated", existingSession);
    }

    // If the session changed to 'started', broadcast next session
    if (session_status === "started" && io) {
        const nextIndex = sessionIndex + 1;
        if (nextIndex < sessions.length) {
            const nextSession = sessions[nextIndex];
            if (nextSession) {
                io.emit("nextRaceChange", nextSession);
            }
        }
    }

    return res.status(200).json(existingSession);
});

// Export the router as the default export
export default router;
