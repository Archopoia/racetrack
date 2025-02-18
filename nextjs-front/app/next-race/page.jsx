'use client';

import { useEffect, useState } from 'react';
import socket from '../lib/socket';
import styles from './NextRace.module.css';

/**
 * NextRacePage
 *
 * This page displays one of two displays based on the current sessions:
 *
 * 1) If there is an active session whose race mode is "danger":
 *    - This display shows the active session details along with an additional banner message: "Please proceed to the paddock! 🎉"
 *
 * 2) Otherwise, if there is a next (upcoming) race session (with session_status "inactive")
 *    that comes after the currently active session:
 *    - This display shows that upcoming race session.
 *
 * The page always requests the full list of sessions and then computes which one to show.
 * It also provides a full-screen button.
 */
export default function NextRacePage() {
  // State to hold the full sessions list from the server.
  const [sessions, setSessions] = useState([]);
  // State to hold the session that should be displayed.
  const [displaySession, setDisplaySession] = useState(null);
  // Display type: either "activeDanger" (active session with danger mode)
  // or "nextInactive" (upcoming inactive session).
  const [displayType, setDisplayType] = useState("");

  // Request sessions list on mount and listen for updates.
  useEffect(() => {
    // Ask the server for the sessions.
    socket.emit("getAllSessions");

    const handleUpdateSessions = (sessionsList) => {
      console.log("[NextRace] Received sessions update:", sessionsList);
      setSessions(sessionsList);
    };

    // Listen for the full sessions update.
    socket.on("updateSessions", handleUpdateSessions);

    // Also, if any session data changes, re-request the sessions.
    socket.on("sessionDataUpdate", () => {
      socket.emit("getAllSessions");
    });

    return () => {
      socket.off("updateSessions", handleUpdateSessions);
      socket.off("sessionDataUpdate");
    };
  }, []);

  // Determine which session to display whenever the sessions list changes.
  useEffect(() => {
    if (sessions.length === 0) {
      setDisplaySession(null);
      setDisplayType("");
      return;
    }
    // Sort sessions by session_id (assumed numeric) in ascending order.
    const sortedSessions = sessions.slice().sort((a, b) => a.session_id - b.session_id);

    // Find the active session (if any)
    const activeSession = sortedSessions.find(s => s.session_status === "active");
    let nextInactive;
    if (activeSession) {
      // Find the inactive session with a session_id greater than the active session.
      nextInactive = sortedSessions.find(s => s.session_status === "inactive" && s.session_id > activeSession.session_id);
    } else {
      // If no active session exists, simply pick the first inactive session.
      nextInactive = sortedSessions.find(s => s.session_status === "inactive");
    }

    // If there is an active session and its race mode is "danger",
    // then display that session with paddock instructions.
    if (activeSession && activeSession.race_mode === "danger") {
      setDisplaySession(activeSession);
      setDisplayType("activeDanger");
    } else if (nextInactive) {
      // Otherwise, display the next inactive session.
      setDisplaySession(nextInactive);
      setDisplayType("nextInactive");
    } else {
      setDisplaySession(null);
      setDisplayType("");
    }
  }, [sessions]);

  // Full screen button functionality.
  const goFullScreen = () => {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  };

  // If no session is determined, show a placeholder.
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
      {displayType === "activeDanger" ? (
        <>
          <h1 className={styles.nrTitle}>Active Race Session</h1>
          <div className={styles.nrEndedBanner}>
            <h2>The Next Race is Ready</h2>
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
