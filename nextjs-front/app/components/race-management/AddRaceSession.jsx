'use client';

import { useState } from 'react';
import socket, { useRaceStore } from '../../lib/socket';

export default function AddRaceSession() {
  const [drivers, setDrivers] = useState([]);
  const [driverName, setDriverName] = useState('');

  // For the new session, we store session_id, session_status, race_mode
  const [sessionData, setSessionData] = useState({
    session_id: '',
    session_status: '',
    race_mode: ''
  });

  const addRace = useRaceStore((state) => state.addRace);

  const addDriver = () => {
    if (!driverName.trim()) {
      alert('Driver name cannot be empty');
      return;
    }

    const carStr = prompt('Enter a car number (1-8)');
    if (!carStr) return;

    const parsedCar = parseInt(carStr, 10);
    if (isNaN(parsedCar) || parsedCar < 1 || parsedCar > 8) {
      alert('Please enter a valid car number between 1 and 8');
      return;
    }

    // Check for duplicate driver name
    const lowerName = driverName.trim().toLowerCase();
    if (drivers.some(d => d.driver_name.toLowerCase() === lowerName)) {
      alert('Driver name must be unique');
      return;
    }
    // Check if car # used
    if (drivers.some(d => d.driver_car === parsedCar)) {
      alert(`Car #${parsedCar} is already assigned.`);
      return;
    }

    const newDriver = {
      driver_id: Math.random().toString(36).substr(2, 9),
      driver_name: driverName.trim(),
      driver_car: parsedCar
    };

    setDrivers([...drivers, newDriver]);
    setDriverName('');
  };

  const handleCreateRaceSession = async (e) => {
    e.preventDefault();

    const currentTime = new Date().toISOString();

    const body = {
      session_id: sessionData.session_id,
      session_status: sessionData.session_status,
      race_mode: sessionData.race_mode,
      session_start_time: currentTime,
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
      addRace(newRace);
      socket.emit('race:created', newRace);

      setSessionData({ session_id: '', session_status: '', race_mode: '' });
      setDrivers([]);
    } catch (err) {
      console.error('Failed to create race:', err);
      alert(err.message);
    }
  };

  return (
    <div style={{ background: 'white', padding: '1rem', borderRadius: 4 }}>
      <h2>Create New Race Session</h2>

      <form onSubmit={handleCreateRaceSession}>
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

        <ul>
          {drivers.map((d) => (
            <li key={d.driver_id}>
              {d.driver_name} (Car #{d.driver_car})
            </li>
          ))}
        </ul>

        <div>
          <label>Session ID:&nbsp;</label>
          <input
            value={sessionData.session_id}
            onChange={(e) =>
              setSessionData({ ...sessionData, session_id: e.target.value })
            }
          />
        </div>

        <div>
          <label>Session Status:&nbsp;</label>
          <input
            value={sessionData.session_status}
            onChange={(e) =>
              setSessionData({ ...sessionData, session_status: e.target.value })
            }
          />
        </div>

        <div>
          <label>Race Mode:&nbsp;</label>
          <input
            value={sessionData.race_mode}
            onChange={(e) =>
              setSessionData({ ...sessionData, race_mode: e.target.value })
            }
          />
        </div>

        <button type="submit" disabled={drivers.length === 0}>
          Create Race Session
        </button>
      </form>
    </div>
  );
}
