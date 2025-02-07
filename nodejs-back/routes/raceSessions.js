import express from "express";
import { DB } from "../connect.js";
import { v4 as uuidv4 } from "uuid"; // Optional, if you want to generate IDs

const router = express.Router();
let io; // We'll store the Socket.IO instance here

// Function to allow the main file to set the Socket.IO instance.
export function setSocketIO(socketIO) {
    io = socketIO;
}

// POST endpoint: Create a new race session (persisted in the DB)
router.post("/", (req, res) => {
    console.log("Received request body:", req.body);
    const { session_id, session_status, race_mode, session_start_time, drivers } = req.body;
    if (!session_id || !session_status || !race_mode || !session_start_time) {
        return res.status(400).json({ message: "Invalid input" });
    }

    const sql = `
    INSERT INTO sessions (
      session_id,
      session_status,
      race_mode,
      session_start_time,
      session_end_time,
      race_start_time,
      race_end_time,
      race_duration,
      remaining_time,
      winner_driver_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
    // For new sessions, these extra fields are null.
    const params = [
        session_id,
        session_status,
        race_mode,
        session_start_time,
        null, // session_end_time
        null, // race_start_time
        null, // race_end_time
        null, // race_duration
        null, // remaining_time
        null  // winner_driver_id
    ];

    DB.run(sql, params, function (err) {
        if (err) {
            console.error("Error inserting session:", err.message);
            return res.status(500).json({ error: err.message });
        }
        // Build the session object to return (drivers are not persisted here)
        const newSession = { session_id, session_status, race_mode, session_start_time, drivers: drivers || [] };
        if (io) {
            io.emit("raceSessionCreated", newSession);
        }
        res.status(201).json(newSession);
    });
});

// GET endpoint: Return all sessions (persisted in the DB)
router.get("/", (req, res) => {
    const sql = `SELECT * FROM sessions`;
    DB.all(sql, [], (err, rows) => {
        if (err) {
            console.error("Error fetching sessions:", err.message);
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json(rows);
    });
});

// DELETE endpoint: Delete a session from the DB
router.delete("/:session_id", (req, res) => {
    const { session_id } = req.params;
    const sql = `DELETE FROM sessions WHERE session_id = ?`;
    DB.run(sql, [session_id], function (err) {
        if (err) {
            console.error("Error deleting session:", err.message);
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: "Session not found" });
        }
        if (io) {
            io.emit("raceSessionDeleted", session_id);
        }
        res.status(200).json({ message: `Session ${session_id} deleted.` });
    });
});

// PUT endpoint: Update a session (and optionally change its session_id)
router.put("/:session_id", (req, res) => {
    const oldSessionId = req.params.session_id;
    // Destructure the new values (including an optional new_session_id) from the request body.
    const { session_status, race_mode, session_start_time, drivers, new_session_id } = req.body;

    let fields = [];
    let params = [];

    if (session_status !== undefined) {
        fields.push("session_status = ?");
        params.push(session_status);
    }
    if (race_mode !== undefined) {
        fields.push("race_mode = ?");
        params.push(race_mode);
    }
    if (session_start_time !== undefined) {
        fields.push("session_start_time = ?");
        params.push(session_start_time);
    }
    if (new_session_id) {
        fields.push("session_id = ?");
        params.push(new_session_id);
    }
    if (fields.length === 0) {
        return res.status(400).json({ error: "No fields to update" });
    }

    const sql = `UPDATE sessions SET ${fields.join(", ")} WHERE session_id = ?`;
    params.push(oldSessionId);

    DB.run(sql, params, function (err) {
        if (err) {
            console.error("Error updating session:", err.message);
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: "Session not found" });
        }
        // Fetch the updated session (using new_session_id if provided)
        const updatedSessionId = new_session_id || oldSessionId;
        DB.get(`SELECT * FROM sessions WHERE session_id = ?`, [updatedSessionId], (err, row) => {
            if (err) {
                console.error("Error fetching updated session:", err.message);
                return res.status(500).json({ error: err.message });
            }
            if (io) {
                io.emit("raceSessionUpdated", row);
            }
            res.status(200).json(row);
        });
    });
});

export default router;
