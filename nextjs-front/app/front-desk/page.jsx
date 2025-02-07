'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AddRaceSession from '../components/race-management/AddRaceSession';
import RacesList from '../components/race-management/RacesList';
import socket from '../lib/socket';
import styles from './FrontDesk.module.css';

export default function FrontDesk() {
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('Checking auth at:', `${process.env.NEXT_PUBLIC_API_URL}/auth/check`);
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/check`, {
          credentials: 'include'
        });
        if (!res.ok) {
          router.push('/login');
        }
      } catch (err) {
        console.error('Auth check failed:', err);
        router.push('/login');
      }
    };

    checkAuth();

    socket.on('raceSessionUpdated', (data) => {
      console.log('raceSessionUpdated event received:', data);
    });

    return () => {
      socket.off('raceSessionUpdated');
    };
  }, [router]);

  const handleLogout = () => {
    // Clear the authentication token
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
