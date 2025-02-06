"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";

export default function Login() {
  const [role, setRole] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [socket, setSocket] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!role) {
      setError("Please select a role.");
      return;
    }

    // Always use the unified login endpoint.
    const endpoint = `${process.env.NEXT_PUBLIC_API_URL}/auth/login`;
    const bodyPayload = { role, key };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Login failed");
        return;
      }

      const data = await res.json();
      document.cookie = `token=${data.token}; path=/; Secure; SameSite=Strict`;
      localStorage.setItem("token", data.token);

      // Establish socket connection AFTER successful login
      const socketConnection = io(process.env.NEXT_PUBLIC_API_URL, {
        auth: { token: data.token },
      });
      setSocket(socketConnection);

      const redirects = {
        receptionist: "/admin/front-desk",
        security: "/race-control",
        tracker: "/lap-line-tracker",
      };

      if (data.success) {
        setUserRole(data.role);
        window.location.href = redirects[data.role]; // Redirect to the correct page
      } else {
        router.push(redirects[role]);
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("An error occurred. Please try again.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2 className="login-title">Login</h2>
        {error && <p className="login-error">{error}</p>}
        <form onSubmit={handleLogin} className="login-form">
          {/* Role Selection */}
          <div className="role-selection">
            <p className="role-label">Select Your Role:</p>
            <label className="role-option">
              <input
                type="radio"
                name="role"
                value="receptionist"
                onChange={() => setRole("receptionist")}
              />
              Receptionist
            </label>
            <label className="role-option">
              <input
                type="radio"
                name="role"
                value="security"
                onChange={() => setRole("security")}
              />
              Security Official
            </label>
            <label className="role-option">
              <input
                type="radio"
                name="role"
                value="tracker"
                onChange={() => setRole("tracker")}
              />
              Lap Line Tracker
            </label>
          </div>

          {/* Access Key */}
          <div className="form-group">
            <label htmlFor="accessKey">Access Key:</label>
            <input
              type="password"
              id="accessKey"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              required
              placeholder="Enter your access key"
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
          font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
          color: #333;
        }

        .login-card {
          background: #fff;
          padding: 2rem;
          border-radius: 6px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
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
          font-size: 20px;
          color: #555;
          margin-top: 10px;
        }

        .form-group input {
          border: 1px solid #ccc;
          border-radius: 4px;
          padding: 0.75rem;
          font-size: 17px;
          transition: border-color 0.2s;
          margin-top: 10px;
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
          font-size: 20px;
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .login-button:hover {
          background-color: #4481c2;
        }

        .role-selection {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .role-label {
          color: #555;
          font-size: 20px;
          margin-bottom: 0.5rem;
        }

        .role-option {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 17px;
          color: #333;
        }
      `}</style>
    </div>
  );
}
