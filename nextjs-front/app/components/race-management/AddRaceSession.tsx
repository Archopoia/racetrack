'use client';

import { useState } from 'react';
import socket, { useRaceStore } from '../../lib/socket';
import type { Driver } from '../../types/race';

export default function AddRaceSession() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverName, setDriverName] = useState('');
  const addRace = useRaceStore(state => state.addRace);

  const [sessionData, setSessionData] = useState({
    session_id: '',
    session_status: '',
    race_mode: '',
  });

  // Instead of purely auto-assigning, let's prompt the user for a car number:
  const addDriver = () => {
    if (!driverName.trim()) return;

    // Check for duplicate driver name
    if (drivers.some(d => d.name.toLowerCase() === driverName.toLowerCase())) {
      alert('Driver name must be unique');
      return;
    }

    // Prompt for a car number
    const enteredCarNumber = prompt('Enter a car number (1-8)') || '';
    const carNum = parseInt(enteredCarNumber, 10);
    if (isNaN(carNum) || carNum < 1 || carNum > 8) {
      alert('Please enter a valid car number between 1 and 8');
      return;
    }

    // Check if that car number is already assigned
    if (drivers.some(d => d.carNumber === carNum)) {
      alert(`Car #${carNum} is already assigned. Please pick a different number.`);
      return;
    }

    // Create a new driver object
    const newDriver: Driver = {
      id: Math.random().toString(36).substr(2, 9),
      name: driverName.trim(),
      carNumber: carNum
    };

    setDrivers([...drivers, newDriver]);
    setDriverName('');
  };

  const handleCreateRaceSession = async (event: React.FormEvent) => {
    event.preventDefault(); // Prevent the default form submission

    const currentDate = new Date().toISOString(); // Get the current date in ISO format

    const sessionDataWithDate = {
      ...sessionData,
      date: currentDate, // Add the date property
      drivers: drivers // Include drivers in the session data
    };

    try {
      const res = await fetch('http://localhost:3002/api/race-sessions', {
        method: 'POST',
        body: JSON.stringify(sessionDataWithDate),
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        throw new Error('Failed to create race session');
      }

      const newRace = await res.json();
      addRace(newRace);
      socket.emit('race:created', newRace);
      setSessionData({ session_id: '', session_status: '', race_mode: '' });
      setDrivers([]); // Clear drivers after session creation
    } catch (err: any) {
      console.error('Failed to create race:', err);
      alert(err.message); // Show the error message to the user
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-4">Create New Race Session</h2>
      <form onSubmit={handleCreateRaceSession} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Add Driver
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              maxLength={50}
              placeholder="Enter driver name"
            />
            <button
              type="button"
              onClick={addDriver}
              disabled={!driverName.trim()}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
            >
              Add Driver
            </button>
          </div>
        </div>

        <div>
          <h3 className="font-medium text-gray-700">Drivers ({drivers.length}/8):</h3>
          <ul className="mt-2 divide-y divide-gray-200">
            {drivers.map(driver => (
              <li key={driver.id} className="py-2 flex justify-between items-center">
                <span>{driver.name} (Car #{driver.carNumber})</span>
                <button
                  type="button"
                  onClick={() => setDrivers(drivers.filter(d => d.id !== driver.id))}
                  className="text-red-500 hover:text-red-700"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Session ID
          </label>
          <input
            type="text"
            value={sessionData.session_id}
            onChange={(e) => setSessionData({ ...sessionData, session_id: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            placeholder="A short identifier"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Session Status
          </label>
          <input
            type="text"
            value={sessionData.session_status}
            onChange={(e) => setSessionData({ ...sessionData, session_status: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            placeholder="e.g. 'upcoming'"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Race Mode
          </label>
          <input
            type="text"
            value={sessionData.race_mode}
            onChange={(e) => setSessionData({ ...sessionData, race_mode: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            placeholder="e.g. 'practice', 'qualifying'"
          />
        </div>

        <button
          type="submit"
          disabled={drivers.length === 0}
          className="w-full bg-green-500 text-white py-2 px-4 rounded-md hover:bg-green-600 disabled:opacity-50"
        >
          Create Race Session
        </button>
      </form>
    </div>
  );
}
