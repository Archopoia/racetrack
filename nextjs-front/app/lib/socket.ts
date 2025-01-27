'use client';

import { io } from 'socket.io-client';
import { create } from 'zustand';
import type { RaceSession } from '@/types/race';

const socket = io('http://localhost:3002'); // Adjust the URL as needed

interface RaceStore {
  currentRace: RaceSession | null;
  upcomingRaces: RaceSession[];
  setCurrentRace: (race: RaceSession | null) => void;
  setUpcomingRaces: (races: RaceSession[]) => void;
  addRace: (race: RaceSession) => void;
  updateRace: (race: RaceSession) => void;
  fetchRaces: () => Promise<void>;
}

export const useRaceStore = create<RaceStore>((set) => ({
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