"use client";

import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import styles from "./race-flags.module.css";

const socket = io(process.env.NEXT_PUBLIC_API_URL, {
  query: {
    route: "race-flags",
  },
});

export default function raceFlags() {
  const [raceMode, setRaceMode] = useState();
  const [allSessionIds, setAllSessionIds] = useState([]);
  const [sessionId, setSessionId] = useState();
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Make initial socket connection
  useEffect(() => {
    function onConnect() {
      setIsConnected(true);
    }

    function onDisconnect() {
      setIsConnected(false);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  // Get initial raceMode
  useEffect(() => {
    if (!sessionId) return;
    socket.emit("getRaceMode", { sessionId });

    socket.on("raceMode", (mode) => {
      if (mode) {
        setRaceMode(mode.raceMode);
      } else {
        console.error("No session data found");
      }
    });

    return () => {
      socket.off("raceMode");
    };
  }, [sessionId]);

  // Listen for raceMode updates
  useEffect(() => {
    socket.on("sessionDataUpdate", (update) => {
      if (update.raceMode !== undefined) setRaceMode(update.raceMode);
    });
    return () => {
      socket.off("sessionDataUpdate");
    };
  }, []);

  // Get all session ids
  useEffect(() => {
    socket.emit("getAllSessionIds");

    const update = (data) => {
      if (data) {
        setAllSessionIds(data.allSessionIds);
      } else {
        console.error("No session ids found");
      }
    };

    socket.on("updateSessionIds", update);

    return () => {
      socket.off("updateSessionIds", update);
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

  // Fullscreen button
  const raceFlagsRef = useRef(null);
  const handleFullScreen = () => {
    if (!document.fullscreenElement) {
      raceFlagsRef.current.requestFullscreen().catch((err) => {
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

  //   // TEST
  //   useEffect(() => {
  //     console.log("----------------------------------");
  //     console.log("Smallest sessionId: " + sessionId);
  //     console.log("allSessionIds.length: " + allSessionIds.length);
  //   }, [sessionId]);

  //   useEffect(() => {
  //     console.log("raceMode: " + raceMode);
  //   }, [raceMode]);

  return (
    <div
      ref={raceFlagsRef}
      className={raceMode === null ? styles.danger : styles[raceMode]}
    >
      {!isFullscreen && (
        <button onClick={handleFullScreen} className={styles.fullScreenButton}>
          Fullscreen
        </button>
      )}
    </div>
  );
}
