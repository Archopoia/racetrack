"use client";

import { useEffect, useState } from "react";
import socket from "../lib/socket";
import { useRouter } from "next/navigation";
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
  const [allSessionIds, setAllSessionIds] = useState([]);
  const [sessionId, setSessionId] = useState();
  const router = useRouter();
  let capitalRaceMode = "";
  let drivers = driversData.map((names) => names);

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

  // Convert raceMode to capital letter for status section
  if (raceMode) {
    capitalRaceMode = raceMode.charAt(0).toUpperCase() + raceMode.slice(1);
  }

  // Socket connection
  // useEffect(() => {
  //   if (socket.connected) {
  //     onConnect();
  //   }

  //   function onConnect() {
  //     setIsConnected(true);
  //     setTransport(socket.io.engine.transport.name);

  //     socket.io.engine.on("upgrade", (transport) => {
  //       setTransport(transport.name);
  //     });
  //   }

  //   function onDisconnect() {
  //     setIsConnected(false);
  //     setTransport("N/A");
  //   }

  //   socket.on("connect", onConnect);
  //   socket.on("disconnect", onDisconnect);

  //   return () => {
  //     socket.off("connect", onConnect);
  //     socket.off("disconnect", onDisconnect);
  //   };
  // }, []);

  // Start and end race
  const handleRaceToggle = () => {
    if (raceStatus === "active") {
      console.log("Ending race NOW for sessionId " + sessionId);
      socket.emit("endRace", { sessionId });
    } else {
      socket.emit("startRace", { sessionId });
    }
  };

  // End session
  const handleEndSession = () => {
    if (sessionStatus === "active") {
      console.log(
        "-------------------📢 Emitting endSession for sessionId:",
        sessionId
      );
      socket.emit("endSession", { sessionId });
      setSessionStatus("inactive");
    }
  };

  // Change race mode
  const handleChangeRaceMode = (raceMode) => {
    socket.emit("changeRaceMode", { sessionId, raceMode });
  };

  // Fetch inital session and drivers data on page load
  useEffect(() => {
    socket.emit("getSessionData", { sessionId });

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
        // Drivers
        setDriversData(data.drivers);
        // Session IDs
        // TODO
      } else {
        console.error("No session data found");
      }
    });

    return () => {
      socket.off("sessionData");
    };
  }, [sessionId]);

  // Get all session ids
  useEffect(() => {
    socket.emit("getAllSessionIds");

    const update = (data) => {
      if (data) {
        setAllSessionIds(data.allSessionIds);
        console.log("first ID: " + allSessionIds[0]);
      } else {
        console.error("No session ids found");
      }
    };

    socket.on("updateSessionIds", update);

    return () => {
      socket.off("updateSessionIds", update);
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

  // Listen for drivers data updates
  useEffect(() => {
    socket.on("driversDataUpdate", (updates) => {
      if (updates.driversData !== undefined)
        console.log("🔄 Updated driversData:", updates.drivers);
      setDriversData(updates.drivers);
    });

    return () => {
      socket.off("driversDataUpdate");
    };
  }, []);

  // Update active sessionId to smallest
  useEffect(() => {
    if (allSessionIds.length > 0) {
      setSessionId(
        Math.min(...allSessionIds.map((session) => session.session_id))
      );
    }
  }, [allSessionIds]);

  // TEST
  useEffect(() => {
    console.log("Smallest sessionId: " + sessionId);
    console.log("allSessionIds.length: " + allSessionIds.length);
  }, [sessionId]);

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
      <div className={styles.head}>
        <h1 className={styles.h1}>race-control</h1>
        <button
          className={styles.logout}
          onClick={() => {
            document.cookie = "token=; path=/; max-age=0;";
            localStorage.removeItem("token");
            socket.disconnect();
            router.push("/login");
          }}
        >
          LOG OUT
        </button>
      </div>
      <div className={styles.sessionStatus}>
        <div className={styles.sessionButtons}>
          <p className={styles.h2}>SESSION STATUS</p>
          <div>
            <button
              onClick={() => setSessionId(sessionId - 1)}
              className={`${styles.sessionBtn} ${
                sessionId === allSessionIds[0]?.session_id
                  ? styles.disabledBtn
                  : ""
              }`}
            >
              PREV SESSION
            </button>
            <button
              onClick={() => setSessionId(sessionId + 1)}
              className={`${styles.sessionBtn} ${
                sessionId ===
                allSessionIds[allSessionIds.length - 1]?.session_id
                  ? styles.disabledBtn
                  : ""
              }`}
            >
              NEXT SESSION
            </button>
          </div>
        </div>
        <div className={styles.statusList}>
          <p className={styles.p}>Session id: {sessionId}</p>
          <p className={styles.p}>
            Session status:{" "}
            {sessionEndTime !== null
              ? "Ended"
              : sessionStatus === "active"
              ? "Ready"
              : "Not ready"}
          </p>
          <p className={styles.p}>
            Race status:{" "}
            {raceEndTime !== null
              ? "Ended"
              : raceStatus === null
              ? "Not started"
              : "Started"}
          </p>
          <p className={styles.p}>
            Race mode: {raceMode === null ? "Safe" : capitalRaceMode}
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
              sessionStatus === null ||
              raceEndTime !== null ||
              sessionStatus === "inactive"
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
              raceStatus === null ||
              raceStatus === "inactive" ||
              raceMode === "finish"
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
              raceStatus === null ||
              raceStatus === "inactive" ||
              raceMode === "finish"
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
              raceStatus === null ||
              raceStatus === "inactive" ||
              raceMode === "finish"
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
