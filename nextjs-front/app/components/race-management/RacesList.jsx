'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRaceStore } from '../../lib/socket';
import socket from '../../lib/socket';
import styles from './RacesList.module.css';

export default function RacesList() {
  const { upcomingRaces, setUpcomingRaces } = useRaceStore();
  const [editingRaceId, setEditingRaceId] = useState(null);
  const [editFormData, setEditFormData] = useState({
    session_id: '',
    session_status: '',
    race_mode: '',
    session_start_time: '',
    drivers: [],
    new_session_id: ''
  });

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

    socket.on('raceSessionUpdated', (updatedRace) => {
      setUpcomingRaces((prevRaces) =>
        prevRaces.map((race) =>
          race.session_id === updatedRace.session_id ? updatedRace : race
        )
      );
    });

    socket.on('raceSessionCreated', (newRace) => {
      setUpcomingRaces((prevRaces) => [...prevRaces, newRace]);
    });

    socket.on('raceSessionDeleted', (deletedRaceId) => {
      setUpcomingRaces((prevRaces) =>
        prevRaces.filter((race) => race.session_id !== deletedRaceId)
      );
    });

    return () => {
      socket.off('raceSessionUpdated');
      socket.off('raceSessionCreated');
      socket.off('raceSessionDeleted');
    };
  }, [fetchRaces, setUpcomingRaces]);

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
      drivers: race.drivers ? [...race.drivers] : [],
      new_session_id: ''
    });
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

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
      const bodyPayload = {
        session_status: editFormData.session_status,
        race_mode: editFormData.race_mode,
        session_start_time: editFormData.session_start_time,
        drivers: editFormData.drivers
      };
      if (editFormData.new_session_id && editFormData.new_session_id.trim() !== '') {
        bodyPayload.new_session_id = editFormData.new_session_id.trim();
      }
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/race-sessions/${editingRaceId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(bodyPayload)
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
    <div className={styles.listContainer}>
      <h2 className={styles.listTitle}>Upcoming Races</h2>
      {upcomingRaces.length === 0 ? (
        <p className={styles.noRaces}>No upcoming races scheduled</p>
      ) : (
        <div className={styles.raceList}>
          {upcomingRaces.map((race) => {
            const isEditing = editingRaceId === race.session_id;
            return (
              <div key={race.session_id} className={styles.raceCard}>
                <div className={styles.raceHeader}>
                  <h3 className={styles.raceId}>
                    Race Session: {race.session_id || '(No ID)'}
                  </h3>
                  <div className={styles.actionButtons}>
                    {!isEditing &&
                      race.session_status !== 'started' &&
                      race.session_status !== 'finished' && (
                        <button
                          onClick={() => startEditing(race)}
                          className={styles.actionButton}
                        >
                          ✏️ Edit
                        </button>
                      )}
                    <button
                      onClick={() => deleteRace(race.session_id)}
                      className={styles.actionButton}
                    >
                      🗑️ Delete
                    </button>
                    <button
                      onClick={() => announceNextRace(race)}
                      className={styles.actionButton}
                    >
                      📣 Announce
                    </button>
                  </div>
                </div>
                {isEditing ? (
                  <form onSubmit={saveEdit} className={styles.editForm}>
                    <div className={styles.group}>
                      <label className={styles.formLabel}>
                        Session ID (current: {editFormData.session_id}):
                      </label>
                      <input
                        name="new_session_id"
                        value={editFormData.new_session_id || ''}
                        onChange={(e) =>
                          setEditFormData({ ...editFormData, new_session_id: e.target.value })
                        }
                        className={styles.formInput}
                        placeholder="Enter new session ID (optional)"
                      />
                    </div>
                    <div className={styles.group}>
                      <label className={styles.formLabel}>Session Status:</label>
                      <select
                        name="session_status"
                        value={editFormData.session_status}
                        onChange={handleFieldChange}
                        className={styles.formSelect}
                      >
                        <option value="">Select status</option>
                        <option value="upcoming">Upcoming</option>
                        <option value="current">Current</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                    <div className={styles.group}>
                      <label className={styles.formLabel}>Race Mode:</label>
                      <select
                        name="race_mode"
                        value={editFormData.race_mode}
                        onChange={handleFieldChange}
                        className={styles.formSelect}
                      >
                        <option value="">Select race mode</option>
                        <option value="safe">Safe: No flag 🟢</option>
                        <option value="hazard">Hazard: Yellow flag 🟡</option>
                        <option value="danger">Danger: Red flag 🔴</option>
                        <option value="finish">Finish: Chequered flag ⚫️</option>
                      </select>
                    </div>
                    <div className={styles.group}>
                      <label className={styles.formLabel}>
                        Date (ISO string):
                      </label>
                      <input
                        name="session_start_time"
                        value={editFormData.session_start_time}
                        onChange={handleFieldChange}
                        className={styles.formInput}
                      />
                    </div>
                    <div className={styles.group}>
                      <label className={styles.formLabel}>Drivers:</label>
                      {editFormData.drivers && editFormData.drivers.length > 0 ? (
                        <ul className={styles.driverList}>
                          {editFormData.drivers.map((driver) => (
                            <li key={driver.driver_id} className={styles.driverItem}>
                              <span>
                                Car #{driver.driver_car}: {driver.driver_name} 🚗
                              </span>
                              <div className={styles.driverActions}>
                                <button
                                  type="button"
                                  onClick={() => renameDriver(driver.driver_id)}
                                  className={styles.actionButton}
                                >
                                  ✏️
                                </button>
                                <button
                                  type="button"
                                  onClick={() => reassignCar(driver.driver_id)}
                                  className={styles.actionButton}
                                >
                                  🔄
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeDriver(driver.driver_id)}
                                  className={styles.actionButton}
                                >
                                  🗑️
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.noDrivers}>No drivers available</p>
                      )}
                      <button
                        type="button"
                        onClick={addDriver}
                        className={styles.addBtn}
                      >
                        ➕ Add Driver
                      </button>
                    </div>
                    <div className={styles.formActions}>
                      <button type="submit" className={styles.submitButton}>
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className={styles.cancelButton}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className={styles.raceDetails}>
                    <p>
                      <strong>Session ID:</strong> <span>{race.session_id}</span>
                    </p>
                    <p>
                      <strong>Status:</strong> <span>{race.session_status}</span>
                    </p>
                    <p>
                      <strong>Mode:</strong> <span>{race.race_mode}</span>
                    </p>
                    <p>
                      <strong>Date:</strong>{' '}
                      <span>
                        {new Date(race.session_start_time).toLocaleString('en-US', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                    </p>
                    <h4 className={styles.driversTitle}>Drivers:</h4>
                    <ul className={styles.driverList}>
                      {race.drivers && race.drivers.length > 0 ? (
                        race.drivers.map((driver) => (
                          <li key={driver.driver_id} className={styles.driverItem}>
                            <span className={styles.driverCar}>
                              Car #{driver.driver_car}
                            </span>
                            <span className={styles.driverName}>
                              {driver.driver_name} 🚗
                            </span>
                          </li>
                        ))
                      ) : (
                        <li className={styles.noDrivers}>No drivers available</li>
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
