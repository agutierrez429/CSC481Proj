import React, { useState } from "react";
import { api, setToken } from "../lib/api";
import { useNavigate, Link } from "react-router-dom";

type LoginErrors = {
  username?: string;
  password?: string;
};

export default function Login() {
  const nav = useNavigate();
  const [username, setUsername] = useState("alex");
  const [password, setPassword] = useState("password123");
  const [err, setErr] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<LoginErrors>({});

  function validate(u: string, p: string): LoginErrors {
    const next: LoginErrors = {};
    const trimmedUsername = u.trim();

    if (!trimmedUsername) next.username = "Username is required.";
    else if (trimmedUsername.length < 3) next.username = "Username must be at least 3 characters.";

    if (!p) next.password = "Password is required.";
    else if (p.length < 6) next.password = "Password must be at least 6 characters.";

    return next;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const trimmedUsername = username.trim();
    const nextFieldErrs = validate(trimmedUsername, password);
    setFieldErrs(nextFieldErrs);
    if (Object.keys(nextFieldErrs).length) return;

    try {
      const res = await api.post("/auth/token/", { username: trimmedUsername, password });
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
          <input
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (fieldErrs.username) {
                setFieldErrs((prev) => ({ ...prev, username: undefined }));
              }
            }}
          />
          {fieldErrs.username && (
            <div className="muted" style={{ color: "#ff8fa3", marginTop: 6 }}>{fieldErrs.username}</div>
          )}
        </div>
        <div>
          <div className="muted">Password</div>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrs.password) {
                setFieldErrs((prev) => ({ ...prev, password: undefined }));
              }
            }}
          />
          {fieldErrs.password && (
            <div className="muted" style={{ color: "#ff8fa3", marginTop: 6 }}>{fieldErrs.password}</div>
          )}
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
