import dotenv from "dotenv";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { DB } from "./connect.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  }
});
const PORT = process.env.PORT || 3001;
app.use(express.json()); // Convert json string to js object

// Socket.IO setup

io.on("connection", (socket) => {
    console.log("User connected");

  raceUpdate(socket);

  raceStatusAndTimerUpdate(socket);

  socket.on('log-lap', async (data) => {
    console.log("Lap data received");

    try {
      await logLap(data, io);
      leaderBoardUpdate(io);
      console.log("leaderBoardUpdate triggered after logLap.");
    } catch (err) {
      console.error("Error in logLap process:", err.message);
    }
  });
  
    socket.on("disconnect", () => console.log("User disconnected"))
    });


// Server start
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// ********* Routes *********
app.get("/", (req, res) => {
  res.status(200).send("Yay, Nodejs server is online!");
});

async function logLap(data,io){
  const { carNumber, timestamp } = data;

  try {
    const driver = await findDriver(carNumber);
    if (!driver) {
      console.error(`Driver not found for car ${carNumber}`);
      return;
  }

  const lapNumber = await calculateLapNumber(driver);
    await calculateLapTime(driver, lapNumber, timestamp);
    await insertLapRecord(driver, lapNumber, timestamp);

    const lapData = { carNumber, lapNumber, timestamp };
    io.emit("lap-logged", lapData);
    console.log(`Lap logged: ${JSON.stringify(lapData)}`);
  } catch (err) {
    console.error("Error logging lap:", err.message);
  }
}

// Find driver assigned to this car
  function findDriver(carNumber) {
    return new Promise((resolve, reject) => {
    const query = `SELECT driver_id, session_id
    FROM drivers 
    WHERE driver_car = ? 
    AND session_id = (SELECT session_id FROM sessions WHERE session_status = 'Active')`;

    DB.get(query, [carNumber], (err, driver) => {
      if (err) return reject(err);
      resolve(driver);
    });
  });
  }
  
    //Count the laps already logged for this driver and session
  function calculateLapNumber(driver, callback) {
    return new Promise((resolve, reject) => {
      const countQuery = `
        SELECT COUNT(*) AS lapCount 
        FROM laps 
        WHERE driver_id = ? AND session_id = ?`;
    
      DB.get(countQuery, [driver.driver_id, driver.session_id], (err, row) => {
        if (err) return reject(err);

        const lapNumber = (row.lapCount || 0) + 1;

        // update the total laps of the driver
        const lapQuery = `UPDATE drivers SET total_laps = ? WHERE driver_id = ? and session_id = ?`

        DB.run(lapQuery, [row.lapCount, driver.driver_id, driver.session_id], (UpdateErr) => {
          if (UpdateErr) return reject(UpdateErr);
          resolve(lapNumber);
      });
    });
  });
}

    //update last lap with lap_end
  function calculateLapTime(driver, lapNumber, timestamp, callback){
    return new Promise((resolve, reject) => {

    const prevLap = lapNumber -1

    const updateLapEndQuery = 'UPDATE laps SET lap_end = ? WHERE driver_id= ? AND session_id = ? AND lap_number = ?'

    DB.run(updateLapEndQuery, [timestamp, driver.driver_id, driver.session_id, prevLap], (err) => {
       if (err) return reject(err);

    // insert fastest lap
    const updateFastestLapQuery = `UPDATE drivers 
                              SET fastest_lap_id = (
                              SELECT lap_number
                              FROM laps
                              WHERE driver_id= ? AND session_id = ?
                              ORDER BY lap_time asc
                              LIMIT 1
                              )
                              WHERE driver_id= ? AND session_id = ? `

    DB.run(updateFastestLapQuery, [driver.driver_id, driver.session_id, driver.driver_id,driver.session_id], (fastestLapErr) => {
        if (fastestLapErr) return reject(fastestLapErr);
         resolve();
        }
      );
    });
  });
}

  function insertLapRecord(driver, lapNumber, timestamp, callback) {
    return new Promise((resolve, reject) => {
    const insertQuery = `
      INSERT INTO laps (lap_number, lap_start, driver_id, session_id) 
      VALUES (?, ?, ?, ?)`;
  
    DB.run(insertQuery, [lapNumber, timestamp, driver.driver_id, driver.session_id], (err) => {
        if (err) return reject(err);
        resolve();
      }
    );
  });
}

