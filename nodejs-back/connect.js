import sqlite3 from "sqlite3";
const sql3 = sqlite3.verbose();

const DB = new sql3.Database(
  "./racetrack.db",
  sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
  connected
);

function connected(err) {
  if (err) {
    console.log(err.message);
    return;
  }

  // Enable foreign key support
  DB.run("PRAGMA foreign_keys = ON", (pragmaErr) => {
    if (pragmaErr) {
      console.log("Error enabling foreign keys:", pragmaErr.message);
    } else {
      console.log("Foreign key support enabled.");
    }
  });
}

let sessions = `CREATE TABLE IF NOT EXISTS sessions (
    session_id INTEGER PRIMARY KEY,
    session_status TEXT,
    race_status TEXT,
    race_mode TEXT,
    session_start_time INTEGER,
    session_end_time INTEGER,
    race_start_time INTEGER,
    race_end_time INTEGER,
    race_duration INTEGER,
    remaining_time INTEGER,
    winner_driver_id INTEGER,
    FOREIGN KEY (winner_driver_id) REFERENCES drivers(driver_id) ON DELETE SET NULL
)`;


let drivers = `CREATE TABLE IF NOT EXISTS drivers (
    driver_id INTEGER PRIMARY KEY,
    driver_name TEXT NOT NULL,
    driver_car INTEGER NOT NULL,
    in_pit INTEGER,
    total_laps INTEGER,
    fastest_lap_id INTEGER,
    session_id INTEGER NOT NULL,
    FOREIGN KEY (fastest_lap_id) REFERENCES laps(lap_id) ON DELETE SET NULL,
    FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
)`;


let laps = `CREATE TABLE IF NOT EXISTS laps (
    lap_id INTEGER PRIMARY KEY,
    lap_number INTEGER,
    lap_start_time INTEGER,
    lap_end_time INTEGER,
    lap_time AS (lap_end_time - lap_start_time) STORED,
    driver_id INTEGER NOT NULL,
    session_id INTEGER NOT NULL,
    FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
)`;

// let incrementTotalLaps = `
//   CREATE TRIGGER IF NOT EXISTS increment_total_laps
//   AFTER INSERT ON laps
//   FOR EACH ROW
//   WHEN NEW.session_id IS NOT NULL AND NEW.driver_id IS NOT NULL
//   BEGIN
//     UPDATE drivers
//     SET total_laps = total_laps + 1
//     WHERE driver_id = NEW.driver_id AND session_id = NEW.session_id;
//   END;
// `;

// let decrementTotalLaps = `
//   CREATE TRIGGER IF NOT EXISTS decrement_total_laps
//   AFTER DELETE ON laps
//   FOR EACH ROW
//   WHEN OLD.session_id IS NOT NULL AND OLD.driver_id IS NOT NULL
//   BEGIN
//     UPDATE drivers
//     SET total_laps = total_laps - 1
//     WHERE driver_id = OLD.driver_id AND session_id = OLD.session_id;
//   END;
// `;

// let updateFastestLap = `
//   CREATE TRIGGER IF NOT EXISTS update_fastest_lap
//   AFTER INSERT OR UPDATE ON laps
//   FOR EACH ROW
//   WHEN NEW.session_id IS NOT NULL AND NEW.driver_id IS NOT NULL
//   BEGIN
//     UPDATE drivers
//     SET fastest_lap_id = (
//       SELECT lap_id
//       FROM laps
//       WHERE driver_id = NEW.driver_id AND session_id = NEW.session_id
//       ORDER BY lap_time ASC
//       LIMIT 1
//     )
//     WHERE driver_id = NEW.driver_id AND session_id = NEW.session_id;
//   END;
// `;

DB.run(sessions, [], (err) => {
  if (err) {
    console.error(`Error creating 'sessions' table: ${err.message}`);
    return;
  }
  console.log("Created 'sessions' table");
});

DB.run(drivers, [], (err) => {
  if (err) {
    console.error(`Error creating 'drivers' table: ${err.message}`);
    return;
  }
  console.log("Created 'drivers' table");
});

DB.run(laps, [], (err) => {
  if (err) {
    console.error(`Error creating 'laps' table: ${err.message}`);
    return;
  }
  console.log("Created 'laps' table");
});

// DB.run(incrementTotalLaps, [], (err) => {
//   if (err) {
//     console.error(
//       `Error creating trigger 'increment_total_laps': ${err.message}`
//     );
//   } else {
//     console.log("Created trigger 'increment_total_laps'");
//   }
// });

// DB.run(decrementTotalLaps, [], (err) => {
//   if (err) {
//     console.error(
//       `Error creating trigger 'decrement_total_laps': ${err.message}`
//     );
//   } else {
//     console.log("Created trigger 'decrement_total_laps'");
//   }
// });

// DB.run(updateFastestLap, [], (err) => {
//   if (err) {
//     console.error(
//       `Error creating trigger 'update_fastest_lap': ${err.message}`
//     );
//   } else {
//     console.log("Created trigger 'update_fastest_lap'");
//   }
// });

export { DB };
