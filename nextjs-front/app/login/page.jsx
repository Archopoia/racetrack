'use client';

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import styles from "./Login.module.css";

/**
 * Login Page
 *
 * This page handles user login for different roles (receptionist, security, tracker).
 * It uses the unified login endpoint to authenticate the user.
 * Upon a successful login, it stores the JWT in a cookie and localStorage,
 * and then establishes a Socket.IO connection using that token.
 * Finally, it redirects the user to the appropriate page based on their role.
 *
 * If an incorrect access key is entered, the key input is cleared and an error message
 * "Invalid access key" is displayed.
 */
export default function Login() {
  const [role, setRole] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [socket, setSocket] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const router = useRouter();

  // Clear any existing authentication tokens on load so that the user is always prompted to log in.
  useEffect(() => {
    localStorage.removeItem("token");
    document.cookie = "token=; path=/; max-age=0";
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    // Ensure a role is selected.
    if (!role) {
      setError("Please select a role.");
      return;
    }

    // Define the login endpoint.
    const endpoint = `${process.env.NEXT_PUBLIC_API_URL}/auth/login`;
    const bodyPayload = { role, key };

    try {
      // Send login request.
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
        credentials: "include",
      });

      if (!res.ok) {
        // If login fails, clear the key input and show the error message.
        const data = await res.json();
        setError(data.message || "Invalid access key");
        setKey(""); // Clear incorrect key
        return;
      }

      // On success, get the token.
      const data = await res.json();
      // Store token in cookie and localStorage.
      document.cookie = `token=${data.token}; path=/; Secure; SameSite=Strict`;
      localStorage.setItem("token", data.token);

      // Establish a Socket.IO connection using the token.
      const socketConnection = io(process.env.NEXT_PUBLIC_API_URL, {
        auth: { token: data.token },
      });
      setSocket(socketConnection);

      // Define redirection paths based on role.
      const redirects = {
        receptionist: "/front-desk",
        security: "/race-control",
        tracker: "/lap-line-tracker",
      };

      // Redirect to the appropriate page.
      if (data.success) {
        setUserRole(data.role);
        window.location.href = redirects[data.role];
      } else {
        router.push(redirects[role]);
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("An error occurred. Please try again.");
    }
  };

  useEffect(() => {
    document.title = "Login"; // Set the page title dynamically
  }, []);
  
  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h2 className={styles.title}>Login</h2>
        {error && <p className={styles.error}>{error}</p>}
        <form onSubmit={handleLogin} className={styles.form}>
          {/* Role Selection */}
          <div className={styles.formGroup}>
            <p className={styles.label}>Select Your Role:</p>
            <label className={styles.roleOption}>
              <input
                type="radio"
                name="role"
                value="receptionist"
                onChange={() => setRole("receptionist")}
              />
              Receptionist
            </label>
            <label className={styles.roleOption}>
              <input
                type="radio"
                name="role"
                value="security"
                onChange={() => setRole("security")}
              />
              Security Official
            </label>
            <label className={styles.roleOption}>
              <input
                type="radio"
                name="role"
                value="tracker"
                onChange={() => setRole("tracker")}
              />
              Lap Line Tracker
            </label>
          </div>

          {/* Access Key Input */}
          <div className={styles.formGroup}>
            <label htmlFor="accessKey" className={styles.label}>
              Access Key:
            </label>
            <input
              type="password"
              id="accessKey"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              required
              placeholder="Enter your access key"
              className={styles.input}
            />
          </div>

          <button type="submit" className={styles.button}>
            Login
          </button>
        </form>
      </div>
    </div>
  );
}
