"use client";

import { useEffect, useState } from "react";
import { socket } from "../../socket";
import styles from "./race-control.module.css";

export default function Home() {
  const [isConnected, setIsConnected] = useState(false);
  const [transport, setTransport] = useState("N/A");
  const [sessionStatus, setSessionStatus] = useState("loading...");
  const [raceStatus, setRaceStatus] = useState("loading...");
  const [raceMode, setRaceMode] = useState("loading...");
  const [sessionStartTime, setSessionStartTime] = useState("loading...");
  const [sessionEndTime, setSessionEndTime] = useState("loading...");
  const [raceStartTime, setRaceStartTime] = useState("loading...");
  const [raceEndTime, setRaceEndTime] = useState("loading...");
  const [raceDuration, setRaceDuration] = useState("loading...");
  const [remainingTime, setRemainingTime] = useState("loading...");
  const [winnerDriverId, setWinnerDriverId] = useState("loading...");
  const [sessionData, setSessionData] = useState({});
  const [driversData, setDriversData] = useState([]);
  const [lapsData, setLapsData] = useState([]);
  let capitalRaceMode = "";
  let drivers = driversData.map((names) => names);

  // Convert raceMode to capital letter for status section
  if (raceMode) {
    capitalRaceMode = raceMode.charAt(0).toUpperCase() + raceMode.slice(1);
  }

  // Socket connection
  useEffect(() => {
    if (socket.connected) {
      onConnect();
    }

    function onConnect() {
      setIsConnected(true);
      setTransport(socket.io.engine.transport.name);

      socket.io.engine.on("upgrade", (transport) => {
        setTransport(transport.name);
      });
    }

    function onDisconnect() {
      setIsConnected(false);
      setTransport("N/A");
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  // Start and end race
  const handleRaceToggle = () => {
    if (raceStatus === "active") {
      console.log("Ending race NOW");
      socket.emit("endRace", { sessionId: 1 });
    } else {
      socket.emit("startRace", { sessionId: 1 });
    }
  };

  // End session
  const handleEndSession = () => {
    if (sessionStatus === "active") {
      socket.emit("endSession", { sessionId: 1 });
      setSessionStatus("inactive");
    }
  };

  // Change race mode
  const handleChangeRaceMode = (raceMode) => {
    socket.emit("changeRaceMode", { sessionId: 1, raceMode });
  };

  // Get drivers data
  useEffect(() => {
    socket.emit("getDriversData", { sessionId: 1 });

    socket.on("driversData", (data) => {
      if (data.error) {
        console.error("Error fetching data:", data.error);
      } else {
        setDriversData(data.drivers);
      }
    });

    return () => {
      socket.off("driversData");
    };
  }, []);

  // Get all session data
  useEffect(() => {
    socket.emit("getSessionData", { sessionId: 1 });

    socket.on("sessionData", (data) => {
      if (data) {
        setSessionStatus(data.sessionStatus);
        setRaceStatus(data.raceStatus);
        setRaceMode(data.raceMode);
        setSessionStartTime(data.sessionStartTime);
        setSessionEndTime(data.sessionEndTime);
        setRaceStartTime(data.raceStartTime);
        setRaceEndTime(data.raceEndTime);
        setRaceDuration(data.raceDuration);
        setRemainingTime(data.remainingTime);
        setWinnerDriverId(data.winnerDriverId);
      } else {
        console.error("No session data found");
      }
    });

    return () => {
      socket.off("sessionData");
    };
  }, []);

  // Listen for session data updates
  useEffect(() => {
    socket.on("sessionDataUpdate", (updates) => {
      if (updates.sessionStatus !== undefined)
        setSessionStatus(updates.sessionStatus);
      if (updates.raceStatus !== undefined) setRaceStatus(updates.raceStatus);
      if (updates.raceMode !== undefined) setRaceMode(updates.raceMode);
      if (updates.sessionStartTime !== undefined)
        setSessionStartTime(updates.sessionStartTime);
      if (updates.sessionEndTime !== undefined)
        setSessionEndTime(updates.sessionEndTime);
      if (updates.raceStartTime !== undefined)
        setRaceStartTime(updates.raceStartTime);
      if (updates.raceEndTime !== undefined)
        setRaceEndTime(updates.raceEndTime);
      if (updates.raceDuration !== undefined)
        setRaceDuration(updates.raceDuration);
      if (updates.remainingTime !== undefined)
        setRemainingTime(updates.remainingTime);
      if (updates.raceEndTime !== undefined)
        setWinnerDriverId(updates.winnerDriverId);
    });

    return () => {
      socket.off("sessionDataUpdate");
    };
  }, []);

  // console.log("-----------------------------------------------------");
  // console.log("1. sessionStatus: " + sessionStatus);
  // console.log("2. raceStatus: " + raceStatus);
  // console.log("3. raceMode: " + raceMode);
  // console.log("4. sessionStartTime: " + sessionStartTime);
  // console.log("5. sessionEndTime: " + sessionEndTime);
  // console.log("6. raceStartTime: " + raceStartTime);
  // console.log("7. raceEndTime: " + raceEndTime);
  // console.log("8. raceDuration: " + raceDuration);
  // console.log("9. remainingTime: " + remainingTime);
  // console.log("10. winnerDriverId: " + winnerDriverId);

  // driversData.forEach((driver) => {
  //   console.log(driver.driver_last_name);
  // });

  return (
    <div className={styles.bodyWrapper}>
      <h1 className={styles.h1}>race-control</h1>
      <div className={styles.sessionStatus}>
        <p className={styles.h2}>SESSION STATUS</p>
        <div className={styles.statusList}>
          <p className={styles.p}>
            Session:{" "}
            {sessionEndTime !== null
              ? "Ended"
              : sessionStatus === "active"
              ? "Ready"
              : "Not Ready"}
          </p>
          <p className={styles.p}>
            Race:{" "}
            {raceEndTime !== null
              ? "Ended"
              : raceStatus === null
              ? "Not Started"
              : "Started"}
          </p>
          <p className={styles.p}>
            Mode: {raceMode === null ? "Safe" : capitalRaceMode}
          </p>
        </div>
      </div>
      <div className={styles.timeRemaining}>
        <p className={styles.h2}>TIME REMAINING</p>
        <p id={styles.timer} className={styles.p}>
          {raceStartTime === null
            ? 0
            : raceEndTime === null
            ? remainingTime
            : 0}
        </p>
        <div className={styles.timerBtnContainer}>
          <button
            onClick={handleRaceToggle}
            className={`${styles.timerBtn} ${
              sessionStatus === null || raceEndTime !== null
                ? styles.disabledBtn
                : raceStatus === "active"
                ? styles.timerBtnA
                : styles.timerBtnI
            }`}
          >
            {raceStatus === "active"
              ? "End Race"
              : raceEndTime !== null
              ? "Race Ended"
              : "Start Race"}
          </button>
          <button
            onClick={handleEndSession}
            className={`${styles.timerBtn} ${
              raceEndTime === null || sessionStatus === "inactive"
                ? styles.disabledBtn
                : styles.timerBtnA
            }`}
          >
            {sessionStatus === "inactive" ? "Session Ended" : "End Session"}
          </button>
        </div>
      </div>
      <div className={styles.raceModes}>
        <p className={styles.h2}>RACE MODES</p>
        <div className={styles.modeBtnContainer}>
          <button
            onClick={() => handleChangeRaceMode("safe")}
            className={`${styles.modeBtn} ${
              raceStatus === null || raceStatus === "inactive"
                ? styles.disabledBtn
                : raceMode === "safe"
                ? styles.safe
                : ""
            }`}
          >
            Safe
          </button>
          <button
            onClick={() => handleChangeRaceMode("finish")}
            className={`${styles.modeBtn} ${
              raceStatus === null || raceStatus === "inactive"
                ? styles.disabledBtn
                : raceMode === "finish"
                ? styles.finish
                : ""
            }`}
          >
            Finish
          </button>
        </div>
        <div className={styles.modeBtnContainer}>
          <button
            onClick={() => handleChangeRaceMode("hazard")}
            className={`${styles.modeBtn} ${
              raceStatus === null || raceStatus === "inactive"
                ? styles.disabledBtn
                : raceMode === "hazard"
                ? styles.hazard
                : ""
            }`}
          >
            Hazard
          </button>
          <button
            onClick={() => handleChangeRaceMode("danger")}
            className={`${styles.modeBtn} ${
              raceStatus === null || raceStatus === "inactive"
                ? styles.disabledBtn
                : raceMode === "danger"
                ? styles.danger
                : ""
            }`}
          >
            Danger
          </button>
        </div>
      </div>
      <div className={styles.currentRace}>
        <p className={styles.h2}>CURRENT RACE</p>
        <div className={styles.raceData}>
          <table className={styles.raceTable}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Car</th>
                <th>Pit</th>
                <th>Laps</th>
                <th>Fastest</th>
              </tr>
            </thead>
            {drivers.map((driver, index) => (
              <tbody key={index}>
                <tr>
                  <td>{driver.driver_name}</td>
                  <td>{driver.driver_car}</td>
                  <td>{driver.in_pit === 1 ? "Yes" : "No"}</td>
                  <td>{driver.total_laps}</td>
                  <td>{driver.fastest_lap_id}</td>
                </tr>
              </tbody>
            ))}
          </table>
        </div>
      </div>
    </div>
  );
}
