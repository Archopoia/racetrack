'use client';

import { useEffect, useState } from 'react';
import socket from '../lib/socket';

export default function NextRacePage() {
    // Store the "announced race" in local state
    const [nextRace, setNextRace] = useState<any>(null);

    useEffect(() => {
        // Listen for the server's broadcast
        socket.on('announceNextRace', (raceData) => {
            console.log('announceNextRace event received:', raceData);
            setNextRace(raceData);
        });

        return () => {
            socket.off('announceNextRace');
        };
    }, []);

    // Optional: method to enter full-screen mode (require user gesture)
    const goFullScreen = () => {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        }
    };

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

    return (
        <div className="p-6">
            <button
                onClick={goFullScreen}
                className="float-right bg-gray-200 px-3 py-1 rounded"
            >
                Full Screen
            </button>
            <h1 className="text-2xl font-bold mb-4">Next Race Session</h1>
            <p className="mb-2">Session ID: {nextRace.session_id}</p>
            <p className="mb-2">Status: {nextRace.session_status}</p>
            <p className="mb-2">Mode: {nextRace.race_mode}</p>
            <p className="mb-4">
                Date: {new Date(nextRace.date).toLocaleString('en-US')}
            </p>

            <h2 className="text-xl font-semibold mb-2">Drivers:</h2>
            <ul className="list-disc ml-6">
                {nextRace.drivers?.map((d: any) => (
                    <li key={d.id}>
                        Car #{d.carNumber}: {d.name}
                    </li>
                ))}
            </ul>
        </div>
    );
}
