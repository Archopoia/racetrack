'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRaceStore } from '../../lib/socket';
import socket from '../../lib/socket';

export default function RacesList() {
  const { upcomingRaces, setUpcomingRaces } = useRaceStore();

  const fetchRaces = useCallback(async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions`);
      if (!response.ok) {
        throw new Error(`Network response was not ok: ${response.status}`);
      }
      const data = await response.json();

      const filtered = data.filter(
        (race) => race.session_status !== 'started' && race.session_status !== 'finished'
      );
      setUpcomingRaces(filtered);
    } catch (error) {
      console.error('Failed to fetch races:', error);
    }
  }, [setUpcomingRaces]);

  useEffect(() => {
    fetchRaces();
  }, [fetchRaces]);

  const deleteRace = async (raceId) => {
    if (!confirm('Are you sure you want to delete this race?')) return;
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions/${raceId}`,
        { method: 'DELETE', credentials: 'include' }
      );
      if (!response.ok) {
        throw new Error('Server returned non-OK for delete');
      }
      await fetchRaces();
      socket.emit('race:deleted', raceId);
    } catch (err) {
      console.error('Failed to delete race:', err);
      alert('Failed to delete race session');
    }
  };

  const announceNextRace = (race) => {
    socket.emit('announceNextRace', race);
    alert('Next race announced!');
  };

  const [editingRaceId, setEditingRaceId] = useState(null);
  const [editFormData, setEditFormData] = useState({
    session_id: '',
    session_status: '',
    race_mode: '',
    session_start_time: '',
    drivers: []
  });

  const startEditing = (race) => {
    if (race.session_status === 'started' || race.session_status === 'finished') {
      alert('Cannot edit this race once it has started or finished.');
      return;
    }
    setEditingRaceId(race.session_id);
    setEditFormData({
      session_id: race.session_id,
      session_status: race.session_status || '',
      race_mode: race.race_mode || '',
      session_start_time: race.session_start_time || '',
      drivers: race.drivers ? [...race.drivers] : []
    });
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Driver editing
  const removeDriver = (driverId) => {
    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.filter((d) => d.driver_id !== driverId) || []
    }));
  };

  const renameDriver = (driverId) => {
    const newName = prompt('Enter new driver name:');
    if (!newName) return;

    if (
      editFormData.drivers?.some(
        (d) => d.driver_id !== driverId && d.driver_name.toLowerCase() === newName.toLowerCase()
      )
    ) {
      alert('Driver name must be unique.');
      return;
    }

    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.map((d) =>
        d.driver_id === driverId ? { ...d, driver_name: newName } : d
      ) || []
    }));
  };

  const addDriver = () => {
    const newName = prompt('Enter driver name:');
    if (!newName) return;

    if (
      editFormData.drivers?.some(
        (d) => d.driver_name.toLowerCase() === newName.toLowerCase()
      )
    ) {
      alert('Driver name must be unique.');
      return;
    }

    const carStr = prompt('Enter car number (1-8):') || '';
    const car = parseInt(carStr, 10);
    if (isNaN(car) || car < 1 || car > 8) {
      alert('Please enter a valid car number (1-8).');
      return;
    }
    if (editFormData.drivers?.some((d) => d.driver_car === car)) {
      alert(`Car #${car} is already assigned.`);
      return;
    }

    const newId = Math.random().toString(36).slice(2, 9);
    const newDriver = {
      driver_id: newId,
      driver_name: newName.trim(),
      driver_car: car
    };

    setEditFormData((prev) => ({
      ...prev,
      drivers: [...(prev.drivers || []), newDriver]
    }));
  };

  const reassignCar = (driverId) => {
    const carStr = prompt('Enter new car number (1-8):') || '';
    const newCar = parseInt(carStr, 10);
    if (isNaN(newCar) || newCar < 1 || newCar > 8) {
      alert('Please enter a valid car number (1-8).');
      return;
    }

    if (
      editFormData.drivers?.some(
        (d) => d.driver_id !== driverId && d.driver_car === newCar
      )
    ) {
      alert(`Car #${newCar} is already taken.`);
      return;
    }

    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.map((d) => {
        if (d.driver_id === driverId) {
          return { ...d, driver_car: newCar };
        }
        return d;
      }) || []
    }));
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingRaceId) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions/${editingRaceId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            session_status: editFormData.session_status,
            race_mode: editFormData.race_mode,
            session_start_time: editFormData.session_start_time,
            drivers: editFormData.drivers
          })
        }
      );
      if (!response.ok) {
        throw new Error('Failed to update race session');
      }

      setEditingRaceId(null);
      await fetchRaces();
    } catch (err) {
      console.error(err);
      alert('Failed to update race session');
    }
  };

  const cancelEdit = () => {
    setEditingRaceId(null);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-4">Upcoming Races</h2>

      {upcomingRaces.length === 0 ? (
        <p className="text-gray-500">No upcoming races scheduled</p>
      ) : (
        <div className="space-y-4">
          {upcomingRaces.map((race) => {
            const isEditing = editingRaceId === race.session_id;

            return (
              <div key={race.session_id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-medium">
                    Race Session: {race.session_id || '(No ID)'}
                  </h3>
                  <div className="flex gap-2">
                    {!isEditing && race.session_status !== 'started' && race.session_status !== 'finished' && (
                      <button
                        onClick={() => startEditing(race)}
                        className="bg-yellow-300 px-2 py-1 rounded"
                      >
                        Edit
                      </button>
                    )}
                    <button
                      onClick={() => deleteRace(race.session_id)}
                      className="bg-red-300 px-2 py-1 rounded"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => announceNextRace(race)}
                      className="bg-blue-300 px-2 py-1 rounded"
                    >
                      Announce
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <form onSubmit={saveEdit} className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Session Status:
                      </label>
                      <input
                        name="session_status"
                        value={editFormData.session_status}
                        onChange={handleFieldChange}
                        className="mt-1 block w-full rounded border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Race Mode:
                      </label>
                      <input
                        name="race_mode"
                        value={editFormData.race_mode}
                        onChange={handleFieldChange}
                        className="mt-1 block w-full rounded border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Date (ISO string):
                      </label>
                      <input
                        name="session_start_time"
                        value={editFormData.session_start_time}
                        onChange={handleFieldChange}
                        className="mt-1 block w-full rounded border-gray-300"
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-700">Drivers:</h4>
                      {editFormData.drivers && editFormData.drivers.length > 0 ? (
                        <ul className="space-y-1 mt-1">
                          {editFormData.drivers.map((driver) => (
                            <li key={driver.driver_id} className="flex items-center justify-between">
                              <span>
                                Car #{driver.driver_car}: {driver.driver_name}
                              </span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => renameDriver(driver.driver_id)}
                                  className="text-blue-600"
                                >
                                  Rename
                                </button>
                                <button
                                  type="button"
                                  onClick={() => reassignCar(driver.driver_id)}
                                  className="text-blue-600"
                                >
                                  Reassign Car
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeDriver(driver.driver_id)}
                                  className="text-red-600"
                                >
                                  Remove
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>No drivers available</p>
                      )}
                      <button
                        type="button"
                        onClick={addDriver}
                        className="mt-2 px-2 py-1 bg-green-200 text-sm rounded"
                      >
                        Add Driver
                      </button>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button type="submit" className="bg-green-400 px-3 py-1 rounded">
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="bg-gray-300 px-3 py-1 rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <p>
                      <strong>Status:</strong> {race.session_status}
                    </p>
                    <p>
                      <strong>Mode:</strong> {race.race_mode}
                    </p>
                    <p>
                      <strong>Date:</strong>{' '}
                      {race.session_start_time
                        ? new Date(race.session_start_time).toLocaleString('en-US')
                        : ''}
                    </p>
                    <h4 className="text-sm font-medium text-gray-700 mt-2">Drivers:</h4>
                    <ul className="grid grid-cols-2 gap-2">
                      {race.drivers && race.drivers.length > 0 ? (
                        race.drivers.map((driver) => (
                          <li key={driver.driver_id} className="text-sm text-gray-600">
                            Car #{driver.driver_car}: {driver.driver_name}
                          </li>
                        ))
                      ) : (
                        <li>No drivers available</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
