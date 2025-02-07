import { DB } from "../connect.js";


export async function setLapTracker(io){

    io.on("connection", (socket) => {
        console.log("User connected");

        socket.on("getRaceUpdate", () => {
          console.log("Race update request recieved")
          raceUpdate(null, io);
        })

        socket.on('startRace', ({ sessionId }) => {
            console.log("Race start event recieved, session ID: " + sessionId)
            raceUpdate(sessionId, io)

        });

        socket.on('logLap', async (data) => {
            console.log(`Lap data received:  ${JSON.stringify(data)}`);
            await logLap(data, io);
            
        })
      
        socket.on("disconnect", () => console.log("User disconnected"))
        });
      }

      export function raceUpdate(sessionId, io) {
        if (!sessionId) {
            const sessionQuery = `
                SELECT session_id, race_mode, race_status 
                FROM sessions 
                WHERE session_status = 'active'`;
    
            DB.get(sessionQuery, [], (err, row) => {
                if (err) {
                    console.error("Error retrieving sessionId:", err.message);
                    return; 
                }
    
                if (!row) {
                    console.warn("No active session found.");
                    return;  
                }
    
                const { session_id, race_mode, race_status } = row;
                console.log(`Session ID retrieved from DB: ${session_id}`);
    
                
                getCarNumbers(session_id, race_mode, race_status, io);
            });
        } else {
            
            const statusQuery = `
                SELECT race_mode, race_status 
                FROM sessions 
                WHERE session_id = ?`;
    
            DB.get(statusQuery, [sessionId], (err, row) => {
                if (err) {
                    console.error("Error retrieving race details:", err.message);
                    return
                }
    
                const { race_mode, race_status } = row || {}; 
                getCarNumbers(sessionId, race_mode, race_status, io);
            });
        }
    }
    
    // fetch car numbers and emit race update
    function getCarNumbers(sessionId, raceMode, raceStatus, io) {
        const carQuery = `SELECT driver_car FROM drivers WHERE session_id = ?`;
    
        DB.all(carQuery, [sessionId], (err, carRows) => {
            if (err) {
                console.error("Error retrieving car numbers:", err.message);
                return;
            }
    
            const carNumbers = (carRows || []).map(row => row.driver_car); // 
            io.emit("raceUpdate", { sessionId, cars: carNumbers, raceMode, raceStatus });
    
            console.log(`Race update event emitted: ${JSON.stringify({ sessionId, carNumbers, raceMode, raceStatus })}`);
        });
    }

  async function logLap({ sessionId, carNumber, timestamp}, io){

        try {
            const driver = await findDriver(carNumber);
            if (!driver) {
              console.error(`Driver not found for car ${carNumber}`);
              return;
            }
        
            const lapNumber = await calculateLapNumber(driver);
            await calculateLapTime(driver, lapNumber, timestamp);
            await insertLapRecord(driver, lapNumber, timestamp);
        
            const lapData = { sessionId, carNumber, lapNumber, timestamp };
            console.log(`Lap logged: ${JSON.stringify(lapData)}`);
          } catch (err) {
            console.error("Error logging lap:", err.message);
          }
    }
  
  // Find driver assigned to this car
    async function findDriver(carNumber) {
      const query = `
      SELECT driver_id, session_id
      FROM drivers 
      WHERE driver_car = ? 
      AND session_id = (SELECT session_id FROM sessions WHERE session_status = 'active')`
      ;
      return new Promise((resolve, reject) => {
        DB.get(query, [carNumber], (err, driver) => ( err ?  reject(err) : resolve(driver)));
    });
    }
    
      //Count the laps already logged for this driver and session
    async function calculateLapNumber(driver) {
        const countQuery = `
          SELECT COUNT(*) AS lapCount 
          FROM laps 
          WHERE driver_id = ? AND session_id = ?`
          ;
          return new Promise((resolve, reject) => {
        DB.get(countQuery, [driver.driver_id, driver.session_id], (err, row) => {
          if (err) return reject(err);
  
          const lapNumber = (row.lapCount || 0) + 1;
  
          // update the total laps of the driver
          const lapQuery = `
            UPDATE drivers 
            SET total_laps = ? 
            WHERE driver_id = ? AND session_id = ?`
  
          DB.run(lapQuery, [row.lapCount, driver.driver_id, driver.session_id], (UpdateErr) => {
            if (UpdateErr) return reject(UpdateErr);
            resolve(lapNumber);
        });
      });
    });
  }
  
      //update last lap with lap_end
    async function calculateLapTime(driver, lapNumber, timestamp){
      
      const prevLap = lapNumber -1
      return new Promise((resolve, reject) => {
        const updateLapEndQuery = `
        UPDATE laps 
        SET lap_end_time = ? 
        WHERE driver_id= ? AND session_id = ? AND lap_number = ?`
  
         DB.run(updateLapEndQuery, [timestamp, driver.driver_id, driver.session_id, prevLap], (err) => {
         if (err) return reject(err);
  
      // insert fastest lap
      const updateFastestLapQuery = `
        UPDATE drivers 
        SET fastest_lap_id = (
        SELECT lap_number
        FROM laps
        WHERE driver_id= ? AND session_id = ?
        ORDER BY lap_time asc
        LIMIT 1)
        WHERE driver_id= ? AND session_id = ? `
  
      DB.run(updateFastestLapQuery, [driver.driver_id, driver.session_id, driver.driver_id,driver.session_id], (fastestLapErr) => {
          if (fastestLapErr) return reject(fastestLapErr);
           resolve();
          }
        );
      });
    });
  }
  
    async function insertLapRecord(driver, lapNumber, timestamp) {
        const insertQuery = `
            INSERT INTO laps (lap_number, lap_start_time, driver_id, session_id) 
            VALUES (?, ?, ?, ?)`;
    
        return new Promise((resolve, reject) => {      
            DB.run(insertQuery, [lapNumber, timestamp, driver.driver_id, driver.session_id], (err) => {
            if (err) return reject(err);
            resolve();
         }
        );
     });
    }

    