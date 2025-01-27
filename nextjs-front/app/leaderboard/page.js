"use client";

import { useState, useEffect } from "react";
import { io } from 'socket.io-client';
import styles from '../leaderboard/LeaderBoard.module.css';

let socket;

export default function leaderBoard(){

const [leaderboard, setLeaderboard] = useState([]);
const [raceMode, setRaceMode] = useState('Danger');
const [timer, setTimer] = useState(0);

useEffect (() => {

    socket = io('http://localhost:3001')

    socket.on('connect', () => {
        console.log('Connected to the socket server');
    });
  
    socket.on('disconnect', () => {
        console.log('Disconnected from the socket server');
    });

    socket.on('initial-leaderboard-update', (data) => {
        console.log('Initial leaderboard data recieved', data);
        setLeaderboard(data);
    });

    socket.on('leaderboard-update', (data) => {
        console.log('Leaderboard data recieved', data);
        setLeaderboard(data);
    });

    socket.on('race-mode-and-timer-update', (data) => {
        console.log('Race mode and timer data received', data);
        if (data && typeof data.timer === 'number' ) {
            setRaceMode(data.raceMode);
            setTimer(data.timer);
        } else {
            console.error('Invalid data received:', data);
        }
    });

    return () => {
        socket.off('leaderboard-update');
        socket.off('race-mode-and-timer-update')
        socket.off('connect');
        socket.off('disconnect');
    };
}, []);

function formatLapTime(lapTime){
    if (lapTime === null || lapTime === undefined) return null;

    const date = new Date(lapTime);
    const minutes = date.getMinutes(); // Get the minutes part of the time
    const seconds = date.getSeconds(); // Get the seconds part of the time
    const milliseconds = date.getMilliseconds(); // Get the milliseconds part of the time

  // Format as mm:ss.sss
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(milliseconds).padStart(3, "0")}`;
}
function formatTimer(timer){
    if (timer === null || timer === undefined) return null;
    const minutes = Math.floor(timer / 60);
    const seconds = timer % 60;
    return `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`

}

return (
    <div>
        <h1>Leaderboard</h1>
        <h2>Time remaining: {formatTimer(timer)}</h2>
        <h3>Race mode: {raceMode}</h3>
        <table>
            <thead>
                <tr>
                    <th>Number</th>
                    <th>Driver</th>
                    <th>Laps Completed</th>
                    <th>Fastest Lap</th>
                </tr>
            </thead>
            <tbody>
                {leaderboard.map((driver) => (
                    <tr key= {driver.carNumber}>
                        <td>{driver.carNumber}</td>
                        <td>{driver.driverName}</td>
                        <td>{driver.lapsCompleted}</td>
                        <td>{formatLapTime(driver.fastestLap)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>


)
}
