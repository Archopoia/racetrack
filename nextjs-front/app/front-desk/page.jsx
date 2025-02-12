'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AddRaceSession from '../components/race-management/AddRaceSession';
import RacesList from '../components/race-management/RacesList';
import socket from '../lib/socket';
import styles from './FrontDesk.module.css';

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

  useEffect(() => {
    // Check if the user is authenticated.
    const checkAuth = async () => {
      try {
        console.log('Checking auth at:', `${process.env.NEXT_PUBLIC_API_URL}/auth/check`);
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/check`, {
          credentials: 'include'
        });
        if (!res.ok) {
          // If not authenticated, redirect to login.
          router.push('/login');
        }
      } catch (err) {
        console.error('Auth check failed:', err);
        router.push('/login');
      }
    };

    checkAuth();

    // Listen for race session updates from the server.
    socket.on('raceSessionUpdated', (data) => {
      console.log('raceSessionUpdated event received:', data);
    });

    // Cleanup listener on unmount.
    return () => {
      socket.off('raceSessionUpdated');
    };
  }, [router]);

  // Logout function clears authentication tokens and disconnects the socket.
  const handleLogout = () => {
    document.cookie = "token=; path=/; max-age=0;";
    localStorage.removeItem("token");
    socket.disconnect();
    router.push("/login");
  };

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
