'use client';

import { useEffect, useState } from 'react';
import { useRaceStore } from '../../lib/socket';
import socket from '../../lib/socket';
import styles from './RacesList.module.css';

/**
 * RacesList Component
 *
 * This component displays a list of race sessions.
 * It uses Socket.IO to:
 * - Retrieve the current list of sessions ("getAllSessions").
 * - Listen for updates via "updateSessions" and "sessionDataUpdate" events.
 *
 * It also provides functionality to:
 * - Edit session drivers (only for inactive sessions).
 * - Delete sessions.
 * - Announce sessions.
 */
export default function RacesList() {
  const { upcomingRaces, setUpcomingRaces } = useRaceStore();
  const [editingRaceId, setEditingRaceId] = useState(null);
  const [editFormData, setEditFormData] = useState({
    session_id: '',
    drivers: []
  });

  // Function to request an updated list of sessions.
  const refreshSessions = () => {
    socket.emit("getAllSessions");
  };

  useEffect(() => {
    // Initial fetch of sessions.
    refreshSessions();

    // Listen for session list updates.
    socket.on("updateSessions", (sessions) => {
      setUpcomingRaces(sessions);
    });

    // NEW: Listen for individual session updates and refresh the list.
    socket.on("sessionDataUpdate", () => {
      refreshSessions();
    });

    // Cleanup listeners on component unmount.
    return () => {
      socket.off("updateSessions");
      socket.off("sessionDataUpdate");
    };
  }, [setUpcomingRaces]);

  // Function to announce a race session.
  const handleAnnounce = (race) => {
    socket.emit("announceNextRace", race);
    alert("Race session announced!");
  };

  // Function to delete a race session.
  const deleteRace = (raceId) => {
    if (!confirm('Are you sure you want to delete this race?')) return;
    socket.emit("race:deleted", raceId, (response) => {
      if (response.error) {
        alert(`Error deleting race: ${response.error}`);
      }
      refreshSessions();
    });
  };

  // Enter edit mode if the session is inactive.
  const startEditing = (race) => {
    if (race.session_status !== 'inactive') {
      alert('You can only edit drivers if the session is inactive.');
      return;
    }
    setEditingRaceId(race.session_id);
    setEditFormData({
      session_id: race.session_id,
      drivers: race.drivers ? [...race.drivers] : []
    });
  };

  // In edit mode, remove a driver from the session.
  const removeDriver = (driverId) => {
    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers.filter((d) => d.driver_id !== driverId)
    }));
  };

  // In edit mode, rename a driver.
  const renameDriver = (driverId) => {
    const newName = prompt('Enter new driver name:');
    if (!newName) return;
    if (
      editFormData.drivers.some(
        (d) => d.driver_id !== driverId && d.driver_name.toLowerCase() === newName.toLowerCase()
      )
    ) {
      alert('Driver name must be unique.');
      return;
    }
    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) =>
        d.driver_id === driverId ? { ...d, driver_name: newName.trim() } : d
      )
    }));
  };

  // In edit mode, change the assigned car number for a driver.
  const changeDriverNumber = (driverId) => {
    const newCarStr = prompt('Enter new car number (1-8):');
    const newCar = parseInt(newCarStr, 10);
    if (isNaN(newCar) || newCar < 1 || newCar > 8) {
      alert('Please enter a valid car number (1-8).');
      return;
    }
    if (
      editFormData.drivers.some(
        (d) => d.driver_id !== driverId && d.driver_car === newCar
      )
    ) {
      alert(`Car #${newCar} is already assigned.`);
      return;
    }
    setEditFormData((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) =>
        d.driver_id === driverId ? { ...d, driver_car: newCar } : d
      )
    }));
  };

  // In edit mode, add a new driver to the session.
  const addDriver = () => {
    const newName = prompt('Enter driver name:');
    if (!newName) return;
    if (
      editFormData.drivers.some(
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
    if (editFormData.drivers.some((d) => d.driver_car === car)) {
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
      drivers: [...prev.drivers, newDriver]
    }));
  };

  // Save the changes made in edit mode.
  const saveEdit = (e) => {
    e.preventDefault();
    if (!editingRaceId) return;
    const bodyPayload = { session_id: editingRaceId, drivers: editFormData.drivers };
    // Emit the update event over Socket.IO.
    socket.emit('updateRaceSession', bodyPayload, (response) => {
      if (response.error) {
        alert(`Failed to update race session: ${response.error}`);
      } else {
        setEditingRaceId(null);
        refreshSessions();
      }
    });
  };

  // Cancel edit mode.
  const cancelEdit = () => {
    setEditingRaceId(null);
  };

  return (
    <div className={styles.listContainer}>
      <h2 className={styles.listTitle}>Race Sessions</h2>
      {upcomingRaces.length === 0 ? (
        <p className={styles.noRaces}>No race sessions available</p>
      ) : (
        <div className={styles.raceList}>
          {upcomingRaces.map((race) => (
            <div
              key={race.session_id}
              className={`${styles.raceCard} ${race.session_status === 'active' ? styles.activeSession : ''}`}
            >
              <div className={styles.raceHeader}>
                <h3 className={styles.raceId}>Race Session: {race.session_id}</h3>
                <div className={styles.actionButtons}>
                  {race.session_status === 'inactive' && editingRaceId !== race.session_id && (
                    <button onClick={() => startEditing(race)} className={styles.actionButton}>
                      Edit
                    </button>
                  )}
                  <button onClick={() => deleteRace(race.session_id)} className={styles.actionButton}>
                    Delete
                  </button>
                  <button onClick={() => handleAnnounce(race)} className={styles.actionButton}>
                    Announce
                  </button>
                </div>
              </div>
              {editingRaceId === race.session_id ? (
                <div className={styles.editForm}>
                  <form onSubmit={saveEdit} className={styles.editFormContent}>
                    <h4>Drivers:</h4>
                    {editFormData.drivers && editFormData.drivers.length > 0 ? (
                      <ul className={styles.driverList}>
                        {editFormData.drivers.map((driver) => (
                          <li key={driver.driver_id} className={styles.driverItem}>
                            <span>
                              {driver.driver_name} (Car #{driver.driver_car} 🚗)
                            </span>
                            <button type="button" onClick={() => renameDriver(driver.driver_id)}>
                              ✏️
                            </button>
                            <button type="button" onClick={() => changeDriverNumber(driver.driver_id)}>
                              🔢
                            </button>
                            <button type="button" onClick={() => removeDriver(driver.driver_id)}>
                              🗑️
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.noDrivers}>No drivers available</p>
                    )}
                    <button type="button" onClick={addDriver}>
                      ➕ Add Driver
                    </button>
                    <div className={styles.editFormButtons}>
                      <button type="submit">Save</button>
                      <button type="button" onClick={cancelEdit}>Cancel</button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className={styles.raceDetails}>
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
                  {race.drivers && race.drivers.length > 0 ? (
                    <ul className={styles.driverList}>
                      {race.drivers.map((driver) => (
                        <li key={driver.driver_id} className={styles.driverItem}>
                          <span>
                            {driver.driver_name} (Car #{driver.driver_car} 🚗)
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={styles.noDrivers}>No drivers available</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
