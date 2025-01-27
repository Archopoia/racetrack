'use client';

import { useEffect, useState } from 'react';
import socket from '../lib/socket';

/**
 * A pretty "Next Race" screen in pure CSS (no Tailwind, no modules).
 * It displays the announced race, updates in real-time, and has a
 * "Proceed to paddock" banner if the race ends.
 * It also has a "Full Screen" button for large displays.
 */
export default function NextRacePage() {
    const [nextRace, setNextRace] = useState<any>(null);

    useEffect(() => {
        socket.on('announceNextRace', (raceData) => {
            console.log('[NextRace] Announce Next Race:', raceData);
            setNextRace(raceData);
        });

        socket.on('raceSessionUpdated', (updatedSession) => {
            if (nextRace && updatedSession.id === nextRace.id) {
                console.log('[NextRace] Race Session Updated:', updatedSession);
                setNextRace(updatedSession);
            }
        });

        socket.on('nextRaceChange', (subsequentSession) => {
            console.log('[NextRace] Next Race Change:', subsequentSession);
            setNextRace(subsequentSession);
        });

        return () => {
            socket.off('announceNextRace');
            socket.off('raceSessionUpdated');
            socket.off('nextRaceChange');
        };
    }, [nextRace]);

    const goFullScreen = () => {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        }
    };

    if (!nextRace) {
        return (
            <div className="nr-container">
                <h1 className="nr-title">Next Race</h1>
                <p className="nr-message">No race has been announced yet.</p>
                <button className="nr-fullscreen-btn" onClick={goFullScreen}>
                    Enter Full Screen
                </button>

                <style jsx>{styles}</style>
            </div>
        );
    }

    // Consider the race ended if status is "finished", "ended", "danger", etc.
    const raceEnded =
        nextRace.session_status === 'finished' ||
        nextRace.session_status === 'ended' ||
        nextRace.session_status === 'danger';

    return (
        <div className="nr-container">
            <button className="nr-fullscreen-btn top-right" onClick={goFullScreen}>
                Full Screen
            </button>

            <h1 className="nr-title">Next Race Session</h1>

            {raceEnded && (
                <div className="nr-ended-banner">
                    <h2>Race Ended</h2>
                    <p>Please proceed to the paddock!</p>
                </div>
            )}

            <div className="nr-details">
                <p>
                    <strong>Session ID:</strong> {nextRace.session_id}
                </p>
                <p>
                    <strong>Status:</strong> {nextRace.session_status}
                </p>
                <p>
                    <strong>Mode:</strong> {nextRace.race_mode}
                </p>
                <p>
                    <strong>Date:</strong>{' '}
                    {new Date(nextRace.date).toLocaleString('en-US', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                    })}
                </p>
            </div>

            <div className="nr-drivers">
                <h2>Drivers</h2>
                {nextRace.drivers && nextRace.drivers.length > 0 ? (
                    <ul>
                        {nextRace.drivers.map((driver: any) => (
                            <li key={driver.driver_id}>
                                <span className="driver_car">Car #{driver.driver_car}</span>
                                <span className="driver_name">{driver.driver_name}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p>No drivers in this session</p>
                )}
            </div>

            <style jsx>{styles}</style>
        </div>
    );
}


const styles = `
.nr-container {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(to bottom right, #e9f2f9, #fdfdfd);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  box-sizing: border-box;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  color: #333;
}

.nr-title {
  margin-bottom: 1.5rem;
  font-size: 2.5rem;
  letter-spacing: 0.5px;
  text-align: center;
  color: #264653;
}

.nr-message {
  margin-bottom: 2rem;
  font-size: 1.2rem;
}

.nr-fullscreen-btn {
  background-color: #2a9d8f;
  color: #fff;
  border: none;
  outline: none;
  padding: 0.75rem 1.25rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  margin-top: 1rem;
  transition: background-color 0.2s;
}

.nr-fullscreen-btn:hover {
  background-color: #27867c;
}

.top-right {
  position: absolute;
  top: 1rem;
  right: 1rem;
}

/* Race ended banner */
.nr-ended-banner {
  background: #ffe5b5;
  border: 1px solid #ffc658;
  padding: 1rem 1.5rem;
  border-radius: 6px;
  margin-bottom: 1.5rem;
  text-align: center;
}

.nr-ended-banner h2 {
  margin: 0 0 0.5rem;
  color: #b35b18;
}

.nr-ended-banner p {
  margin: 0;
  color: #833c0c;
}

/* Session details box */
.nr-details {
  background: #ffffffee;
  backdrop-filter: blur(3px);
  box-shadow: 0 2px 6px rgba(0,0,0,0.15);
  border-radius: 6px;
  padding: 1rem 1.5rem;
  max-width: 500px;
  margin-bottom: 1.5rem;
  text-align: left;
}

.nr-details p {
  margin: 0.5rem 0;
  line-height: 1.3;
}

/* Drivers list */
.nr-drivers {
  background: #fafafa;
  border: 1px solid #ddd;
  padding: 1rem;
  border-radius: 6px;
  max-width: 500px;
  width: 100%;
  margin-bottom: 2rem;
}

.nr-drivers h2 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.5rem;
  color: #262f38;
}

.nr-drivers ul {
  list-style-type: none;
  margin: 0;
  padding: 0;
}

.nr-drivers li {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid #e3e3e3;
}

.nr-drivers li:last-child {
  border-bottom: none;
}

.driver_car {
  display: inline-block;
  font-weight: 600;
  color: #e76f51;
}

.driver_name {
  display: inline-block;
  font-weight: 500;
  color: #333;
}
`;

