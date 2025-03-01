"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import styles from "../lap-line-tracker/LapLineTracker.module.css";
import socket from "../lib/socket";

export default function LapLineTracker() {
  const [cars, setCars] = useState([]);
  const [raceMode, setRaceMode] = useState("Waiting for a race.");
  const [sessionId, setSessionId] = useState(0);
  const [raceStatus, setRaceStatus] = useState("Waiting");
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Get authentication token from session storage
  const getToken = () => {
    return sessionStorage.getItem("token");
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

    if (payload.role !== "tracker") {
      console.warn("Unauthorized role, redirecting to login.");
      router.push("/login");
      return;
    }

    if (payload.exp * 1000 < Date.now()) {
      console.warn("Token expired, redirecting to login.");
      router.push("/login");
      return;
    }

    setIsAuthenticated(true);
    setIsLoading(false); //  Hide loading once authenticated

    socket.auth = { token };
    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      socket.on("raceSessionUpdated", (data) => {
        console.log("raceSessionUpdated event received:", data);
      });

      return () => {
        socket.off("raceSessionUpdated");
      };
    }
  }, [isAuthenticated]);

  useEffect(() => {
    socket.emit("getRaceUpdate");

    socket.on("raceUpdate", (data) => {
      setCars(data.cars);
      if (data.raceMode !== undefined) setRaceMode(data.raceMode);
      if (data.raceStatus !== undefined) setRaceStatus(data.raceStatus);
      setSessionId(data.sessionId);
      console.log("Race update received:", data);
    });

    socket.on("sessionDataUpdate", (data) => {
      if (data.raceMode !== undefined) setRaceMode(data.raceMode);
      if (data.raceStatus !== undefined) setRaceStatus(data.raceStatus);
      console.log("Session status received:", data);
    });

    return () => {
      socket.off("sessionDataUpdate");
      socket.off("raceUpdate");
      socket.disconnect();
    };
  }, []);

  const logLap = (carNumber) => {
    const timestamp = Date.now();
    console.log(
      `Emitting log-lap event: { sessionId: ${sessionId}, carNumber: ${carNumber}, timestamp: ${timestamp} }`
    );
    socket.emit("logLap", { sessionId, carNumber, timestamp });
    console.log(`Lap recorded for car ${carNumber}`);
  };

  useEffect(() => {
    document.title = "Lap-Line Observer"; 
  }, []);

  if (isLoading) {
    return <div className={styles.loading}>Checking authentication...</div>;
  }

  if (!isAuthenticated) {
    return null; // Prevents flash of UI before redirect
  }

  return (
    <div className={styles.bodyWrapper}>
      <button
        className={styles.logout}
        onClick={() => {
          sessionStorage.removeItem("token");
          socket.disconnect();
          router.push("/login");
        }}
      >
        LOG OUT
      </button>
      <h1 className={styles.h1}>Lap Line Tracker </h1>
      <h2 className={styles.h2}>Race mode: {raceMode}</h2>
      <h2 className={styles.h3}>Race status: {raceStatus}</h2>
      <div
        className={`${styles.carButtonsContainer} ${
          raceStatus !== "active" ? styles.disabledContainer : ""
        }`}
      >
        {cars.map((car) => (
          <button
            key={car}
            onClick={() => {
              console.log(`Button for car ${car} clicked`);
              logLap(car);
            }}
            className={`${styles.carButton} ${
              raceMode === "finish" ? styles.disabled : ""
            }`}
            disabled={raceMode === "finish"} // Disable button functionality when raceMode is 'finish'
          >
            {car}
          </button>
        ))}
      </div>
      {raceMode === "finish" && (
        <h3 className={styles.sessionEndedMessage}>
          Race has ended. Waiting for the next session.
        </h3>
      )}
    </div>
  );
}
