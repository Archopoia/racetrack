"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AddRaceSession from "../components/race-management/AddRaceSession";
import RacesList from "../components/race-management/RacesList";
import socket from "../lib/socket";
import styles from "./FrontDesk.module.css";

/**
 * FrontDesk Page
 *
 * This page is the main interface for race session management.
 * It displays two main components:
 * - AddRaceSession: for creating new race sessions.
 * - RacesList: for viewing, editing, and deleting existing sessions.
 *
 * It also checks authentication and listens for updates to race sessions.
 */
export default function FrontDesk() {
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

    if (payload.role !== "receptionist") {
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
    // Listen for race session updates from the server.
    socket.on("raceSessionUpdated", (data) => {
      console.log("raceSessionUpdated event received:", data);
    });

    // Cleanup listener on unmount.
    return () => {
      socket.off("raceSessionUpdated");
    };
  }, [router]);

  // Logout function clears authentication tokens and disconnects the socket.
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    socket.disconnect();
    router.push("/login");
  };

  useEffect(() => {
    document.title = "Front Desk";
  }, []);

  if (isLoading) {
    return <div className={styles.loading}>Checking authentication...</div>;
  }

  if (!isAuthenticated) {
    return null; // Prevents flash of UI before redirect
  }

  return (
    <div className={styles.fdContainer}>
      <div className={styles.header}>
        <h1 className={styles.fdTitle}>Race Management</h1>
        <button className={styles.logout} onClick={handleLogout}>
          LOG OUT
        </button>
      </div>
      <div className={styles.fdGrid}>
        <div className={styles.fdCard}>
          <AddRaceSession />
        </div>
        <div className={styles.fdCard}>
          <RacesList />
        </div>
      </div>
    </div>
  );
}
