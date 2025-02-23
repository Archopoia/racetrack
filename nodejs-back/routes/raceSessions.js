import express from "express";
import { DB } from "../connect.js";

const router = express.Router();
let io; // Socket.IO instance

// Allow the main file to set the Socket.IO instance.
export function setSocketIO(socketIO) {
  io = socketIO;
}


export default router;
