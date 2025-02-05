import { DB } from "../connect.js";



export async function setLeaderboard(io){

    io.on("connection", (socket) => {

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

function updateLeaderboard(sessionId){

    const query = `SELECT 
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

        return new Promise((resolve, reject) => {
            DB.all(query, [sessionId], (err, rows) => {
                if (err) {
                    console.log('Error querying leaderboard data', err.message);
                    reject(err);
                    return;
                }

                if (rows.length === 0) {
                    console.log('No data found for sessionId:', sessionId);
                }

                const leaderBoard = rows.map((row) => ({
                    driverName: row.driver_name,
                    carNumber: row.driver_car,
                    lapsCompleted: row.laps_completed,
                    fastestLap: row.fastest_lap || null
                }));
                resolve(leaderBoard);
            });
});
}