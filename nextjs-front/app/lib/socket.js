'use client';

import { io } from 'socket.io-client';
import { create } from 'zustand';

const socket = io('http://localhost:3002'); // Adjust the URL if needed

// We no longer have a RaceStore interface. We'll just keep plain JS usage.
export const useRaceStore = create((set) => ({
  currentRace: null,
  upcomingRaces: [],
  setCurrentRace: (race) => set({ currentRace: race }),
  setUpcomingRaces: (races) => set({ upcomingRaces: races }),
  addRace: (race) => set((state) => ({
    upcomingRaces: [...state.upcomingRaces, race]
  })),
  updateRace: (race) => set((state) => ({
    upcomingRaces: state.upcomingRaces.map(r =>
      r.session_id === race.session_id ? race : r
    )
  })),
  fetchRaces: async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/races`);
      const data = await response.json();
      set({ upcomingRaces: data });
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
