import { DB } from "../connect.js";



export async function setLeaderboard(io){

    io.on("connection", (socket) => {

        socket.on("getLeaderboard", async () => {
            try {
                const leaderBoard = await updateLeaderboard();
                io.emit('leaderboardUpdate', leaderBoard);
                console.log('Leaderboard update emitted:', leaderBoard);
            } catch (err) {
                console.log('Error updating leaderboard:', err.message);
            }
        });

        socket.on('startRace', async ({sessionId}) => {
            try {
                const leaderBoard = await updateLeaderboard(sessionId);
                io.emit('leaderboardUpdate', leaderBoard);
                console.log('Leaderboard update emitted:', leaderBoard);
            } catch (err) {
                console.log('Error updating leaderboard:', err.message);
            }
        });

        socket.on('logLap', async ({sessionId}) => {

            // 1s delay to make sure lap gets logged before the leaderboard updates
            await delay(1000); 

            try {
                console.log(`Lap data received to leaderboard: ${JSON.stringify(sessionId)}`);
            const leaderBoard = await updateLeaderboard(sessionId);
            io.emit('leaderboardUpdate', leaderBoard);
            console.log('Leaderboard update emitted:', leaderBoard);
        } catch (err) {
            console.log('Error updating leaderboard:', err.message);
        }
            
 });
        socket.on("disconnect", () => console.log("User disconnected"))
        });
    
     }

     function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function updateLeaderboard(sessionId) {
        return new Promise((resolve, reject) => {
            // If sessionId is not provided, fetch the active session
            if (sessionId === null || sessionId === undefined) {
                const sessionQuery = `SELECT session_id FROM sessions WHERE race_status = 'active'`;
    
                DB.get(sessionQuery, [], (err, row) => {
                    if (err) {
                        console.error("Error retrieving sessionId:", err.message);
                        reject(err);
                        return;
                    }
                    if (!row) {
                        console.warn("⚠️ No active session found.");
                        resolve([]); 
                        return;
                    }
    
                    sessionId = row.session_id;
                    console.log("Session ID retrieved from DB:", sessionId);
    
                    
                    fetchLeaderboard(sessionId, resolve, reject);
                });
            } else {
                
                fetchLeaderboard(sessionId, resolve, reject);
            }
        });
    }
    
   
    function fetchLeaderboard(sessionId, resolve, reject) {
        const query = `
            SELECT 
                d.driver_name AS driver_name,
                d.driver_car,
                d.total_laps AS laps_completed,
                l.lap_time AS fastest_lap
            FROM drivers d
            LEFT JOIN laps l
                ON d.driver_id = l.driver_id
                AND d.fastest_lap_id = l.lap_number 
            WHERE d.session_id = ?
            ORDER BY
                fastest_lap IS NULL, fastest_lap ASC;`;
    
        DB.all(query, [sessionId], (err, rows) => {
            if (err) {
                console.error(" Error querying leaderboard data:", err.message);
                reject(err);
                return;
            }
    
            if (rows.length === 0) {
                console.warn("No leaderboard data found for sessionId:", sessionId);
            }
    
            const leaderBoard = rows.map((row) => ({
                driverName: row.driver_name,
                carNumber: row.driver_car,
                lapsCompleted: row.laps_completed,
                fastestLap: row.fastest_lap || null
            }));
    
            resolve(leaderBoard);
        });
    }