'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import AddRaceSession from '../../components/race-management/AddRaceSession';
import RacesList from '../../components/race-management/RacesList';

const socket = io('http://localhost:3002'); // Adjust the URL as needed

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

    // Just listening for an event, if needed
    socket.on('raceSessionUpdated', (data) => {
      console.log('raceSessionUpdated event received:', data);
      // Could do something here, or rely on RacesList to refetch
    });

    return () => {
      socket.off('raceSessionUpdated');
    };
  }, [router]);

  // IMPORTANT: Must return some JSX so the page isn't blank
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Race Management</h1>
      <div className="space-y-8">
        <AddRaceSession />
        <RacesList />
      </div>
    </div>
  );
}
