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

// If no token exists, assume a public connection for pages like next-race.
const query = token ? {} : { route: "next-race" };

const socket = io(URL, {
  auth: token ? { token } : {},
  query,
});

export const useRaceStore = create((set) => ({
  currentRace: null,
  upcomingRaces: [],
  setCurrentRace: (race) => set({ currentRace: race }),
  setUpcomingRaces: (races) => set({ upcomingRaces: Array.isArray(races) ? races : [] }),
  addRace: (race) => set((state) => ({
    upcomingRaces: Array.isArray(state.upcomingRaces)
      ? [...state.upcomingRaces, race]
      : [race]
  })),
  updateRace: (race) => set((state) => ({
    upcomingRaces: Array.isArray(state.upcomingRaces)
      ? state.upcomingRaces.map(r =>
        r.session_id === race.session_id ? race : r
      )
      : []
  })),
  fetchRaces: async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions`);
      const data = await response.json();
      console.log('Fetched race sessions:', data);
      if (Array.isArray(data)) {
        set({ upcomingRaces: data });
      } else if (data && typeof data === 'object') {
        // If data is a single object, wrap it in an array.
        set({ upcomingRaces: [data] });
      } else {
        console.error('Fetched data is not iterable:', data);
        set({ upcomingRaces: [] });
      }
    } catch (error) {
      console.error('Failed to fetch races:', error);
    }
  }
}));

socket.on('connect', () => {
  console.log('Connected to server');
});

socket.on('disconnect', (reason) => {
  console.log('Disconnected from server:', reason);
});

export default socket;
