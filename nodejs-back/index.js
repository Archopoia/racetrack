import dotenv from "dotenv";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { DB } from "./connect.js";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.js";
import jwt from "jsonwebtoken";
import cors from "cors";
import { setLapTracker } from "./routes/lap-tracker.js";
import { setLeaderboard } from "./routes/leaderboard.js";
import raceRoutes from "./routes/races.js";
import raceSessionsRouter, { setSocketIO } from "./routes/raceSessions.js";
import { raceUpdate } from "./routes/lap-tracker.js";

dotenv.config();

// ---------- ENVIRONMENT VARIABLE CHECK -----------
const REQUIRED_ENV_VARS = [
  "JWT_SECRET",
  "RECEPTIONIST_KEY",
  "SECURITY_KEY",
  "TRACKER_KEY",
];
const missingVars = REQUIRED_ENV_VARS.filter(
  (varName) => !process.env[varName]
);
if (missingVars.length > 0) {
  console.error(
    `❌ ERROR: Missing required environment variables: ${missingVars.join(
      ", "
    )}`
  );
  process.exit(1);
}
// ----------------------------------------------------

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  },
});

const PORT = process.env.PORT || 3001;
let timer;

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use((req, res, next) => {
  console.log(`Incoming request: ${req.method} ${req.url}`);
  next();
});

app.use("/auth", authRoutes);
app.use("/api/race-sessions", raceSessionsRouter);
app.use("/api/races", raceRoutes);

setLeaderboard(io);
setLapTracker(io);
setSocketIO(io);

DB.all(
  `SELECT session_id, race_start_time, race_duration FROM sessions WHERE race_status = 'active'`,
  [],
  (err, rows) => {
    if (err) {
      console.error("Error fetching active sessions:", err);
      return;
    }
    rows.forEach((row) => {
      const { session_id, race_start_time, race_duration } = row;
      const elapsedTime = Math.floor((Date.now() - race_start_time) / 1000);
      const remainingTime = Math.max(race_duration - elapsedTime, 0);
      if (remainingTime > 0) {
        console.log(
          `Restoring timer for session ${session_id} with ${remainingTime}s remaining`
        );
        const timerInterval = setInterval(() => {
          const elapsed = Math.floor((Date.now() - race_start_time) / 1000);
          const remaining = Math.max(race_duration - elapsed, 0);
          io.emit("sessionDataUpdate", {
            sessionId: session_id,
            remainingTime: remaining,
          });
          if (remaining <= 0) {
            console.log(`Race ended for session ${session_id}`);
            clearInterval(timerInterval);
            const raceEndTime = Date.now();
            DB.run(
              `UPDATE sessions SET race_status = ?, race_end_time = ? WHERE session_id = ?`,
              ["inactive", raceEndTime, session_id],
              (err) => {
                if (!err) {
                  io.emit("sessionDataUpdate", {
                    sessionId: session_id,
                    raceStatus: "inactive",
                    raceEndTime,
                  });
                }
              }
            );
          }
        }, 1000);
      } else {
        console.log(`Session ${session_id} already completed.`);
        DB.run(
          `UPDATE sessions SET race_status = 'inactive' WHERE session_id = ?`,
          [session_id]
        );
      }
    });
  }
);

function startTimer(sessionId, raceStartTime, raceDuration) {
  if (timer) {
    clearInterval(timer);
  }
  timer = setInterval(() => {
    const elapsed = Math.floor((Date.now() - raceStartTime) / 1000);
    const remaining = Math.max(raceDuration - elapsed, 0);
    io.emit("sessionDataUpdate", { sessionId, remainingTime: remaining });
    console.log("Timer: " + remaining);
    if (remaining <= 0) {
      console.log("Race ended!");
      clearInterval(timer);
      const raceEndTime = Date.now();
      DB.run(
        `UPDATE sessions SET race_status = ?, race_mode = ?, race_end_time = ? WHERE session_id = ?`,
        ["inactive", "finish", raceEndTime, sessionId],
        (err) => {
          if (!err) {
            io.emit("sessionDataUpdate", {
              sessionId,
              raceMode: "finish",
              raceStatus: "inactive",
              raceEndTime,
            });
          }
        }
      );
    }
  }, 1000);
  return timer;
}

