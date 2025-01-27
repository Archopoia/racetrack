"use client";

import { useState, useEffect } from "react";
import { io } from 'socket.io-client';
import styles from '../lap-line-tracker/LapLineTracker.module.css';

let socket;


export default function LapLineTracker(){

  const [cars, setCars] = useState([]);
  const [raceStatus, setRaceStatus] = useState('Waiting for a race.')
  
 
  useEffect(() => {

    socket = io('http://localhost:3001')
    
    socket.on('session-status-update', (data) => {
      setRaceStatus(data.status);
      setCars(data.cars);
      console.log("Session status received:", data); 
    });

    return () => {
      socket.off("session-status-update");
      socket.disconnect(); 
    };
  }, []); 

    const logLap = (carNumber) => {
    const timestamp = Date.now()
    console.log(`Emitting log-lap event: { carNumber: ${carNumber}, timestamp: ${timestamp} }`);
    socket.emit('log-lap', {carNumber, timestamp});
    console.log(`Lap recorded for car ${carNumber}`);
    };
  
  return (

    <div>
      <h1>Lap Line Tracker </h1>
      <h2>Race Status: {raceStatus}</h2>
      <div className={styles.buttons}>
        {cars.map((car) => (
          <button 
            key={car}
            onClick={()  => { console.log(`Button for car ${car} clicked`); logLap(car); }}
            className={styles.carButton}
            >
            {car}
            </button>
        ))}
      </div>
      {raceStatus === 'Finished' && <h3>Race has ended. Waiting for the next session</h3>}
    </div>
  );
};











