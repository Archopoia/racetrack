"use client";

import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import styles from "../leader-board/LeaderBoard.module.css";
import RaceModeFlag from "../components/race-flags/RaceModeFlag.jsx";



export default function leaderBoard() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [raceMode, setRaceMode] = useState("danger");
  const [remainingTime, setRemainingTime] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_API_URL, {
      query: {
        route: "leaderboard",
      },
    });
    socket.on("leaderboardUpdate", (data) => {
      console.log("Leaderboard data recieved", data);
      setLeaderboard(data);
    });

    socket.emit("getLeaderboard");

    socket.on("lapLogged", () => {
      console.log("Lap logged in DB");
    });

    socket.on("sessionDataUpdate", (data) => {
      console.log("Session data recievied", data);
      if (data.raceMode !== undefined) setRaceMode(data.raceMode);
      setRemainingTime(data.remainingTime);
    });

    return () => {
      socket.off("leaderboardUpdate");
      socket.off("sessionDataUpdate");
      socket.off("lapLogged");
      socket.disconnect();
    };
  }, []);

  function formatLapTime(lapTime) {
    if (lapTime === null || lapTime === undefined) return null;

    const date = new Date(lapTime);
    const minutes = date.getMinutes(); // Get the minutes part of the time
    const seconds = date.getSeconds(); // Get the seconds part of the time
    const milliseconds = date.getMilliseconds(); // Get the milliseconds part of the time

    // Format as mm:ss.sss
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
      2,
      "0"
    )}.${String(milliseconds).padStart(3, "0")}`;
  }

  function formatTimer(timer) {
    if (timer === null || timer === undefined) return null;
    const minutes = Math.floor(timer / 60);
    const seconds = timer % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
      2,
      "0"
    )}`;
  }
  const leaderboardRef = useRef(null);
  const handleFullScreen = () => {
    if (!document.fullscreenElement) {
      leaderboardRef.current.requestFullscreen().catch((err) => {
        console.error("Error enabling fullscreen:", err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    document.title = "Leaderboard"; // Set the page title dynamically
  }, []);

  return (
    <div ref={leaderboardRef} className={styles.bodyWrapper}>
      {!isFullscreen && (
        <button onClick={handleFullScreen} className={styles.fullScreenButton}>
          Fullscreen
        </button>
      )}
      <h1 className={styles.h1}>Leaderboard</h1>
      <div className={styles.infoGrid}>
        <div className={styles.infoColumn}>
          <h2 className={styles.h2}>Time Remaining</h2>
          <div className={styles.infoValue}>{formatTimer(remainingTime)}</div>
        </div>
        <div className={styles.infoColumn}>
          <h2 className={styles.h2}>Race Mode</h2>
          <div className={styles.infoValue}>
            <RaceModeFlag mode={raceMode} />
          </div>
        </div>
      </div>

      <table className={styles.table}>
        <thead className={styles.th}>
          <tr>
            <th>Number</th>
            <th>Driver</th>
            <th>Laps Completed</th>
            <th>Fastest Lap</th>
          </tr>
        </thead>
        <tbody className={styles.tb}>
          {leaderboard.map((driver) => (
            <tr key={driver.carNumber}>
              <td>{driver.carNumber}</td>
              <td>{driver.driverName}</td>
              <td>{driver.lapsCompleted}</td>
              <td>{formatLapTime(driver.fastestLap)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
