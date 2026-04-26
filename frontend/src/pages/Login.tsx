import React, { useEffect, useRef, useState } from "react";
import { api, setToken } from "../lib/api";
import { useNavigate, Link } from "react-router-dom";

type LoginErrors = {
  username?: string;
  password?: string;
};

type GoogleCredentialResponse = {
  credential?: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

export default function Login() {
  const nav = useNavigate();
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
  const [username, setUsername] = useState("alex");
  const [password, setPassword] = useState("password123");
  const [err, setErr] = useState<string | null>(null);
  const [googleErr, setGoogleErr] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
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

  useEffect(() => {
    if (!googleClientId || !googleButtonRef.current) return;

    let cancelled = false;
    let pollId: number | null = null;

    const renderGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleButtonRef.current) return;

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response.credential) {
            setGoogleErr("Google sign-in did not return a credential.");
            return;
          }

          setGoogleLoading(true);
          setGoogleErr(null);
          setErr(null);
          try {
            const res = await api.post("/auth/google/", { credential: response.credential });
            setToken(res.data.access);
            nav("/");
          } catch (e: any) {
            setGoogleErr(e?.response?.data?.detail || "Google sign-in failed.");
          } finally {
            setGoogleLoading(false);
          }
        },
      });

      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: 320,
      });
    };

    const waitForGoogle = () => {
      if (cancelled) return;
      if (window.google?.accounts?.id) {
        renderGoogleButton();
        return;
      }

      pollId = window.setTimeout(waitForGoogle, 100);
    };

    const handleScriptReady = () => {
      if (cancelled) return;
      waitForGoogle();
    };

    const handleScriptError = () => {
      if (!cancelled) setGoogleErr("Could not load Google sign-in right now.");
    };

    const existingScript = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      if (window.google?.accounts?.id) {
        renderGoogleButton();
      } else {
        existingScript.addEventListener("load", handleScriptReady);
        existingScript.addEventListener("error", handleScriptError);
        waitForGoogle();
      }
      return () => {
        cancelled = true;
        existingScript.removeEventListener("load", handleScriptReady);
        existingScript.removeEventListener("error", handleScriptError);
        if (pollId !== null) window.clearTimeout(pollId);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", handleScriptReady);
    script.addEventListener("error", handleScriptError);
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script.removeEventListener("load", handleScriptReady);
      script.removeEventListener("error", handleScriptError);
      if (pollId !== null) window.clearTimeout(pollId);
    };
  }, [googleClientId, nav]);

  return (
    <div className="form-shell page-fade">
    <div className="card">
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

        <div className="auth-divider" aria-hidden="true">
          <span>or</span>
        </div>

        {googleClientId ? (
          <div className="list" style={{ alignItems: "center" }}>
            <div ref={googleButtonRef} className="google-signin-slot" />
            {googleLoading && <div className="muted">Signing you in with Google...</div>}
            {googleErr && <div className="pill" style={{ borderColor: "#ff5471" }}>{googleErr}</div>}
          </div>
        ) : (
          <div className="muted">
            Google sign-in is available after setting <code>VITE_GOOGLE_CLIENT_ID</code> in the frontend env.
          </div>
        )}

        <div className="muted">
          No account? <Link to="/register" style={{ textDecoration: "underline" }}>Register</Link>
        </div>
      </form>
    </div>
    </div>
  );
}
