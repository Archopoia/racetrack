'use client';

import { useEffect, useState } from 'react';
import socket from '../lib/socket';

/**
 * The NextRacePage displays the “next race” details for race drivers.
 * It listens to Socket.IO events:
 *  - 'announceNextRace' => sets the newly announced race session
 *  - 'raceSessionUpdated' => updates if there's a change in the session
 *  - 'nextRaceChange' => automatically switches to the subsequent race if the current race is started
 */

export default function NextRacePage() {
    const [nextRace, setNextRace] = useState<any>(null);

    useEffect(() => {
        // Listen for an announced race
        socket.on('announceNextRace', (raceData) => {
            console.log('[NextRace] Announce Next Race received:', raceData);
            setNextRace(raceData);
        });

        // If the race is updated in real time (e.g., changed status, new driver, etc.)
        socket.on('raceSessionUpdated', (updatedSession) => {
            // If the updated session is the one we're displaying, update it
            if (nextRace && updatedSession.id === nextRace.id) {
                console.log('[NextRace] Race Session Updated:', updatedSession);
                setNextRace(updatedSession);
            }
        });

        // If the current race starts, the server might emit 'nextRaceChange' with the subsequent session
        socket.on('nextRaceChange', (subsequentSession) => {
            console.log('[NextRace] Next Race Change received:', subsequentSession);
            setNextRace(subsequentSession);
        });

        return () => {
            // Clean up socket listeners on unmount
            socket.off('announceNextRace');
            socket.off('raceSessionUpdated');
            socket.off('nextRaceChange');
        };
    }, [nextRace]);

    // Full-screen handler for kiosk displays
    const goFullScreen = () => {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        }
    };

    // If no race has been announced or selected yet
    if (!nextRace) {
        return (
            <div className="p-6 text-center">
                <h1 className="text-2xl font-bold mb-4">Next Race</h1>
                <p>No race has been announced yet.</p>
                <button
                    onClick={goFullScreen}
                    className="mt-4 bg-gray-200 px-3 py-1 rounded"
                >
                    Enter Full Screen
                </button>
            </div>
        );
    }

    // Race ended if session_status is "finished", "ended", or any other convention you choose
    const raceEnded =
        nextRace.session_status === 'finished' ||
        nextRace.session_status === 'ended' ||
        nextRace.session_status === 'danger'; // e.g. after finishing, you set race mode to Danger

    return (
        <div className="p-6">
            <button
                onClick={goFullScreen}
                className="float-right bg-gray-200 px-3 py-1 rounded"
            >
                Full Screen
            </button>

            <h1 className="text-2xl font-bold mb-6">Next Race Session</h1>

            {raceEnded && (
                <div className="p-3 mb-4 bg-yellow-100 border border-yellow-300 rounded-md">
                    <h2 className="text-xl font-semibold mb-2">Race Ended</h2>
                    <p className="mb-0">Please proceed to the paddock!</p>
                </div>
            )}

            <p className="mb-2">
                <strong>Session ID:</strong> {nextRace.session_id}
            </p>
            <p className="mb-2">
                <strong>Status:</strong> {nextRace.session_status}
            </p>
            <p className="mb-2">
                <strong>Mode:</strong> {nextRace.race_mode}
            </p>
            <p className="mb-4">
                <strong>Date:</strong>{' '}
                {new Date(nextRace.date).toLocaleString('en-US', {
                    dateStyle: 'short',
                    timeStyle: 'short'
                })}
            </p>

            <h2 className="text-xl font-semibold mb-2">Drivers:</h2>
            <ul className="list-disc ml-6">
                {nextRace.drivers?.length > 0 ? (
                    nextRace.drivers.map((driver: any) => (
                        <li key={driver.id} className="mb-1">
                            Car #{driver.carNumber}: {driver.name}
                        </li>
                    ))
                ) : (
                    <li>No drivers in this session</li>
                )}
            </ul>
        </div>
    );
}
