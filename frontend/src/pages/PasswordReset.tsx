import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import logoUrl from "../../assets/logo.png";

export default function PasswordReset() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Email address is required.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/password-reset/", { email: trimmedEmail });
      setMessage(res.data.detail || "If an account exists for that email, password reset instructions will be sent.");
    } catch (e: any) {
      setError(e?.response?.data?.email?.[0] || e?.response?.data?.detail || "Could not process that request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell page-fade">
      <div className="card auth-card">
        <div className="auth-brand">
          <img className="auth-logo" src={logoUrl} alt="" />
          <div>
            <h2 style={{ margin: 0 }}>Reset password</h2>
            <div className="muted">Enter your email to start a password reset</div>
          </div>
        </div>

        <form onSubmit={submit} className="list">
          <div>
            <div className="muted">Email address</div>
            <input
              type="email"
              value={email}
              autoComplete="email"
              placeholder="Enter your registered email"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {error && <div className="pill" style={{ borderColor: "#ff5471" }}>{error}</div>}
          {message && <div className="pill" style={{ borderColor: "#46d68c" }}>{message}</div>}

          <button className="btn auth-submit" type="submit" disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </button>

          <div className="auth-link-row auth-link-row-bordered">
            <Link to="/login">Back to login</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
