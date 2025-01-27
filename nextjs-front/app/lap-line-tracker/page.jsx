'use client';

import { useEffect } from 'react';
import socket from '../lib/socket';

export default function LapLineTracker() {
    const handleLap = (carNumber) => {
        socket.emit('recordLap', { carNumber });
    };

    return (
        <div>
            <h1>Lap Line Tracker</h1>
            <button onClick={() => handleLap(1)}>Car 1 Lap</button>
            {/* Add buttons for other cars */}
        </div>
    );
}
