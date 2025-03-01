"use client";

import { useEffect, useState } from "react";
import socket from "../lib/socket";
import { useRouter } from "next/navigation";
import styles from "./race-control.module.css";

export default function Home() {
  const [isConnected, setIsConnected] = useState(false);
  const [transport, setTransport] = useState("N/A");
  const [sessionStatus, setSessionStatus] = useState();
  const [raceStatus, setRaceStatus] = useState();
  const [raceMode, setRaceMode] = useState();
  const [sessionStartTime, setSessionStartTime] = useState();
  const [sessionEndTime, setSessionEndTime] = useState();
  const [raceStartTime, setRaceStartTime] = useState();
  const [raceEndTime, setRaceEndTime] = useState();
  const [raceDuration, setRaceDuration] = useState();
  const [remainingTime, setRemainingTime] = useState();
  const [winnerDriverId, setWinnerDriverId] = useState();
  const [sessionData, setSessionData] = useState({});
  const [driversData, setDriversData] = useState([]);
  const [allSessionIds, setAllSessionIds] = useState([]);
  const [sessionId, setSessionId] = useState();
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  let capitalRaceMode = "";
  let drivers = driversData.map((names) => names);

  // Get authentication token from cookies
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

    if (payload.role !== "security") {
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

  // Convert raceMode to capital letter for status section
  if (raceMode) {
    capitalRaceMode = raceMode.charAt(0).toUpperCase() + raceMode.slice(1);
  }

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
      console.log("Received updateSessionIds:", data);

      // Ensure allSessionIds is defined; if empty, set to an empty array
      const sessionIds = Array.isArray(data.allSessionIds)
        ? data.allSessionIds
        : [];

      setAllSessionIds(sessionIds);

      if (sessionIds.length === 0) {
        // If no sessions exist, set all values to empty
        setSessionId("");
        setSessionStatus("");
        setRaceStatus("");
        setRaceMode("");
        setSessionStartTime("");
        setSessionEndTime("");
        setRaceStartTime("");
        setRaceEndTime("");
        setRaceDuration("");
        setRemainingTime("");
        setWinnerDriverId("");
      } else {
        // Find the smallest sessionId from the incoming data
        const smallestSessionId = Math.min(
          ...sessionIds.map((session) => session.session_id)
        );

        // Check if the current global sessionId exists and is greater than the smallest sessionId
        if (sessionId === undefined) {
          console.log(`✅ Keeping current sessionId: ${sessionId}`);
          return; // Do not update sessionId
        }

        // Otherwise, update sessionId to the smallest available one
        setSessionId(smallestSessionId);
        console.log(
          `🔄 Updated sessionId from old: ${sessionId} to: ${smallestSessionId}`
        );
      }

      console.log(
        "First ID (new state):",
        sessionIds.length > 0 ? sessionIds[0] : "No sessions available"
      );
    };

    socket.on("updateSessionIds", update);

    return () => {
      socket.off("updateSessionIds", update);
    };
  }, []);

  // Listen for session data updates
  useEffect(() => {
    socket.on("sessionDataUpdate", (updates) => {
      console.log("-------------- Received sessionDataUpdate:", updates);
      console.log("-------------- updates.sessionId:", updates.sessionId);
      console.log(
        "-------------- updates.sessionStatus:",
        updates.sessionStatus
      );
      console.log("-------------- sessionId:", sessionId);

      // Apply updates only to the correct sessionId
      if (sessionId !== undefined && updates.sessionId !== sessionId) {
        console.warn(
          `Ignoring update for sessionId ${updates.sessionId}, currently viewing ${sessionId}`
        );
        return;
      }

      console.log("Updating sessionStatus for sessionId:", sessionId);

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
      if (updates.winnerDriverId !== undefined)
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
  // useEffect(() => {
  //   if (allSessionIds.length > 0) {
  //     setSessionId(
  //       Math.min(...allSessionIds.map((session) => session.session_id))
  //     );
  //   }
  // }, [allSessionIds]);
  useEffect(() => {
    if (allSessionIds.length > 0 && !sessionId) {
      const smallestSessionId = Math.min(
        ...allSessionIds.map((session) => session.session_id)
      );
      console.log(`🔄 Setting initial sessionId: ${smallestSessionId}`);
      setSessionId(smallestSessionId);
    }
  }, [allSessionIds]); // Keep dependency array as is

  // TEST
  useEffect(() => {
    console.log("Smallest sessionId: " + sessionId);
    console.log("allSessionIds.length: " + allSessionIds.length);
  }, [sessionId]);

  console.log("-----------------------------------------------------");
  console.log("0. sessionId: " + sessionId);
  console.log("1. sessionStatus: " + sessionStatus);
  console.log("2. raceStatus: " + raceStatus);
  console.log("3. raceMode: " + raceMode);
  console.log("4. sessionStartTime: " + sessionStartTime);
  console.log("5. sessionEndTime: " + sessionEndTime);
  console.log("6. raceStartTime: " + raceStartTime);
  console.log("7. raceEndTime: " + raceEndTime);
  console.log("8. raceDuration: " + raceDuration);
  console.log("9. remainingTime: " + remainingTime);
  console.log("10. winnerDriverId: " + winnerDriverId);

  driversData.forEach((driver) => {
    console.log(driver.driver_last_name);
  });

  useEffect(() => {
    document.title = "Race Control";
  }, []);

  if (isLoading) {
    return <div className={styles.loading}>Checking authentication...</div>;
  }

  if (!isAuthenticated) {
    return null; // Prevents flash of UI before redirect
  }

  return (
    <div className={styles.bodyWrapper}>
      <div className={styles.head}>
        <h1 className={styles.h1}>race-control</h1>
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
      </div>
      <div className={styles.sessionStatus}>
        <div className={styles.sessionButtons}>
          <p className={styles.h2}>SESSION STATUS</p>
          <div>
            <button
              onClick={() => setSessionId(sessionId - 1)}
              className={`${styles.sessionBtn} ${
                sessionId === "" || sessionId === allSessionIds[0]?.session_id
                  ? styles.disabledBtn
                  : ""
              }`}
            >
              PREV SESSION
            </button>
            <button
              onClick={() => setSessionId(sessionId + 1)}
              className={`${styles.sessionBtn} ${
                sessionId === "" ||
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
          <p className={styles.p}>
            {allSessionIds.length > 0 &&
            sessionId === Math.max(...allSessionIds.map((s) => s.session_id)) &&
            sessionEndTime !== null
              ? "❌ No upcoming races ❌"
              : ""}
          </p>
          <p className={styles.p}>
            Session id: {sessionId === "" ? "No upcoming races" : sessionId}
          </p>
          <p className={styles.p}>
            Session status:{" "}
            {sessionEndTime === ""
              ? "" // No sessions available
              : sessionEndTime !== null
              ? "Ended"
              : sessionStatus === "active"
              ? "Ready"
              : sessionStatus === "inactive"
              ? "Not ready"
              : ""}
          </p>
          <p className={styles.p}>
            Race status:{" "}
            {raceStatus === ""
              ? "" // No sessions available
              : raceEndTime !== null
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
            ? "00:00"
            : raceEndTime === null
            ? `${Math.floor(remainingTime / 60)
                .toString()
                .padStart(2, "0")}:${(remainingTime % 60)
                .toString()
                .padStart(2, "0")}`
            : "00:00"}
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
              raceEndTime === null ||
              sessionEndTime !== null ||
              sessionStatus === "" ||
              sessionStatus === "inactive"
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
              raceStatus === "" ||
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
              raceStatus === null ||
              raceStatus === "" ||
              raceStatus === "inactive"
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
              raceStatus === "" ||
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
              raceStatus === "" ||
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
              </tr>
            </thead>
            <tbody>
              {sessionId === "" ? (
                <tr>
                  <td colSpan="3" style={{ textAlign: "center" }}>
                    No upcoming races
                  </td>
                </tr>
              ) : (
                drivers.map((driver, index) => (
                  <tr key={index}>
                    <td>{driver.driver_name}</td>
                    <td>{driver.driver_car}</td>
                    <td>{driver.in_pit === 1 ? "Yes" : "No"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
