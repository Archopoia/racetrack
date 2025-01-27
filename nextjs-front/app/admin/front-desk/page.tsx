'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import AddRaceSession from '../../components/race-management/AddRaceSession';
import RacesList from '../../components/race-management/RacesList';

const socket = io('http://localhost:3002'); // Adjust as needed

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
      // Optionally handle or rely on RacesList to re-fetch
    });

    return () => {
      socket.off('raceSessionUpdated');
    };
  }, [router]);

  return (
    <div className="fd-container">
      <h1 className="fd-title">Race Management</h1>

      {/*
        We place your two main components in a grid container
        so they appear side-by-side on wide screens but stack on small ones.
      */}
      <div className="fd-grid">
        <div className="fd-card">
          <AddRaceSession />
        </div>

        <div className="fd-card">
          <RacesList />
        </div>
      </div>

      <style jsx>{pageStyles}</style>
    </div>
  );
}


const pageStyles = `
.fd-container {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(to bottom right, #fdfdfd 20%, #f5f5e8 80%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3rem 1rem;
  box-sizing: border-box;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  color: #333;
}

/* Title at the top */
.fd-title {
  margin-bottom: 2.5rem;
  font-size: 2.5rem;
  color: #2b2b2b;
  letter-spacing: 0.5px;
  text-align: center;
  font-weight: 600;
}


.fd-grid {
  display: grid;
  grid-gap: 2rem;
  width: 100%;
  max-width: 1100px;


  grid-template-columns: 1fr;
}

@media (min-width: 900px) {
  .fd-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.fd-card {
  background: #fff;
  border-radius: 8px;
  padding: 1.5rem 2rem;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  transition: box-shadow 0.2s, transform 0.2s;
}

/* Hover effect to give a sense of interactivity */
.fd-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 14px rgba(0,0,0,0.15);
}

.fd-card button {
  background-color: #4a90e2;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 0.6rem 1rem;
  font-size: 0.95rem;
  cursor: pointer;
  transition: background-color 0.2s;
  margin: 0.2rem 0;
}

.fd-card button:hover {
  background-color: #3a73b5;
}



`;