// Middleware for socket.io auth
io.use((socket, next) => {
  const route = socket.handshake.query.route;

  // Public routes
  if (route === "leaderboard" || route === "race-flags" || route === "race-countdown") {
    console.log(
      "✔️ WebSocket connection accepted without token (public route)."
    );
    return next();
  }

  // Private routes
  const token =
    socket.handshake.auth?.token ||
    (socket.handshake.headers.cookie &&
      socket.handshake.headers.cookie.split("token=")[1]);
  if (!token) {
    console.log("No token provided, rejecting WebSocket connection.");
    next(new Error("Authentication error"));
    return socket.disconnect();
  }
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      console.log("Invalid token, rejecting WebSocket connection.");
      next(new Error("Invalid token"));
      return socket.disconnect();
    }
    socket.user = decoded;
    console.log(`✔️ WebSocket user authenticated: ${decoded.role}`);
    next();
  });
});

// Main socket.io logic
io.on("connection", (socket) => {
  // READ all sessions
  socket.on("getAllSessions", () => {
    const sql = "SELECT * FROM sessions";
    DB.all(sql, [], (err, rows) => {
      if (err) {
        console.error("Error fetching sessions:", err);
        socket.emit("updateSessions", []);
        return;
      }
      Promise.all(
        rows.map((session) => {
          return new Promise((resolve, reject) => {
            DB.all(
              "SELECT * FROM drivers WHERE session_id = ?",
              [session.session_id],
              (err, driverRows) => {
                if (err) return reject(err);
                session.drivers = driverRows || [];
                resolve(session);
              }
            );
          });
        })
      )
        .then((sessionsWithDrivers) => {
          socket.emit("updateSessions", sessionsWithDrivers);
          io.emit("updateSessions", sessionsWithDrivers);
        })
        .catch((err) => {
          console.error("Error fetching drivers for sessions:", err);
          socket.emit("updateSessions", rows);
        });
    });
  });

  socket.on("getAllSessionIds", () => {
    const sql = `SELECT session_id FROM sessions`;
    DB.all(sql, (err, rows) => {
      if (err) {
        console.error("Error fetching session ids:", err);
        socket.emit("updateSessionIds", {
          error: "Failed to fetch session ids",
        });
        return;
      }
      console.log(rows);
      socket.emit("updateSessionIds", { allSessionIds: rows });
    });
  });

  socket.on("getSessionData", ({ sessionId }) => {
    if (!sessionId) {
      DB.all(`SELECT session_id FROM sessions`, [], (err, sessionIds) => {
        if (err || !sessionIds.length) {
          console.error("Error fetching all session ids:", err);
          socket.emit("sessionData", null);
          return;
        }
        const smallestSessionId = Math.min(
          ...sessionIds.map((s) => s.session_id)
        );
        fetchSessionData(smallestSessionId);
      });
    } else {
      fetchSessionData(sessionId);
    }
    function fetchSessionData(sessionId) {
      let sessionData = null;
      let driversData = [];
      const tryEmitData = () => {
        const emittedData = { ...sessionData, drivers: driversData };
        socket.emit("sessionData", emittedData);
      };
      DB.get(
        `SELECT session_status, race_status, race_mode, session_start_time, session_end_time,
                race_start_time, race_end_time, race_duration, remaining_time, winner_driver_id
         FROM sessions WHERE session_id = ?`,
        [sessionId],
        (err, row) => {
          if (err) {
            console.error("Database error (session):", err);
            return;
          }
          if (!row) {
            console.warn("Session not found:", sessionId);
            socket.emit("sessionData", null);
            return;
          }
          sessionData = {
            sessionId,
            sessionStatus: row.session_status,
            raceStatus: row.race_status,
            raceMode: row.race_mode,
            sessionStartTime: row.session_start_time,
            sessionEndTime: row.session_end_time,
            raceStartTime: row.race_start_time,
            raceEndTime: row.race_end_time,
            raceDuration: row.race_duration,
            remainingTime: row.remaining_time,
            winnerDriverId: row.winner_driver_id,
          };
          tryEmitData();
        }
      );
      DB.all(
        `SELECT * FROM drivers WHERE session_id = ?`,
        [sessionId],
        (err, rows) => {
          if (err) {
            console.error("Error fetching drivers data:", err);
            socket.emit("driversData", {
              error: "Failed to fetch drivers data",
            });
            return;
          }
          driversData = rows || [];
          tryEmitData();
        }
      );
    }
  });

  // --- NEW: CREATE race session over Socket.IO ---
  socket.on("createRaceSession", (data, callback) => {
    console.log('createRaceSession event received with data:', data);
    const { session_start_time, drivers } = data;
    if (!session_start_time) {
      if (callback) callback({ error: "Invalid input: session_start_time is required" });
      return;
    }
    DB.get(
      `SELECT COUNT(*) as count FROM sessions WHERE session_status = 'active'`,
      [],
      (err, row) => {
        if (err) {
          if (callback) callback({ error: err.message });
          return;
        }
        const newStatus = row.count === 0 ? "active" : "inactive";
        const newRaceMode = "danger"; // Default race mode
        const sql = `INSERT INTO sessions (
          session_status,
          race_status,
          race_mode,
          session_start_time,
          session_end_time,
          race_start_time,
          race_end_time,
          race_duration,
          remaining_time,
          winner_driver_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const params = [
          newStatus,
          "inactive",
          newRaceMode,
          session_start_time,
          null,
          null,
          null,
          null,
          null,
          null,
        ];
        DB.run(sql, params, function (err) {
          if (err) {
            if (callback) callback({ error: err.message });
            return;
          }
          const newSessionId = this.lastID;
          if (drivers && Array.isArray(drivers) && drivers.length > 0) {
            DB.serialize(() => {
              DB.run("BEGIN TRANSACTION");
              let errorOccurred = false;
              const insertDriverQuery = `INSERT INTO drivers (driver_name, driver_car, in_pit, total_laps, fastest_lap_id, session_id) VALUES (?, ?, ?, ?, ?, ?)`;
              drivers.forEach((driver) => {
                DB.run(insertDriverQuery, [driver.driver_name, driver.driver_car, 0, 0, null, newSessionId], (err) => {
                  if (err && !errorOccurred) {
                    errorOccurred = true;
                    DB.run("ROLLBACK");
                    if (callback) callback({ error: err.message });
                  }
                });
              });
              DB.run("COMMIT", (commitErr) => {
                if (commitErr) {
                  if (callback) callback({ error: commitErr.message });
                  return;
                }
                DB.get(`SELECT * FROM sessions WHERE session_id = ?`, [newSessionId], (err, sessionRow) => {
                  if (err) {
                    if (callback) callback({ error: err.message });
                    return;
                  }
                  DB.all(`SELECT * FROM drivers WHERE session_id = ?`, [newSessionId], (err, driverRows) => {
                    if (err) {
                      sessionRow.drivers = [];
                    } else {
                      sessionRow.drivers = driverRows || [];
                    }
                    io.emit("raceSessionCreated", sessionRow);
                    if (callback) callback(sessionRow);
                  });
                });
              });
            });
          } else {
            DB.get(`SELECT * FROM sessions WHERE session_id = ?`, [newSessionId], (err, sessionRow) => {
              if (err) {
                if (callback) callback({ error: err.message });
                return;
              }
              sessionRow.drivers = [];
              io.emit("raceSessionCreated", sessionRow);
              if (callback) callback(sessionRow);
            });
          }
        });
      }
    );
  });

  // --- NEW: UPDATE race session over Socket.IO ---
  socket.on("updateRaceSession", (data, callback) => {
    const { session_id, session_status, race_mode, session_start_time, drivers } = data;
    DB.serialize(() => {
      DB.run("BEGIN TRANSACTION");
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
      if (fields.length > 0) {
        const sql = `UPDATE sessions SET ${fields.join(", ")} WHERE session_id = ?`;
        params.push(session_id);
        DB.run(sql, params, function (err) {
          if (err) {
            DB.run("ROLLBACK");
            if (callback) callback({ error: err.message });
            return;
          }
        });
      }
      if (drivers !== undefined) {
        DB.run(`DELETE FROM drivers WHERE session_id = ?`, [session_id], function (err) {
          if (err) {
            DB.run("ROLLBACK");
            if (callback) callback({ error: err.message });
            return;
          }
        });
        const insertDriverQuery = `INSERT INTO drivers (driver_name, driver_car, in_pit, total_laps, fastest_lap_id, session_id) VALUES (?, ?, ?, ?, ?, ?)`;
        let errorOccurred = false;
        drivers.forEach((driver) => {
          DB.run(insertDriverQuery, [driver.driver_name, driver.driver_car, 0, 0, null, session_id], function (err) {
            if (err && !errorOccurred) {
              errorOccurred = true;
              DB.run("ROLLBACK");
              if (callback) callback({ error: err.message });
            }
          });
        });
      }
      DB.run("COMMIT", (commitErr) => {
        if (commitErr) {
          if (callback) callback({ error: commitErr.message });
          return;
        }
        DB.get(`SELECT * FROM sessions WHERE session_id = ?`, [session_id], (err, sessionRow) => {
          if (err) {
            if (callback) callback({ error: err.message });
            return;
          }
          DB.all(`SELECT * FROM drivers WHERE session_id = ?`, [session_id], (err, driverRows) => {
            if (err) {
              sessionRow.drivers = [];
            } else {
              sessionRow.drivers = driverRows;
            }
            io.emit("raceSessionUpdated", sessionRow);
            if (callback) callback(sessionRow);
          });
        });
      });
    });
  });

  // MODIFY: DELETE event now accepts an optional callback.
  socket.on("race:deleted", (sessionId, callback) => {
    console.log(`Received request to delete session: ${sessionId}`);
    DB.run(`DELETE FROM sessions WHERE session_id = ?`, [sessionId], function (err) {
      if (err) {
        console.error("Error deleting session:", err.message);
        if (callback) callback({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        if (callback) callback({ error: "Session not found" });
        return;
      }
      console.log(`Session ${sessionId} deleted successfully.`);
      io.emit("getAllSessions");
      io.emit("raceSessionDeleted", sessionId);
      if (callback) callback({ success: true, message: `Session ${sessionId} deleted.` });
    });
  });

  socket.on("announceNextRace", (race) => {
    console.log("announceNextRace received:", race);
    io.emit("announceNextRace", race);
  });

  socket.on("startRace", ({ sessionId }) => {
    const raceStartTime = Date.now();
    const raceDuration = process.env.NODE_ENV === "dev" ? 60 : 600;
    console.log("Race start event received for session:", sessionId);
    DB.run(
      `UPDATE sessions SET race_status = ?, race_mode = ?, race_start_time = ?, race_duration = ? WHERE session_id = ?`,
      ["active", "safe", raceStartTime, raceDuration, sessionId],
      (err) => {
        if (!err) {
          io.emit("sessionDataUpdate", {
            sessionId,
            raceStatus: "active",
            raceMode: "safe",
            raceDuration,
            raceStartTime,
          });
          startTimer(sessionId, raceStartTime, raceDuration);
          raceUpdate(sessionId, io);
        } else {
          console.error("Error starting race:", err);
        }
      }
    );
  });

  socket.on("getRaceMode", ({ sessionId }) => {
    DB.get(
      `SELECT race_mode FROM sessions WHERE session_id = ?`,
      [sessionId],
      (err, row) => {
        if (err) {
          console.error("Error retrieving race mode:", err);
          return;
        }
        if (!row) {
          console.error(`No race mode found for sessionId: ${sessionId}`);
          return;
        }
        io.emit("raceMode", { sessionId, raceMode: row.race_mode });
      }
    );
  });

  socket.on("changeRaceMode", ({ sessionId, raceMode }) => {
    DB.run(
      `UPDATE sessions SET race_mode = ? WHERE session_id = ?`,
      [raceMode, sessionId],
      (err) => {
        if (!err) {
          io.emit("sessionDataUpdate", { sessionId, raceMode });
        } else {
          console.error("Error updating race mode:", err);
        }
      }
    );
  });

  socket.on("endRace", ({ sessionId }) => {
    console.log("endRace called for session:", sessionId);
    if (timer) {
      clearInterval(timer);
      const raceEndTime = Date.now();
      DB.run(
        `UPDATE sessions SET race_status = ?, race_mode = ?, race_end_time = ? WHERE session_id = ?`,
        ["inactive", "finish", raceEndTime, sessionId],
        (err) => {
          if (!err) {
            io.emit("sessionDataUpdate", {
              sessionId,
              raceMode: "finish",
              raceStatus: "inactive",
              raceEndTime,
            });
          }
        }
      );
    }
  });

  socket.on("endSession", ({ sessionId }) => {
    const sessionEndTime = Date.now();
    DB.run(
      `UPDATE sessions SET session_status = 'inactive', session_end_time = ? WHERE session_id = ?`,
      [sessionEndTime, sessionId],
      function (err) {
        if (!err) {
          io.emit("sessionDataUpdate", {
            sessionId,
            sessionStatus: "inactive",
            sessionEndTime,
          });
          DB.get(
            `SELECT session_id FROM sessions WHERE session_status = 'pending' ORDER BY session_id ASC LIMIT 1`,
            [],
            (err, row) => {
              if (!err && row) {
                const nextSessionId = row.session_id;
                DB.run(
                  `UPDATE sessions SET session_status = 'active' WHERE session_id = ?`,
                  [nextSessionId],
                  (err) => {
                    if (!err) {
                      io.emit("sessionDataUpdate", {
                        sessionId: nextSessionId,
                        sessionStatus: "active",
                      });
                    }
                  }
                );
              }
            }
          );
        }
      }
    );
  });

  socket.on("disconnect", () => {
    console.log("✔️ Socket user successfully disconnected");
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

app.get("/", (req, res) => {
  res.status(200).send("Yay, Nodejs server is online!");
});

// --- Additional API endpoints for initial data loading ---
// (These REST endpoints remain available for legacy clients)
app.get("/api/sessions", (req, res) => {
  res.set("content-type", "application/json");
  const sql = "SELECT * FROM sessions";
  let data = { sessions: [] };
  try {
    DB.all(sql, [], (err, rows) => {
      if (err) {
        res.status(500).send({ error: err.message });
        return;
      }
      rows.forEach((row) => {
        data.sessions.push({
          session_id: row.session_id,
          session_status: row.session_status,
          race_status: row.race_status,
          race_mode: row.race_mode,
          session_start_time: row.session_start_time,
          session_end_time: row.session_end_time,
          race_start_time: row.race_start_time,
          race_end_time: row.race_end_time,
          race_duration: row.race_duration,
          remaining_time: row.remaining_time,
          winner_driver_id: row.winner_driver_id,
        });
      });
      res.status(200).json(data);
    });
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.post("/api/sessions", (req, res) => {
  res.set("content-type", "application/json");
  const sql =
    `INSERT INTO sessions (
      session_status,
      race_status,
      race_mode,
      session_start_time,
      session_end_time,
      race_start_time,
      race_end_time,
      race_duration,
      remaining_time,
      winner_driver_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`;
  let newId;
  try {
    DB.run(
      sql,
      [
        req.body.session_status,
        req.body.race_status,
        req.body.race_mode,
        req.body.session_start_time,
        req.body.session_end_time,
        req.body.race_start_time,
        req.body.race_end_time,
        req.body.race_duration,
        req.body.remaining_time,
        req.body.winner_driver_id,
      ],
      function (err) {
        if (err) {
          res.status(500).send({ error: err.message });
          return;
        }
        newId = this.lastID;
        const data = { status: 201, message: `Session ${newId} created.` };
        res.status(201).json(data);
      }
    );
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.patch("/api/sessions/:id", (req, res) => {
  const sessionId = req.params.id;
  const fields = Object.keys(req.body);
  const updates = fields.map((field) => `${field} = ?`).join(", ");
  const sql = `UPDATE sessions SET ${updates} WHERE session_id = ?`;
  try {
    DB.run(
      sql,
      [...fields.map((field) => req.body[field]), sessionId],
      function (err) {
        if (err) {
          res.status(500).send({ error: err.message });
          return;
        }
        if (this.changes === 0) {
          res.status(404).send({ error: "Session not found" });
        } else {
          res.status(200).json({ message: `Session ${sessionId} updated.` });
        }
      }
    );
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.delete("/api/sessions/:id", (req, res) => {
  const sessionId = req.params.id;
  const sql = "DELETE FROM sessions WHERE session_id = ?";
  try {
    DB.run(sql, [sessionId], function (err) {
      if (err) {
        res.status(500).send({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).send({ error: "Session not found" });
      } else {
        res.status(200).json({ message: `Session ${sessionId} deleted.` });
      }
    });
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

// Drivers API
app.get("/api/drivers", (req, res) => {
  res.set("content-type", "application/json");
  const sql = "SELECT * FROM drivers";
  let data = { drivers: [] };
  try {
    DB.all(sql, [], (err, rows) => {
      if (err) {
        res.status(500).send({ error: err.message });
        return;
      }
      rows.forEach((row) => {
        data.drivers.push({
          driver_id: row.driver_id,
          driver_name: row.driver_name,
          driver_car: row.driver_car,
          in_pit: row.in_pit,
          total_laps: row.total_laps,
          fastest_lap_id: row.fastest_lap_id,
          session_id: row.session_id,
        });
      });
      res.status(200).json(data);
    });
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.post("/api/drivers", (req, res) => {
  res.set("content-type", "application/json");
  const sql = `
    INSERT INTO drivers (
      driver_name,
      driver_car,
      in_pit,
      total_laps,
      fastest_lap_id,
      session_id
    ) VALUES (?, ?, ?, ?, ?, ?)`;
  try {
    DB.run(
      sql,
      [
        req.body.driver_name,
        req.body.driver_car,
        req.body.in_pit,
        req.body.total_laps,
        req.body.fastest_lap_id,
        req.body.session_id,
      ],
      function (err) {
        if (err) {
          res.status(500).send({ error: err.message });
          return;
        }
        const data = { status: 201, message: `Driver ${this.lastID} created.` };
        res.status(201).json(data);
      }
    );
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.patch("/api/drivers/:id", (req, res) => {
  const driverId = req.params.id;
  const fields = Object.keys(req.body);
  const updates = fields.map((field) => `${field} = ?`).join(", ");
  const sql = `UPDATE drivers SET ${updates} WHERE driver_id = ?`;
  try {
    DB.run(
      sql,
      [...fields.map((field) => req.body[field]), driverId],
      function (err) {
        if (err) {
          res.status(500).send({ error: err.message });
          return;
        }
        if (this.changes === 0) {
          res.status(404).send({ error: "Driver not found" });
        } else {
          res.status(200).json({ message: `Driver ${driverId} updated.` });
        }
      }
    );
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.delete("/api/drivers/:id", (req, res) => {
  const driverId = req.params.id;
  const sql = "DELETE FROM drivers WHERE driver_id = ?";
  try {
    DB.run(sql, [driverId], function (err) {
      if (err) {
        res.status(500).send({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).send({ error: "Driver not found" });
      } else {
        res.status(200).json({ message: `Driver ${driverId} deleted.` });
      }
    });
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

// Laps API
app.get("/api/laps", (req, res) => {
  res.set("content-type", "application/json");
  const sql = "SELECT * FROM laps";
  let data = { laps: [] };
  try {
    DB.all(sql, [], (err, rows) => {
      if (err) {
        res.status(500).send({ error: err.message });
        return;
      }
      rows.forEach((row) => {
        data.laps.push({
          lap_id: row.lap_id,
          lap_number: row.lap_number,
          lap_start_time: row.lap_start_time,
          lap_end_time: row.lap_end_time,
          lap_time: row.lap_time,
          driver_id: row.driver_id,
          session_id: row.session_id,
        });
      });
      res.status(200).json(data);
    });
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.post("/api/laps", (req, res) => {
  res.set("content-type", "application/json");
  const sql = `
    INSERT INTO laps (
      lap_number,
      lap_start_time,
      lap_end_time,
      driver_id,
      session_id
    ) VALUES (?, ?, ?, ?, ?)`;
  try {
    DB.run(
      sql,
      [
        req.body.lap_number,
        req.body.lap_start_time,
        req.body.lap_end_time,
        req.body.driver_id,
        req.body.session_id,
      ],
      function (err) {
        if (err) {
          res.status(500).send({ error: err.message });
          return;
        }
        const data = { status: 201, message: `Lap ${this.lastID} created.` };
        res.status(201).json(data);
      }
    );
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.patch("/api/laps/:id", (req, res) => {
  const lapId = req.params.id;
  const fields = Object.keys(req.body);
  const updates = fields.map((field) => `${field} = ?`).join(", ");
  const sql = `UPDATE laps SET ${updates} WHERE lap_id = ?`;
  try {
    DB.run(
      sql,
      [...fields.map((field) => req.body[field]), lapId],
      function (err) {
        if (err) {
          res.status(500).send({ error: err.message });
          return;
        }
        if (this.changes === 0) {
          res.status(404).send({ error: "Lap not found" });
        } else {
          res.status(200).json({ message: `Lap ${lapId} updated.` });
        }
      }
    );
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

app.delete("/api/laps/:id", (req, res) => {
  const lapId = req.params.id;
  const sql = "DELETE FROM laps WHERE lap_id = ?";
  try {
    DB.run(sql, [lapId], function (err) {
      if (err) {
        res.status(500).send({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).send({ error: "Lap not found" });
      } else {
        res.status(200).json({ message: `Lap ${lapId} deleted.` });
      }
    });
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
});

export default app;
