"use client";

import { useState, useEffect } from "react";
import { io } from 'socket.io-client';
import styles from '../lap-line-tracker/LapLineTracker.module.css';

let socket = io('http://localhost:3001')


export default function LapLineTracker(){

  // Get authentication token from cookies
  const getToken = () => {
    const localToken = localStorage.getItem("token");
    if (localToken) return localToken;

    const cookieToken = document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1];

    return cookieToken || null;
  };

  // Ensure auth before connecting to the socket
  useEffect(() => {
    const token = getToken();
    console.log("Retrieved token:", token);

    if (!token) {
      console.warn("No token found, redirecting to login.");
      router.push("/login");
      return;
    }

    let payload;
    try {
      payload = JSON.parse(atob(token.split(".")[1])); // Decode JWT payload
      if (!payload) throw new Error("Invalid token structure");
    } catch (err) {
      console.warn("Invalid token, redirecting to login.");
      router.push("/login");
      return;
    }
    console.log("User authenticated:", payload.role);

    if (payload.exp * 1000 < Date.now()) {
      console.warn("Token expired, redirecting to login.");
      router.push("/login");
      return;
    }

    socket.auth = { token };
    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.disconnect();
    };
  }, []);

  const [cars, setCars] = useState([]);
  const [raceMode, setRaceMode] = useState('Waiting for a race.');
  const [sessionId, setSessionId] = useState(0);
 
  useEffect(() => {

    //TEST
    socket.emit('startRace', {sessionId: 1});

    socket.on('raceUpdate', (data) => {
      setCars(data.cars);
      setSessionId(data.sessionId)
      console.log("Session status received:", data); 
    });

    socket.on('sessionDataUpdate', (data) => {
      setRaceMode(data.raceMode)
      console.log("Session status received:", data); 
    });
    

    return () => {
      socket.off("sessionDataUpdate");
      socket.off("raceUpdate");
      socket.disconnect(); 
    };
  }, []); 

    const logLap = (carNumber) => {
    const timestamp = Date.now()
    console.log(`Emitting log-lap event: { sessionId: ${sessionId}, carNumber: ${carNumber}, timestamp: ${timestamp} }`);
    socket.emit('logLap', {sessionId, carNumber, timestamp});
    console.log(`Lap recorded for car ${carNumber}`);
    };
  
  return (

    <div className={styles.bodyWrapper}>
      <h1>Lap Line Tracker </h1>
      <h2>Race mode: {raceMode}</h2>
      <div className={styles.carButtonsContainer}>
        {cars.map((car) => (
          <button 
            key={car}
            onClick={()  => { console.log(`Button for car ${car} clicked`); logLap(car); }}
            className={`${styles.carButton} ${raceMode === 'finished' ? styles.disabled : ''}`} 
            disabled={raceMode === 'finished'} // Disable button functionality when raceMode is 'finished'
            >
            {car}
            </button>
        ))}
      </div>
      {raceMode === 'finish' && <h3>Race has ended. Waiting for the next session</h3>}
    </div>
  );
};











