import React, { useState } from "react";
import { api, setToken } from "../lib/api";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
  const nav = useNavigate();
  const [username, setUsername] = useState("alex");
  const [password, setPassword] = useState("password123");
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const res = await api.post("/auth/token/", { username, password });
      setToken(res.data.access);
      nav("/");
    } catch (e: any) {
      setErr("Login failed. Check username/password.");
    }
  }

  return (
    <div className="card" style={{ maxWidth: 520, margin: "0 auto" }}>
      <h2 style={{ marginTop: 0 }}>Log in</h2>
      <form onSubmit={submit} className="list">
        <div>
          <div className="muted">Username</div>
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <div className="muted">Password</div>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {err && <div className="pill" style={{ borderColor: "#ff5471" }}>{err}</div>}
        <button className="btn" type="submit">Log in</button>
        <div className="muted">
          No account? <Link to="/register" style={{ textDecoration: "underline" }}>Register</Link>
        </div>
      </form>
    </div>
  );
}
