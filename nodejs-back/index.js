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

dotenv.config();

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

// The order below is important
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json()); // Convert json string to js object
app.use(cookieParser());
app.use("/auth", authRoutes);

setLeaderboard(io)
setLapTracker(io);

// Restore race timer after Nodejs restart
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

      // Calculate elapsed time and remaining time
      const elapsedTime = Math.floor((Date.now() - race_start_time) / 1000);
      const remainingTime = Math.max(race_duration - elapsedTime, 0);

      if (remainingTime > 0) {
        console.log(
          `Restoring timer for session ${session_id} with ${remainingTime}s remaining`
        );

        // Start a new timer
        const timer = setInterval(() => {
          const elapsedTime = Math.floor((Date.now() - race_start_time) / 1000);
          const remainingTime = Math.max(race_duration - elapsedTime, 0);

          // Emit updated remaining time
          io.emit("sessionDataUpdate", {
            sessionId: session_id,
            remainingTime,
          });

          // Stop the timer when time runs out
          if (remainingTime <= 0) {
            console.log(`Race ended for session ${session_id}`);
            clearInterval(timer);

            // End the race in the DB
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

// Start the timer
function startTimer(sessionId, raceStartTime, raceDuration) {
  if (timer) {
    clearInterval(timer);
  }

  timer = setInterval(() => {
    const elapsedTime = Math.floor((Date.now() - raceStartTime) / 1000);
    const remainingTime = Math.max(raceDuration - elapsedTime, 0);

    // Emit remaining time to clients
    io.emit("sessionDataUpdate", { sessionId, remainingTime });

    console.log("Timer: " + remainingTime);
    // Stop the interval when time is up
    if (remainingTime <= 0) {
      console.log("Race ended!");
      clearInterval(timer); // Stop the timer

      // End the race
      const raceEndTime = Date.now();
      DB.run(
        `UPDATE sessions SET race_status = ?, race_mode = ?, race_end_time = ? WHERE session_id = ?`,
        ["inactive", "finish", raceEndTime, sessionId],
        (err) => {
          if (!err) {
            io.emit("sessionDataUpdate", {
              sessionId,
              raceStatus: "inactive",
              raceMode: "finish",
              raceEndTime,
            });
          }
        }
      );
    }
  }, 1000);

  return timer;
}

// Auth check for socket
io.use((socket, next) => {

  const route = socket.handshake.query.route;

  // Skip token verification for leaderboard or other public routes
  if (route === "leaderboard") {
    console.log("✔️ WebSocket connection accepted without token (public route).");
    return next();  // Allow the connection without a token
  }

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

// Socket.IO setup
io.on("connection", (socket) => {
  // console.log("✔️ Socket user successfully connected");

  socket.on("getAllSessionIds", () => {
    // setTimeout(() => {
    //   console.log("Manually emitting updateSessionIds...");
    //   io.emit("updateSessionIds", {
    //     allSessionIds: [
    //       { session_id: 66 },
    //       { session_id: 77 },
    //       { session_id: 177 },
    //       { session_id: 22 },
    //     ],
    //   });
    // }, 5000); // Delays for 5 seconds to see effect clearly

    const sessionIdsQuery = `SELECT session_id FROM sessions`;

    DB.all(sessionIdsQuery, (sessionIdsErr, sessionIds) => {
      if (sessionIdsErr) {
        console.error("Error fetching getAllSessionIds:", sessionIdsErr);
        socket.emit("getAllSessionIds", {
          error: "Failed to fetch getAllSessionIds",
        });
        return;
      }
      console.log(sessionIds);
      socket.emit("updateSessionIds", {
        allSessionIds: sessionIds,
      });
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

        // Pick the smallest session ID
        const smallestSessionId = Math.min(
          ...sessionIds.map((session) => session.session_id)
        );
        // console.log("Smallest sessionId: ", smallestSessionId);

        // Fetch session data using the correct sessionId
        fetchSessionData(smallestSessionId);
      });
    } else {
      fetchSessionData(sessionId);
    }

    function fetchSessionData(sessionId) {
      let sessionData = null;
      let driversData = [];

      const tryEmitData = () => {
        const emittedData = {
          ...sessionData,
          drivers: driversData,
        };

        // console.log("Emitting sessionData:", emittedData);

        socket.emit("sessionData", emittedData);
      };

      // Fetch and emit sessionData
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
            sessionId: sessionId,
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

      // Fetch and emit driversData as object
      DB.all(
        `SELECT * FROM drivers WHERE session_id = ?`,
        [sessionId],
        (driversErr, driversRows) => {
          if (driversErr) {
            console.error("Error fetching drivers data:", driversErr);
            socket.emit("driversData", {
              error: "Failed to fetch drivers data",
            });
            return;
          }

          driversData = driversRows || [];

          tryEmitData();
        }
      );
    }
  });

  // function testDriversUpdate(sessionId) {
  //   // Query all drivers for the session
  //   DB.all(
  //     `SELECT * FROM drivers WHERE session_id = ?`,
  //     [sessionId],
  //     (err, driversRows) => {
  //       if (err) {
  //         console.error("Error fetching drivers data:", err);
  //         return;
  //       }

  //       console.log("🔄 Emitting test driver update...");

  //       // Emit the updated driver data to the frontend
  //       io.emit("driversDataUpdate", {
  //         drivers: driversRows,
  //       });
  //     }
  //   );
  // }

  // testDriversUpdate(2);

  socket.on("startRace", ({ sessionId }) => {
    const raceStartTime = Date.now();
    const raceDuration = process.env.NODE_ENV === "dev" ? 60 : 600;
    console.log("-----------------------------");
    console.log("raceDuration: " + raceDuration);

    DB.run(
      `UPDATE sessions SET race_status = ?, race_mode = ?, race_start_time = ?, race_duration = ? WHERE session_id = ?`,
      ["active", "safe", raceStartTime, raceDuration, sessionId],
      (err) => {
        if (!err) {
          io.emit("sessionDataUpdate", {
            sessionId: sessionId,
            raceStatus: "active",
            raceMode: "safe",
            raceDuration,
            raceStartTime,
          });

          startTimer(sessionId, raceStartTime, raceDuration);
        } else {
          console.error("Error starting race:", err);
        }
      }
    );
  });

  socket.on("changeRaceMode", ({ sessionId, raceMode }) => {
    DB.run(
      `UPDATE sessions SET race_mode = ? WHERE session_id = ?`,
      [raceMode, sessionId],
      (err) => {
        if (!err) {
          io.emit("sessionDataUpdate", {
            sessionId: sessionId,
            raceMode: raceMode,
          });
        } else {
          console.error("Error updating race mode:", err);
        }
      }
    );
  });

  socket.on("endRace", ({ sessionId }) => {
    console.log("endRace called");
    console.log("Timer: " + timer);
    if (timer) {
      clearInterval(timer); // Stop the timer
      console.log("Timer manually ended for session:", sessionId);

      const raceEndTime = Date.now();
      DB.run(
        `UPDATE sessions SET race_status = ?, race_mode = ?, race_end_time = ? WHERE session_id = ?`,
        ["inactive", "finish", raceEndTime, sessionId],
        (err) => {
          if (!err) {
            io.emit("sessionDataUpdate", {
              sessionId: sessionId,
              raceMode: "finish",
              raceStatus: "inactive",
              raceEndTime: raceEndTime,
            });
          }
        }
      );
    }
  });

  socket.on("endSession", ({ sessionId }) => {
    const sessionEndTime = Date.now();

    DB.run(
      `UPDATE sessions SET session_status = ?, session_end_time = ? WHERE session_id = ?`,
      ["inactive", sessionEndTime, sessionId],
      (err) => {
        if (!err) {
          io.emit("sessionDataUpdate", {
            sessionId: sessionId,
            sessionStatus: "inactive",
            sessionEndTime: sessionEndTime,
          });
        }
      }
    );
  });

  socket.on("disconnect", () => {
    console.log("✔️ Socket user successfully disconnected");
  });
});

// Server start
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// ********* Routes *********
app.get("/", (req, res) => {
  res.status(200).send("Yay, Nodejs server is online!");
});


// API Routes

// Sessions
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
  const sql = `
    INSERT INTO sessions (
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

// Drivers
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

// Laps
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
