import React, { useState } from "react";
import { api } from "../lib/api";
import { useNavigate, Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

export default function Register() {
  const nav = useNavigate();
  const [form, setForm] = useState({
    username: "",
    password: "",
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
    mutationFn: (data: typeof form) => api.post("/auth/register/", data),
    onMutate: () => {
      setErr(null);
      setOk(null);
    },
    onSuccess: () => {
      setOk("Registered! Now log in.");
      setTimeout(() => nav("/login"), 600);
    },
    onError: (e: any) => {
      setErr(e?.response?.data?.detail || "Registration failed.");
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate(form);
  }

  return (
    <div className="form-shell page-fade">
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Create account</h2>
      <form onSubmit={submit} className="list">
        <div className="grid2">
          <div>
            <div className="muted">Username</div>
            <input value={form.username} onChange={(e) => set("username", e.target.value)} />
          </div>
          <div>
            <div className="muted">Password</div>
            <input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} />
          </div>
        </div>

        <div>
          <div className="muted">Display name</div>
          <input value={form.display_name} onChange={(e) => set("display_name", e.target.value)} />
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

        <button className="btn" type="submit">Register</button>
        <div className="muted">
          Already have an account? <Link to="/login" style={{ textDecoration: "underline" }}>Log in</Link>
        </div>
      </form>
    </div>
    </div>
  );
}
