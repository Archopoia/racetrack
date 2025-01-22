const dotenv = require("dotenv");
const express = require("express");
const { createServer } = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const raceRoutes = require("./routes/races").default;
const authRoutes = require("./routes/auth").default;
const { sessions, drivers, laps } = require("./data"); // Import your data structures
const raceSessionsRouter = require('./routes/raceSessions').default;
const { setSocketIO } = require('./routes/raceSessions'); // Import the function

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: process.env.FRONTEND_URL, // Ensure this is set to your frontend's URL
        methods: ["GET", "POST"],
        credentials: true
    }
});
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`Incoming request: ${req.method} ${req.url}`);
  next();
});

// Socket.IO setup
io.on("connection", (socket) => {
  console.log("A user connected");

  // When the front desk emits 'announceNextRace' with the full race object
  socket.on("announceNextRace", (race) => {
    console.log("Announce next race event received on server:", race);
    // Broadcast to *all* connected clients, including the Next Race screen
    io.emit("announceNextRace", race);
  });
  socket.on("disconnect", (reason) => {
    console.log("A user disconnected:", reason);
  });

  // Handle events here
  socket.on('updateRaceSession', (data) => {
    sessions.push(data);
    io.emit('raceSessionUpdated', data);
  });
});

// Routes
app.use("/auth", authRoutes);
app.use("/api/race-sessions", raceSessionsRouter);
app.use('/api/races', raceRoutes);

console.log('Auth Routes:', authRoutes);
console.log('Race Routes:', raceRoutes);

// Health check
app.get("/", (req, res) => {
  res.status(200).send("Yay, Nodejs server is running!");
});

app.get('/test', (req, res) => {
  res.send('Test route is working!');
});

// After initializing Socket.IO
setSocketIO(io); // Set the Socket.IO instance

// Server start
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
