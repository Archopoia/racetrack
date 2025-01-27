'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
    const [key, setKey] = useState('');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/receptionist`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ key }),
                credentials: 'include', // Include cookies for authentication
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.message || 'Login failed');
                return;
            }

            // Redirect to the front desk after successful login
            router.push('/admin/front-desk');
        } catch (err) {
            console.error('Login error:', err);
            setError('An error occurred. Please try again.');
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <h2 className="login-title">Login</h2>
                {error && <p className="login-error">{error}</p>}
                <form onSubmit={handleLogin} className="login-form">
                    <div className="form-group">
                        <label>Access Key</label>
                        <input
                            type="text"
                            value={key}
                            onChange={(e) => setKey(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="login-button">
                        Login
                    </button>
                </form>
            </div>


            <style jsx>{`
        .login-container {
          min-height: 100vh;
          width: 100%;
          background: linear-gradient(135deg, #f7f8fa 0%, #e8ebf0 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          color: #333;
        }

        .login-card {
          background: #fff;
          padding: 2rem;
          border-radius: 6px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          max-width: 400px;
          width: 100%;
        }

        .login-title {
          text-align: center;
          font-size: 2rem;
          margin-bottom: 1.5rem;
          color: #2b2b2b;
        }

        .login-error {
          text-align: center;
          color: #b00020;
          margin-bottom: 1rem;
          font-weight: 500;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .form-group label {
          font-size: 0.9rem;
          color: #555;
        }

        .form-group input {
          border: 1px solid #ccc;
          border-radius: 4px;
          padding: 0.75rem;
          font-size: 1rem;
          transition: border-color 0.2s;
        }

        .form-group input:focus {
          outline: none;
          border-color: #4a90e2;
        }

        .login-button {
          background-color: #4a90e2;
          color: #fff;
          border: none;
          outline: none;
          padding: 0.75rem;
          border-radius: 4px;
          font-size: 1rem;
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .login-button:hover {
          background-color: #4481c2;
        }
      `}</style>
        </div>
    );
}
