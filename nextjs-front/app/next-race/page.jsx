'use client';

import { useEffect, useState } from 'react';
import socket from '../lib/socket';
import styles from './NextRace.module.css';

/**
 * NextRacePage
 *
 * This page displays details about the next race session.
 * It listens for several Socket.IO events:
 * - "announceNextRace": to receive a newly announced race.
 * - "raceSessionUpdated": to receive updates for the current race session.
 * - "nextRaceChange": to be notified if the next race session changes.
 *
 * The page also allows entering full screen mode.
 */
export default function NextRacePage() {
  // State to hold the current next race data.
  const [nextRace, setNextRace] = useState(null);

  useEffect(() => {
    // Handler: When a new race is announced.
    const handleAnnounce = (raceData) => {
      console.log('[NextRace] Announce Next Race:', raceData);
      setNextRace(raceData);
    };

    // Handler: When the current race session is updated.
    const handleUpdated = (updatedSession) => {
      setNextRace((prevRace) => {
        if (prevRace && updatedSession.session_id === prevRace.session_id) {
          console.log('[NextRace] Race Session Updated:', updatedSession);
          return updatedSession;
        }
        return prevRace;
      });
    };

    // Handler: When the next race changes.
    const handleNextRaceChange = (subsequentSession) => {
      console.log('[NextRace] Next Race Change:', subsequentSession);
      setNextRace(subsequentSession);
    };

    // Register Socket.IO event listeners.
    socket.on('announceNextRace', handleAnnounce);
    socket.on('raceSessionUpdated', handleUpdated);
    socket.on('nextRaceChange', handleNextRaceChange);

    // Cleanup: remove listeners on component unmount.
    return () => {
      socket.off('announceNextRace', handleAnnounce);
      socket.off('raceSessionUpdated', handleUpdated);
      socket.off('nextRaceChange', handleNextRaceChange);
    };
  }, []);

  // Function to enable full screen mode.
  const goFullScreen = () => {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  };

  // If no race is announced yet, display a placeholder message.
  if (!nextRace) {
    return (
      <div className={styles.nrContainer}>
        <h1 className={styles.nrTitle}>Next Race</h1>
        <p className={styles.nrMessage}>No race has been announced yet.</p>
        <button className={styles.nrFullScreenBtn} onClick={goFullScreen}>
          Enter Full Screen
        </button>
      </div>
    );
  }

  // Determine if the race has ended based on the session status.
  const raceEnded =
    nextRace.session_status === 'finished' ||
    nextRace.session_status === 'ended' ||
    nextRace.session_status === 'danger';

  // Render the race details and list of drivers.
  return (
    <div className={styles.nrContainer}>
      <button className={`${styles.nrFullScreenBtn} ${styles.topRight}`} onClick={goFullScreen}>
        Full Screen
      </button>
      <h1 className={styles.nrTitle}>Next Race Session</h1>
      {raceEnded && (
        <div className={styles.nrEndedBanner}>
          <h2>Race Ended</h2>
          <p>Please proceed to the paddock! 🎉</p>
        </div>
      )}
      <div className={styles.nrDetails}>
        <p>
          <strong>Session ID:</strong>
          <span>{nextRace.session_id}</span>
        </p>
        <p>
          <strong>Status:</strong>
          <span>{nextRace.session_status}</span>
        </p>
        <p>
          <strong>Mode:</strong>
          <span>{nextRace.race_mode}</span>
        </p>
        <p>
          <strong>Date:</strong>
          <span>
            {new Date(nextRace.session_start_time).toLocaleString('en-US', {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </span>
        </p>
      </div>
      <div className={styles.nrDrivers}>
        <h2>Drivers</h2>
        {nextRace.drivers && nextRace.drivers.length > 0 ? (
          <ul>
            {nextRace.drivers.map((driver) => (
              <li key={driver.driver_id}>
                <span className={styles.driverCar}>Car #{driver.driver_car}</span>
                <span className={styles.driverName}>{driver.driver_name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No drivers in this session</p>
        )}
      </div>
    </div>
  );
}
