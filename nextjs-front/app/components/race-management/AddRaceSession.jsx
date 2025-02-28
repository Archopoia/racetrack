'use client';

import { useState } from 'react';
import socket, { useRaceStore } from '../../lib/socket';
import styles from './AddRaceSession.module.css';

export default function AddRaceSession() {
  const [drivers, setDrivers] = useState([]);
  const [driverName, setDriverName] = useState('');
  const addRace = useRaceStore((state) => state.addRace);

  // Add a new driver
  const addDriver = () => {
    if (drivers.length >= 8) {
      alert('Maximum 8 drivers are already added.');
      return;
    }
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
      driver_name: driverName.trim(),
      driver_car: parsedCar,
    };
    setDrivers([...drivers, newDriver]);
    setDriverName('');
  };

  const removeDriver = (index) => {
    setDrivers(drivers.filter((_, i) => i !== index));
  };

  const renameDriver = (index) => {
    const current = drivers[index];
    const newName = prompt("Enter new driver name:", current.driver_name);
    if (newName && newName.trim() !== "") {
      if (drivers.some((d, i) => i !== index && d.driver_name.toLowerCase() === newName.trim().toLowerCase())) {
        alert("Driver name must be unique!");
        return;
      }
      const updatedDrivers = [...drivers];
      updatedDrivers[index].driver_name = newName.trim();
      setDrivers(updatedDrivers);
    }
  };

  const changeDriverNumber = (index) => {
    const current = drivers[index];
    const newCarStr = prompt("Enter new car number (1-8):", current.driver_car);
    const newCar = parseInt(newCarStr, 10);
    if (isNaN(newCar) || newCar < 1 || newCar > 8) {
      alert("Please enter a valid car number (1-8).");
      return;
    }
    if (drivers.some((d, i) => i !== index && d.driver_car === newCar)) {
      alert(`Car #${newCar} is already assigned.`);
      return;
    }
    const updatedDrivers = [...drivers];
    updatedDrivers[index].driver_car = newCar;
    setDrivers(updatedDrivers);
  };

  const handleCreateRaceSession = (e) => {
    e.preventDefault();
    // *** FIX: Use Date.now() to get timestamp in ms ***
    const currentTime = Date.now();
    const body = {
      session_start_time: currentTime,
      drivers,
    };
    // Emit a socket event to create the race session and log the response.
    socket.emit('createRaceSession', body, (response) => {
      console.log('Response from createRaceSession:', response);
      if (response.error) {
        alert(`Failed to create race session: ${response.error}`);
      } else {
        addRace(response);
        setDrivers([]);
      }
    });
  };

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Create New Race Session</h2>
      <form onSubmit={handleCreateRaceSession}>
        <div className={styles.group}>
          <label className={styles.label}>Driver Name:&nbsp;</label>
          <input
            id="driverName"
            type="text"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            className={styles.inputField}
            placeholder="Enter driver name"
          />
          <button
            type="button"
            className={styles.addBtn}
            onClick={addDriver}
            disabled={drivers.length >= 8}
          >
            ➕ Add Driver
          </button>
        </div>
        {drivers.length >= 8 && (
          <p style={{ color: 'red', fontSize: '0.9em' }}>
            Maximum 8 drivers have been added. All cars are assigned.
          </p>
        )}
        <ul className={styles.driverList}>
          {drivers.map((d, index) => (
            <li key={index}>
              {d.driver_name} (Car #{d.driver_car} 🚗)
              <button type="button" onClick={() => renameDriver(index)}>
                ✏️
              </button>
              <button type="button" onClick={() => changeDriverNumber(index)}>
                🔢
              </button>
              <button type="button" onClick={() => removeDriver(index)}>
                🗑️
              </button>
            </li>
          ))}
        </ul>
        <button type="submit" className={styles.submitBtn} disabled={drivers.length === 0}>
          Create Race Session
        </button>
      </form>
    </div>
  );
}
