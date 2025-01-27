'use client';

import { useEffect, useState, useCallback, FormEvent, ChangeEvent } from 'react';
import { useRaceStore } from '@/lib/socket';
import socket from '../../lib/socket';

interface Driver {
  id: string;
  name: string;
  carNumber: number;
}

interface RaceSession {
  id: string;
  session_id?: string;
  session_status?: string;  // e.g. "upcoming", "started", "finished"
  race_mode?: string;
  date?: string;
  drivers?: Driver[];
}

export default function RacesList() {
  const { upcomingRaces, setUpcomingRaces } = useRaceStore();

  // -- Fetch sessions from server
  const fetchRaces = useCallback(async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions`);
      if (!response.ok) {
        throw new Error(`Network response was not ok: ${response.status}`);
      }
      const data = await response.json();

      // Filter out only "started" or "finished" to vanish :
      const filtered = data.filter(race => race.session_status !== 'started' && race.session_status !== 'finished');
      setUpcomingRaces(filtered);

    } catch (error) {
      console.error('Failed to fetch races:', error);
    }
  }, [setUpcomingRaces]);

  // -- On mount, load sessions
  useEffect(() => {
    fetchRaces();
  }, [fetchRaces]);

  // -- Delete a race
  const deleteRace = async (raceId: string) => {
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

  // -- Announce the next race
  const announceNextRace = (race: RaceSession) => {
    socket.emit('announceNextRace', race);
    alert('Next race announced!');
  };

  // -- Format date for display
  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // -- Editing State
  const [editingRaceId, setEditingRaceId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<RaceSession>({
    id: '',
    session_id: '',
    session_status: '',
    race_mode: '',
    date: '',
    drivers: []
  });

  // -- Start Editing a Race
  const startEditing = (race: RaceSession) => {
    // If it's not upcoming, block editing. Remove this check if you want to allow edits anytime.
    if (race.session_status === 'started' || race.session_status === 'finished') {
      alert('Cannot edit this race once it has started or finished.');
      return;
    }
    setEditingRaceId(race.id);
    setEditFormData({
      id: race.id,
      session_id: race.session_id || '',
      session_status: race.session_status || '',
      race_mode: race.race_mode || '',
      date: race.date || '',
      drivers: race.drivers ? [...race.drivers] : []
    });
  };

  // -- Handle text field changes for session_status, race_mode, date
  const handleFieldChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ---------------------------
  // Driver Editing Functions
  // ---------------------------

  // Remove a driver
  const removeDriver = (driverId: string) => {
    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.filter((d) => d.id !== driverId) || []
    }));
  };

  // Rename a driver
  const renameDriver = (driverId: string) => {
    const newName = prompt('Enter new driver name:');
    if (!newName) return;

    // Check if that name is already used
    if (
      editFormData.drivers?.some(
        (d) => d.id !== driverId && d.name.toLowerCase() === newName.toLowerCase()
      )
    ) {
      alert('Driver name must be unique.');
      return;
    }

    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.map((d) =>
        d.id === driverId ? { ...d, name: newName } : d
      ) || []
    }));
  };

  // Add a new driver
  const addDriver = () => {
    const newName = prompt('Enter driver name:');
    if (!newName) return;

    // Check name uniqueness
    if (
      editFormData.drivers?.some(
        (d) => d.name.toLowerCase() === newName.toLowerCase()
      )
    ) {
      alert('Driver name must be unique.');
      return;
    }

    // Prompt for a car number
    const carStr = prompt('Enter car number (1-8):') || '';
    const carNum = parseInt(carStr, 10);
    if (isNaN(carNum) || carNum < 1 || carNum > 8) {
      alert('Please enter a valid car number between 1 and 8.');
      return;
    }
    if (
      editFormData.drivers?.some((d) => d.carNumber === carNum)
    ) {
      alert(`Car #${carNum} is already assigned. Choose another.`);
      return;
    }

    const newId = Math.random().toString(36).slice(2, 9);
    const newDriver: Driver = {
      id: newId,
      name: newName.trim(),
      carNumber: carNum
    };

    setEditFormData((prev) => ({
      ...prev,
      drivers: [...(prev.drivers || []), newDriver]
    }));
  };

  // Reassign a driver's car number
  const reassignCarNumber = (driverId: string) => {
    const carStr = prompt('Enter new car number (1-8):') || '';
    const carNum = parseInt(carStr, 10);
    if (isNaN(carNum) || carNum < 1 || carNum > 8) {
      alert('Please enter a valid car number (1-8).');
      return;
    }

    // Check if that car is already assigned
    if (
      editFormData.drivers?.some(
        (d) => d.id !== driverId && d.carNumber === carNum
      )
    ) {
      alert(`Car #${carNum} is already taken.`);
      return;
    }

    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.map((d) => {
        if (d.id === driverId) {
          return { ...d, carNumber: carNum };
        }
        return d;
      }) || []
    }));
  };

  // ---------------------------
  // Save the Edited Race
  // ---------------------------
  const saveEdit = async (e: FormEvent) => {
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
            date: editFormData.date,
            drivers: editFormData.drivers
          })
        }
      );
      if (!response.ok) {
        throw new Error('Failed to update race session');
      }

      // Done: re-fetch or update local state
      setEditingRaceId(null);
      await fetchRaces();

    } catch (err) {
      console.error(err);
      alert('Failed to update race session');
    }
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingRaceId(null);
  };

  // ---------------------------
  // Rendering
  // ---------------------------
  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-4">Upcoming Races</h2>

      {upcomingRaces.length === 0 ? (
        <p className="text-gray-500">No upcoming races scheduled</p>
      ) : (
        <div className="space-y-4">
          {upcomingRaces.map((race) => {
            const isEditing = editingRaceId === race.id;

            return (
              <div key={race.id} className="border rounded-lg p-4">
                {/* Header */}
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-medium">
                    Race Session: {race.session_id || '(No ID)'}
                  </h3>
                  <div className="flex gap-2">
                    {/* Show "Edit" if it's upcoming and not editing */}
                    {!isEditing && (race.session_status !== 'started' && race.session_status !== 'finished') && (
                      <button
                        onClick={() => startEditing(race)}
                        className="bg-yellow-300 px-2 py-1 rounded"
                      >
                        Edit
                      </button>
                    )}
                    <button
                      onClick={() => deleteRace(race.id)}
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

                {/* Editing Mode */}
                {isEditing ? (
                  <form onSubmit={saveEdit} className="space-y-3">
                    {/* Session Status */}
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

                    {/* Race Mode */}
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

                    {/* Date */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Date (ISO string):
                      </label>
                      <input
                        name="date"
                        value={editFormData.date}
                        onChange={handleFieldChange}
                        className="mt-1 block w-full rounded border-gray-300"
                      />
                    </div>

                    {/* Drivers */}
                    <div>
                      <h4 className="text-sm font-medium text-gray-700">Drivers:</h4>
                      {editFormData.drivers && editFormData.drivers.length > 0 ? (
                        <ul className="space-y-1 mt-1">
                          {editFormData.drivers.map((driver) => (
                            <li
                              key={driver.id}
                              className="flex items-center justify-between"
                            >
                              <span>
                                Car #{driver.carNumber}: {driver.name}
                              </span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => renameDriver(driver.id)}
                                  className="text-blue-600"
                                >
                                  Rename
                                </button>
                                <button
                                  type="button"
                                  onClick={() => reassignCarNumber(driver.id)}
                                  className="text-blue-600"
                                >
                                  Reassign Car
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeDriver(driver.id)}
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

                    {/* Save/Cancel */}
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
                  // Display Mode
                  <div>
                    <p>
                      <strong>Status:</strong> {race.session_status}
                    </p>
                    <p>
                      <strong>Mode:</strong> {race.race_mode}
                    </p>
                    <p>
                      <strong>Date:</strong>{' '}
                      {race.date ? new Date(race.date).toLocaleString('en-US') : ''}
                    </p>

                    <h4 className="text-sm font-medium text-gray-700 mt-2">
                      Drivers:
                    </h4>
                    <ul className="grid grid-cols-2 gap-2">
                      {race.drivers && race.drivers.length > 0 ? (
                        race.drivers.map((driver: Driver) => (
                          <li key={driver.id} className="text-sm text-gray-600">
                            Car #{driver.carNumber}: {driver.name}
                          </li>
                        ))
                      ) : (
                        <li key="no-driver">No drivers available</li>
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
