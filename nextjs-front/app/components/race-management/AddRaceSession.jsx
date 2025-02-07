'use client';

import { useState } from 'react';
import socket, { useRaceStore } from '../../lib/socket';
import styles from './AddRaceSession.module.css';

export default function AddRaceSession() {
  const [drivers, setDrivers] = useState([]);
  const [driverName, setDriverName] = useState('');
  const [sessionData, setSessionData] = useState({
    session_id: '',
    session_status: '',
    race_mode: ''
  });

  const addRace = useRaceStore((state) => state.addRace);

  const addDriver = () => {
    if (!driverName.trim()) {
      alert('Driver name cannot be empty 😠');
      return;
    }
    const carStr = prompt('Enter a car number (1-8) 🚗');
    if (!carStr) return;
    const parsedCar = parseInt(carStr, 10);
    if (isNaN(parsedCar) || parsedCar < 1 || parsedCar > 8) {
      alert('Please enter a valid car number between 1 and 8 🚙');
      return;
    }
    const lowerName = driverName.trim().toLowerCase();
    if (drivers.some(d => d.driver_name.toLowerCase() === lowerName)) {
      alert('Driver name must be unique! ⚠️');
      return;
    }
    if (drivers.some(d => d.driver_car === parsedCar)) {
      alert(`Car #${parsedCar} is already assigned. 🚗❌`);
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
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions`, {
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
    <div className={styles.container}>
      <h2 className={styles.title}>Create New Race Session</h2>
      <form onSubmit={handleCreateRaceSession}>
        <div className={styles.group}>
          <label className={styles.label}>Driver Name:&nbsp;</label>
          <input
            className={styles.input}
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
          <button type="button" className={styles.addBtn} onClick={addDriver}>
            ➕ Add Driver
          </button>
        </div>
        <ul className={styles.driverList}>
          {drivers.map((d) => (
            <li key={d.driver_id}>
              {d.driver_name} (Car #{d.driver_car} 🚗)
            </li>
          ))}
        </ul>
        <div className={styles.group}>
          <label className={styles.label}>Session ID:&nbsp;</label>
          <input
            className={styles.input}
            value={sessionData.session_id}
            onChange={(e) =>
              setSessionData({ ...sessionData, session_id: e.target.value })
            }
            placeholder="ID must be an integer"
          />
        </div>
        <div className={styles.group}>
          <label className={styles.label}>Session Status:&nbsp;</label>
          <select
            className={styles.select}
            value={sessionData.session_status}
            onChange={(e) =>
              setSessionData({ ...sessionData, session_status: e.target.value })
            }
          >
            <option value="">Select status</option>
            <option value="upcoming">Upcoming</option>
            <option value="current">Current</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className={styles.group}>
          <label className={styles.label}>Race Mode:&nbsp;</label>
          <select
            className={styles.select}
            value={sessionData.race_mode}
            onChange={(e) =>
              setSessionData({ ...sessionData, race_mode: e.target.value })
            }
          >
            <option value="">Select race mode</option>
            <option value="safe">Safe: No flag 🟢</option>
            <option value="hazard">Hazard: Yellow flag 🟡</option>
            <option value="danger">Danger: Red flag 🔴</option>
            <option value="finish">Finish: Chequered flag ⚫️</option>
          </select>
        </div>
        <button type="submit" className={styles.submitBtn} disabled={drivers.length === 0}>
          Create Race Session
        </button>
      </form>
    </div>
  );
}
