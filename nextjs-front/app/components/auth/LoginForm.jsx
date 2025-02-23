'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './LoginForm.module.css';

/**
 * LoginForm Component
 *
 * This component provides a simple login form for the front desk.
 * It collects the access key, sends it to the server for verification,
 * and if successful, redirects the user to the front desk admin page.
 *
 * If an incorrect access key is entered, the form clears the key input
 * and displays the error message "Invalid access key".
 */
export default function LoginForm() {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Send a POST request to the login endpoint for the receptionist.
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/receptionist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
        credentials: 'include'
      });

      const data = await res.json();

      if (data.success) {
        // On success, redirect to the front desk page.
        router.push('/admin/front-desk');
      } else {
        setError("Invalid access key");
        setKey(""); // Clear the incorrect key input.
        // Brief pause for UX.
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } catch (err) {
      setError('Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.formWrapper}>
        <h2 className={styles.title}>Front Desk Login</h2>
        {error && <p className={styles.error}>{error}</p>}
        <form onSubmit={handleSubmit}>
          <input
            id="key"
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className={styles.inputField}
            placeholder="Access Key"
            required
          />
          <button type="submit" disabled={isLoading} className={styles.submitBtn}>
            {isLoading ? 'Verifying...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
