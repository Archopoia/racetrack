import dotenv from "dotenv";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const PORT = process.env.PORT || 3001;

// Socket.IO setup
io.on("connection", (socket) => {
  console.log("A user connected");
  socket.on("disconnect", () => console.log("A user disconnected"));
});

// ********* Routes *********
// Health check
app.get("/", (req, res) => {
  res.status(200).send("Yay, Nodejs server is running!");
});

// Member 1
// Race sessions GET, POST, PUT, DELETE

// Member 2
// Race modes PUT
// Next race GET

// Member 3
// Lap times POST, GET
// Leader board GET

// All members
// Authentication

// Server start
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
