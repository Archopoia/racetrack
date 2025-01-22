import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import raceRoutes from './routes/races';
import authRoutes from './routes/auth';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const PORT = process.env.PORT || 3002;

// Middleware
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

// Socket.IO setup
io.on("connection", (socket) => {
  console.log("A user connected");
  socket.on("disconnect", () => console.log("A user disconnected"));
});

// Routes
app.use("/auth", authRoutes);
app.use("/races", raceRoutes);

// Health check
app.get("/", (req, res) => {
  res.status(200).send("Yay, Nodejs server is running!");
});

// Server start
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});