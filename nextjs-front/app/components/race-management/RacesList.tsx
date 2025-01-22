'use client';

import { useEffect, useState, useCallback, FormEvent, ChangeEvent } from 'react';
import { useRaceStore } from '@/lib/socket';
import socket from '../../lib/socket';

interface Driver {
  id: string;
  name: string;
  carNumber: number;
}

// This interface matches what your server returns for a race session
interface RaceSession {
  id: string;
  session_id?: string;
  session_status?: string;
  race_mode?: string;
  date?: string;
  drivers?: Driver[];
}

export default function RacesList() {
  const { upcomingRaces, setUpcomingRaces } = useRaceStore();

  // We'll define a helper to fetch races
  const fetchRaces = useCallback(async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions`);
      if (!response.ok) {
        throw new Error(`Network response was not ok: ${response.status}`);
      }
      const data = await response.json();
      setUpcomingRaces(data);
    } catch (error) {
      console.error('Failed to fetch races:', error);
    }
  }, [setUpcomingRaces]);

  // On mount, load them
  useEffect(() => {
    fetchRaces();
  }, [fetchRaces]);

  // ========== Delete a Race Session ==========
  const deleteRace = async (raceId: string) => {
    if (!confirm('Are you sure you want to delete this race?')) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions/${raceId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Server returned non-OK for delete');
      }
      // Re-fetch updated sessions from the server
      fetchRaces();

      // Optionally emit a socket event if you want
      socket.emit('race:deleted', raceId);

    } catch (err) {
      console.error('Failed to delete race:', err);
      alert('Failed to delete race session');
    }
  };

  // ========== Announce Next Race ==========
  const announceNextRace = (race: RaceSession) => {
    // Emit the entire race object to the server
    socket.emit('announceNextRace', race);
    alert('Next race announced!');
  };

  // Format date/time for display
  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // ========== Editing State ==========
  // Which race are we editing? null = none
  const [editingRaceId, setEditingRaceId] = useState<string | null>(null);

  // The form data for editing
  const [editFormData, setEditFormData] = useState<RaceSession>({
    id: '',
    session_id: '',
    session_status: '',
    race_mode: '',
    date: '',
    drivers: []
  });

  // ========== Start Editing ==========
  const startEditing = (race: RaceSession) => {
    setEditingRaceId(race.id);
    // Copy the race data into local state
    setEditFormData({
      id: race.id,
      session_id: race.session_id || '',
      session_status: race.session_status || '',
      race_mode: race.race_mode || '',
      date: race.date || '',
      drivers: race.drivers ? [...race.drivers] : []
    });
  };

  // ========== Handle Field Changes ==========
  const handleFieldChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // ========== Driver Editing Helpers ==========

  // Remove a driver by ID
  const removeDriver = (driverId: string) => {
    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.filter((d) => d.id !== driverId) || []
    }));
  };

  // Add a new driver (simple approach using a prompt for the name)
  const addDriver = () => {
    const newName = prompt('Enter driver name:');
    if (!newName) return;
    // Generate a random ID
    const newId = Math.random().toString(36).substr(2, 9);
    // Next carNumber is drivers.length + 1
    const newCarNumber = (editFormData.drivers?.length || 0) + 1;

    const newDriver: Driver = {
      id: newId,
      name: newName,
      carNumber: newCarNumber
    };

    setEditFormData((prev) => ({
      ...prev,
      drivers: [...(prev.drivers || []), newDriver]
    }));
  };

  // If you want to rename a driver, you can do a similar approach:
  const renameDriver = (driverId: string) => {
    const newName = prompt('Enter new driver name:');
    if (!newName) return;

    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers?.map((d) =>
        d.id === driverId
          ? { ...d, name: newName }
          : d
      ) || []
    }));
  };

  // ========== Save Edited Race ==========
  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingRaceId) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions/${editingRaceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          session_status: editFormData.session_status,
          race_mode: editFormData.race_mode,
          date: editFormData.date,
          drivers: editFormData.drivers
        })
      });
      if (!response.ok) {
        throw new Error('Failed to update race session');
      }
      // Clear editing state, re-fetch updated data
      setEditingRaceId(null);
      fetchRaces();
    } catch (err) {
      console.error(err);
      alert('Failed to update race session');
    }
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingRaceId(null);
  };

  // Render
  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-4">Upcoming Races</h2>

      {upcomingRaces.length === 0 ? (
        <p className="text-gray-500">No upcoming races scheduled</p>
      ) : (
        <div className="space-y-4">
          {upcomingRaces.map((race: RaceSession) => {
            const isEditing = editingRaceId === race.id;

            return (
              <div key={race.id} className="border rounded-lg p-4">
                {/* ======= Race Header ======= */}
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-medium">
                    {/* Show ID or session_id, or time */}
                    Race Session: {race.session_id || '(No ID)'}
                  </h3>
                  <div className="flex gap-2">
                    {/* Edit button if not editing */}
                    {!isEditing && (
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

                {/* ======= Editing Mode ======= */}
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
                        name="date"
                        value={editFormData.date}
                        onChange={handleFieldChange}
                        className="mt-1 block w-full rounded border-gray-300"
                      />
                    </div>

                    {/* ====== Drivers Editing ====== */}
                    <div>
                      <h4 className="text-sm font-medium text-gray-700">Drivers:</h4>
                      {editFormData.drivers && editFormData.drivers.length > 0 ? (
                        <ul className="space-y-1 mt-1">
                          {editFormData.drivers.map((driver) => (
                            <li key={driver.id} className="flex items-center justify-between">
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

                    {/* ====== Save/Cancel Buttons ====== */}
                    <div className="flex gap-2 mt-3">
                      <button
                        type="submit"
                        className="bg-green-400 px-3 py-1 rounded"
                      >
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
                  /* ======= Display Mode ======= */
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

                    <h4 className="text-sm font-medium text-gray-700 mt-2">Drivers:</h4>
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
