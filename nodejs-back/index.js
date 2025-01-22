import dotenv from "dotenv";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { DB } from "./connect.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const PORT = process.env.PORT || 3001;
app.use(express.json()); // Convert json string to js object

// Socket.IO setup
io.on(
  "connection",
  (socket) =>
    console.log("User connected") &&
    socket.on("disconnect", () => console.log("User disconnected"))
);

// Server start
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// ********* Routes *********
app.get("/", (req, res) => {
  res.status(200).send("Yay, Nodejs server is online!");
});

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
          session_start: row.session_start,
          session_end: row.session_end,
          race_start: row.race_start,
          race_end: row.race_end,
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
      session_start, 
      session_end, 
      race_start, 
      race_end, 
      remaining_time, 
      winner_driver_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  let newId;

  try {
    DB.run(
      sql,
      [
        req.body.session_status,
        req.body.race_status,
        req.body.race_mode,
        req.body.session_start,
        req.body.session_end,
        req.body.race_start,
        req.body.race_end,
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
          driver_first_name: row.driver_first_name,
          driver_last_name: row.driver_last_name,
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
      driver_first_name, 
      driver_last_name, 
      driver_car, 
      in_pit, 
      total_laps, 
      fastest_lap_id, 
      session_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`;

  try {
    DB.run(
      sql,
      [
        req.body.driver_first_name,
        req.body.driver_last_name,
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
          lap_start: row.lap_start,
          lap_end: row.lap_end,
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
      lap_start, 
      lap_end, 
      driver_id, 
      session_id
    ) VALUES (?, ?, ?, ?, ?)`;

  try {
    DB.run(
      sql,
      [
        req.body.lap_number,
        req.body.lap_start,
        req.body.lap_end,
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
