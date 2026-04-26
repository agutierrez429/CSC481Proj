import React, { useState } from "react";
import { api } from "../lib/api";
import { useNavigate, Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import logoUrl from "../../assets/logo.png";

export default function Register() {
  const nav = useNavigate();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
    display_name: "",
    skill_description: "",
    city: "",
    state: "",
  });
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const mutation = useMutation({
    mutationFn: (data: typeof form) => {
      const { confirm_password, ...payload } = data;
      return api.post("/auth/register/", payload);
    },
    onMutate: () => {
      setErr(null);
      setOk(null);
    },
    onSuccess: () => {
      setOk("Registered! Now log in.");
      setTimeout(() => nav("/login"), 600);
    },
    onError: (e: any) => {
      const data = e?.response?.data;
      setErr(data?.detail || data?.email?.[0] || data?.username?.[0] || "Registration failed.");
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setErr("Passwords do not match.");
      setOk(null);
      return;
    }
    mutation.mutate(form);
  }

  return (
    <div className="auth-shell auth-shell-wide page-fade">
    <div className="card auth-card auth-card-wide">
      <div className="auth-brand">
        <img className="auth-logo" src={logoUrl} alt="" />
        <div>
          <h2 style={{ margin: 0 }}>Create account</h2>
          <div className="muted">Join Community Share today</div>
        </div>
      </div>
      <form onSubmit={submit} className="list">
        <div className="grid2">
          <div>
            <div className="muted">Username</div>
            <input
              value={form.username}
              autoComplete="username"
              placeholder="Choose a username"
              required
              onChange={(e) => set("username", e.target.value)}
            />
          </div>
          <div>
            <div className="muted">Email address</div>
            <input
              type="email"
              value={form.email}
              autoComplete="email"
              placeholder="name@example.com"
              required
              onChange={(e) => set("email", e.target.value)}
            />
          </div>
        </div>

        <div>
          <div className="muted">Display name</div>
          <input
            value={form.display_name}
            autoComplete="name"
            placeholder="Your full name"
            required
            onChange={(e) => set("display_name", e.target.value)}
          />
        </div>

        <div className="grid2">
          <div>
            <div className="muted">Password</div>
            <input
              type="password"
              value={form.password}
              autoComplete="new-password"
              placeholder="Create a password"
              required
              onChange={(e) => set("password", e.target.value)}
            />
          </div>
          <div>
            <div className="muted">Confirm password</div>
            <input
              type="password"
              value={form.confirm_password}
              autoComplete="new-password"
              placeholder="Confirm your password"
              required
              onChange={(e) => set("confirm_password", e.target.value)}
            />
          </div>
        </div>

        <div>
          <div className="muted">Skill description</div>
          <textarea value={form.skill_description} onChange={(e) => set("skill_description", e.target.value)} />
        </div>

        <div className="grid2">
          <div>
            <div className="muted">City</div>
            <input value={form.city} onChange={(e) => set("city", e.target.value)} />
          </div>
          <div>
            <div className="muted">State</div>
            <input value={form.state} onChange={(e) => set("state", e.target.value)} />
          </div>
        </div>

        {err && <div className="pill" style={{ borderColor: "#ff5471" }}>{err}</div>}
        {ok && <div className="pill" style={{ borderColor: "#46d68c" }}>{ok}</div>}

        <button className="btn auth-submit" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Creating account..." : "Create account"}
        </button>
        <div className="auth-link-row auth-link-row-bordered">
          <span className="muted">Already have an account?</span>
          <Link to="/login">Back to login</Link>
        </div>
      </form>
    </div>
    </div>
  );
}
