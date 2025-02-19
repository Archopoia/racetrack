'use client';

import { io } from 'socket.io-client';
import { create } from 'zustand';

// Use environment variable to set the URL
const URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Try to get token from localStorage (this code runs on the client)
let token = null;
if (typeof window !== 'undefined') {
  token = localStorage.getItem("token");
}

// If no token exists, assume a public connection for specific pages
const path = typeof window !== "undefined" ? window.location.pathname : "";

// Define public routes based on the current URL
const publicRoutes = {
  "/next-race": "next-race",
  "/leader-board": "leaderboard",
  "/race-flags": "race-flags",
  "/race-countdown": "race-countdown",
};

// Determine the appropriate query parameter for the WebSocket connection
const query = token ? {} : { route: publicRoutes[path] || "default" };

const isAuthenticated = !!token;

const socket = io(URL, {
  withCredentials: isAuthenticated, // Only send credentials if authenticated
  auth: isAuthenticated ? { token } : {},
  query,
});

export const useRaceStore = create((set) => ({
  currentRace: null,
  upcomingRaces: [],
  setCurrentRace: (race) => set({ currentRace: race }),
  setUpcomingRaces: (races) => set({ upcomingRaces: Array.isArray(races) ? races : [] }),
  addRace: (race) =>
    set((state) => ({
      upcomingRaces: Array.isArray(state.upcomingRaces)
        ? [...state.upcomingRaces, race]
        : [race],
    })),
  updateRace: (race) =>
    set((state) => ({
      upcomingRaces: Array.isArray(state.upcomingRaces)
        ? state.upcomingRaces.map((r) =>
          r.session_id === race.session_id ? race : r
        )
        : [],
    })),
  // Instead of doing an HTTP fetch call, we now simply emit a socket event.
  fetchRaces: async () => {
    socket.emit("getAllSessions");
  },
}));

socket.on('connect', () => {
  console.log('Connected to server');
});

socket.on('disconnect', (reason) => {
  console.log('Disconnected from server:', reason);
});

export default socket;
