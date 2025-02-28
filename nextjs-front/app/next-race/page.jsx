'use client';

import { useEffect, useState } from 'react';
import socket from '../lib/socket';
import styles from './NextRace.module.css';

export default function NextRacePage() {
  const [sessions, setSessions] = useState([]);
  const [displaySession, setDisplaySession] = useState(null);
  const [showBanner, setShowBanner] = useState(false);

  // Request sessions list on mount and listen for updates.
  useEffect(() => {
    socket.emit("getAllSessions");

    const handleUpdateSessions = (sessionsList) => {
      console.log("[NextRace] Received sessions update:", sessionsList);
      setSessions(sessionsList);
    };

    socket.on("updateSessions", handleUpdateSessions);
    socket.on("sessionDataUpdate", () => {
      socket.emit("getAllSessions");
    });
    socket.on("raceSessionCreated", () => {
      socket.emit("getAllSessions");
    });

    return () => {
      socket.off("updateSessions", handleUpdateSessions);
      socket.off("sessionDataUpdate");
      socket.off("raceSessionCreated");
    };
  }, []);

  // Determine which session to display and whether to show the paddock banner.
  useEffect(() => {
    if (sessions.length === 0) {
      setDisplaySession(null);
      setShowBanner(false);
      return;
    }
    // Sort sessions by session_id in ascending order.
    const sortedSessions = sessions.slice().sort((a, b) => a.session_id - b.session_id);

    // Filter sessions that have not yet started (race_start_time is null).
    const upcoming = sortedSessions.filter(s => s.race_start_time === null);

    if (upcoming.length === 0) {
      setDisplaySession(null);
      setShowBanner(false);
      return;
    }


    const nextSession = upcoming[0];

    let shouldShowBanner = false;
    const previousSessions = sortedSessions.filter(s => s.session_id < nextSession.session_id);
    if (previousSessions.length > 0) {
      const previousSession = previousSessions[previousSessions.length - 1];
      if (previousSession.session_status === "inactive") {
        shouldShowBanner = true;
      }
    } else {
      shouldShowBanner = false;
    }

    setDisplaySession(nextSession);
    setShowBanner(shouldShowBanner);
  }, [sessions]);

  useEffect(() => {
    document.title = "Next Race"; // Set the page title dynamically
  }, []);

  // Full screen button functionality.
  const goFullScreen = () => {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  };

  if (!displaySession) {
    return (
      <div className={styles.nrContainer}>
        <h1 className={styles.nrTitle}>Next Race</h1>
        <p className={styles.nrMessage}>No upcoming race session available.</p>
        <button className={styles.nrFullScreenBtn} onClick={goFullScreen}>
          Enter Full Screen
        </button>
      </div>
    );
  }

  return (
    <div className={styles.nrContainer}>
      <button className={`${styles.nrFullScreenBtn} ${styles.topRight}`} onClick={goFullScreen}>
        Full Screen
      </button>
      {showBanner ? (
        <>
          <h1 className={styles.nrTitle}>Race Finished</h1>
          <div className={styles.nrEndedBanner}>
            <h2>Race Finished</h2>
            <p>Please proceed to the paddock! 🎉</p>
          </div>
        </>
      ) : (
        <h1 className={styles.nrTitle}>Next Race Session</h1>
      )}
      <div className={styles.nrDetails}>
        <p>
          <strong>Session ID:</strong>
          <span>{displaySession.session_id}</span>
        </p>
        <p>
          <strong>Status:</strong>
          <span>{displaySession.session_status}</span>
        </p>
        <p>
          <strong>Mode:</strong>
          <span>{displaySession.race_mode}</span>
        </p>
        <p>
          <strong>Date:</strong>
          <span>
            {new Date(displaySession.session_start_time).toLocaleString('en-US', {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </span>
        </p>
      </div>
      <div className={styles.nrDrivers}>
        <h2>Drivers</h2>
        {displaySession.drivers && displaySession.drivers.length > 0 ? (
          <ul>
            {displaySession.drivers.map((driver) => (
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
