// server.js (if you still want it)
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const raceRoutes = require('./routes/races');
const authRoutes = require('./routes/auth');

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const PORT = process.env.PORT || 3002;

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`Received request: ${req.method} ${req.url}`);
  next();
});

// Socket.IO
io.on('connection', (socket) => {
  console.log('A user connected');
  socket.on('disconnect', () => console.log('A user disconnected'));
});

// Routes
app.use('/auth', authRoutes);
app.use('/races', raceRoutes);

app.get('/', (req, res) => {
  res.status(200).send('Yay, Nodejs server is running!');
});

// Start
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
