const dotenv = require('dotenv');
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');

// Our routes
const raceRoutes = require('./routes/races');
const authRoutes = require('./routes/auth');
const { sessions, drivers, laps } = require('./data');
const { router: raceSessionsRouter, setSocketIO } = require('./routes/raceSessions');

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL,
    methods: ['GET', 'POST'],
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
io.on('connection', (socket) => {
  console.log('A user connected');

  // Example event for "Announce Next Race"
  socket.on('announceNextRace', (race) => {
    console.log('Announce next race event received on server:', race);
    io.emit('announceNextRace', race);
  });

  socket.on('disconnect', (reason) => {
    console.log('A user disconnected:', reason);
  });

  // Example event for updating a race session
  socket.on('updateRaceSession', (data) => {
    sessions.push(data);
    io.emit('raceSessionUpdated', data);
  });
});

// Attach routes
app.use('/auth', authRoutes);
app.use('/api/race-sessions', raceSessionsRouter);
app.use('/api/races', raceRoutes);

console.log('Auth Routes:', authRoutes);
console.log('Race Routes:', raceRoutes);

// Health check
app.get('/', (req, res) => {
  res.status(200).send('Yay, Nodejs server is running!');
});

app.get('/test', (req, res) => {
  res.send('Test route is working!');
});

// Link Socket.IO instance to raceSessions
setSocketIO(io);

// Start the server
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