const raceUpdate = (socket) => {

  let lastStatus= null;

  const interval = setInterval(() =>  {
  const query = `SELECT session_status FROM sessions WHERE session_status = 'Active'`
  
  DB.get(query, (err, row) => {
    if (err) {
      console.log('Error retrieving session status');
      return;
    }

    const currentStatus = row ? row.session_status : 'Finished';

    if (currentStatus !== lastStatus) {
      lastStatus = currentStatus;

      if(currentStatus === "Active"){

        const carQuery = `SELECT driver_car FROM drivers WHERE session_id = (SELECT session_id FROM sessions WHERE session_status = "Active")`
        DB.all(carQuery,[], (err,carRows) => {
          if (err) {
            console.log ('Error retrieving car numbers');
            return;
          }
          const carNumbers = carRows.map((row) => row.driver_car);
        
        socket.emit("session-status-update", {status: currentStatus, cars: carNumbers
        });
        
        const leaderboardQuery = `SELECT 
                                      driver_first_name || ' ' || driver_last_name AS driver_name,
                                      driver_car
                                  FROM
                                      drivers               
                                  WHERE
                                     drivers.session_id = (SELECT session_id FROM sessions WHERE session_status = 'Active')                
                                  ORDER BY
                                    driver_car ASC;`

        DB.all(leaderboardQuery,(err,rows) => {
          if (err) {
            console.log ('Error retrieving car and driver data for leaderboard');
            return;
          }

          const leaderBoardData = rows.map((row) => ({
            driverName: row.driver_name,
            carNumber: row.driver_car,
            lapsCompleted: null,
            fastestLap: null
          }));

          io.emit('initial-leaderboard-update', leaderBoardData);
        });



      })
      } else{
        socket.emit("session-status-update", {status: currentStatus, cars: []
        });
      }

    }
 });
}, 1000);

socket.on("disconnect", () => {
  clearInterval(interval);
});
}

const leaderBoardUpdate = (io) => {

  const query = `SELECT 
                    d.driver_first_name || ' ' || d.driver_last_name AS driver_name,
                    d.driver_car,
                    d.total_laps AS laps_completed,
                    l.lap_time AS fastest_lap
                 FROM
                    drivers d
                 LEFT JOIN
                    laps l
                 ON
                    d.driver_id = l.driver_id
                    AND d.fastest_lap_id = l.lap_number
                 WHERE
                    d.session_id = (SELECT session_id FROM sessions WHERE session_status = 'Active')
                
                 ORDER BY
                    fastest_lap ASC NULLS LAST;`

  DB.all(query, (err,rows) => {
    if (err) {
      console.log('Error quering leaderboard data', err.message);
      return;
    }
    const leaderBoard = rows.map((row) => ({
      driverName: row.driver_name,
      carNumber: row.driver_car,
      lapsCompleted: row.laps_completed,
      fastestLap: row.fastest_lap || null
    }));

    io.emit('leaderboard-update', leaderBoard);
    console.log('Leaderboard update emitted:', leaderBoard);
  });
};

const raceStatusAndTimerUpdate = (socket) => {
  const interval = setInterval(() =>  {

    const query = `SELECT 
                    race_mode AS raceMode,
                    remaining_time AS timer
                   FROM
                    sessions
                   WHERE
                    session_status = 'Active'
                   `
                  
    DB.get(query, (err, row) => {
      if (err) {
      console.log('Error quering race mode and timer data', err.message);
      return;
    }
    if(row) {
    const raceModeAndTimerUpdate = {
      raceMode: row.raceMode,
      timer: row.timer
    };
    
    socket.emit('race-mode-and-timer-update', raceModeAndTimerUpdate);
    //console.log('Race mode and timer update emitted:', raceModeAndTimerUpdate);
  }
  });
  }, 5000);

  socket.on("disconnect", () => {
    clearInterval(interval);
  });
}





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
