'use client';

import { useEffect, useState } from 'react';
import socket from '../lib/socket';

export default function LeaderBoard() {
    const [lapTimes, setLapTimes] = useState([]);

    useEffect(() => {
        socket.on('lapTimeUpdated', (data) => {
            setLapTimes((prev) => [...prev, data]);
        });

        return () => {
            socket.off('lapTimeUpdated');
        };
    }, []);

    return (
        <div>
            <h1>Leader Board</h1>
            {/* Render lap times */}
            <ul>
                {lapTimes.map((lap, index) => (
                    <li key={index}>{lap.driver_id}: {lap.lap_time}</li>
                ))}
            </ul>
        </div>
    );
}
