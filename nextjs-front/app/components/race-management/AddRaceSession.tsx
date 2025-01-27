'use client';

import { useState } from 'react';
import socket, { useRaceStore } from '../../lib/socket';

interface Driver {
  driver_id: string;
  driver_name: string;
  driver_car: number;
}

export default function AddRaceSession() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverName, setDriverName] = useState('');

  // For the new session, we store session_id, session_status, race_mode
  const [sessionData, setSessionData] = useState({
    session_id: '',
    session_status: '',
    race_mode: ''
  });

  const addRace = useRaceStore((state) => state.addRace);

  /**
   * Adds a driver to the local "drivers" array
   * using a prompt for the car number.
   */
  const addDriver = () => {
    if (!driverName.trim()) {
      alert('Driver name cannot be empty');
      return;
    }

    // Prompt for a car number
    const carStr = prompt('Enter a car number (1-8)');
    if (!carStr) return; // user pressed cancel

    const parsedCar = parseInt(carStr, 10);
    if (isNaN(parsedCar) || parsedCar < 1 || parsedCar > 8) {
      alert('Please enter a valid car number between 1 and 8');
      return;
    }

    // Check for duplicate driver names
    const lowerName = driverName.trim().toLowerCase();
    if (drivers.some((d) => d.driver_name.toLowerCase() === lowerName)) {
      alert('Driver name must be unique');
      return;
    }

    // Check if that car number is already taken
    if (drivers.some((d) => d.driver_car === parsedCar)) {
      alert(`Car #${parsedCar} is already assigned.`);
      return;
    }

    const newDriver: Driver = {
      driver_id: Math.random().toString(36).substr(2, 9),
      driver_name: driverName.trim(),
      driver_car: parsedCar
    };

    setDrivers([...drivers, newDriver]);
    setDriverName('');
  };

  /**
   * Creates a new race session, sending the required fields:
   * session_id, session_status, race_mode, session_start_time, drivers.
   */
  const handleCreateRaceSession = async (e: React.FormEvent) => {
    e.preventDefault();

    // The server checks 'session_start_time' as "date/time"
    const currentTime = new Date().toISOString();

    const body = {
      session_id: sessionData.session_id,
      session_status: sessionData.session_status,
      race_mode: sessionData.race_mode,
      session_start_time: currentTime, // The server needs this field
      drivers
    };

    try {
      const res = await fetch('http://localhost:3002/api/race-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        throw new Error('Failed to create race session');
      }

      const newRace = await res.json();
      // Add to local store
      addRace(newRace);
      // Broadcast a socket event if needed
      socket.emit('race:created', newRace);

      // Reset form
      setSessionData({ session_id: '', session_status: '', race_mode: '' });
      setDrivers([]);
    } catch (err) {
      console.error('Failed to create race:', err);
      alert((err as Error).message);
    }
  };

  return (
    <div style={{ background: 'white', padding: '1rem', borderRadius: 4 }}>
      <h2>Create New Race Session</h2>

      <form onSubmit={handleCreateRaceSession}>
        {/* Driver Input */}
        <div>
          <label>Driver Name:&nbsp;</label>
          <input
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
          <button type="button" onClick={addDriver}>
            Add Driver
          </button>
        </div>

        {/* Drivers List */}
        <ul>
          {drivers.map((d) => (
            <li key={d.driver_id}>
              {d.driver_name} (Car #{d.driver_car})
            </li>
          ))}
        </ul>

        {/* Session ID */}
        <div>
          <label>Session ID:&nbsp;</label>
          <input
            value={sessionData.session_id}
            onChange={(e) =>
              setSessionData({ ...sessionData, session_id: e.target.value })
            }
          />
        </div>

        {/* Session Status */}
        <div>
          <label>Session Status:&nbsp;</label>
          <input
            value={sessionData.session_status}
            onChange={(e) =>
              setSessionData({ ...sessionData, session_status: e.target.value })
            }
          />
        </div>

        {/* Race Mode */}
        <div>
          <label>Race Mode:&nbsp;</label>
          <input
            value={sessionData.race_mode}
            onChange={(e) =>
              setSessionData({ ...sessionData, race_mode: e.target.value })
            }
          />
        </div>

        {/* Submit */}
        <button type="submit" disabled={drivers.length === 0}>
          Create Race Session
        </button>
      </form>
    </div>
  );
}
