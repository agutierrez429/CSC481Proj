import React, { useEffect, useRef, useState } from "react";
import { api, setToken } from "../lib/api";
import { useNavigate, Link } from "react-router-dom";
import logoUrl from "../../assets/logo.png";

type LoginErrors = {
  identifier?: string;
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
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [googleErr, setGoogleErr] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [fieldErrs, setFieldErrs] = useState<LoginErrors>({});

  function validate(u: string, p: string): LoginErrors {
    const next: LoginErrors = {};
    const trimmedIdentifier = u.trim();

    if (!trimmedIdentifier) next.identifier = "Username or email is required.";
    else if (trimmedIdentifier.length < 3) next.identifier = "Enter at least 3 characters.";

    if (!p) next.password = "Password is required.";
    else if (p.length < 6) next.password = "Password must be at least 6 characters.";

    return next;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const trimmedIdentifier = identifier.trim();
    const nextFieldErrs = validate(trimmedIdentifier, password);
    setFieldErrs(nextFieldErrs);
    if (Object.keys(nextFieldErrs).length) return;

    try {
      const res = await api.post("/auth/token/", { username: trimmedIdentifier, password });
      setToken(res.data.access);
      nav("/");
    } catch (e: any) {
      setErr(e?.response?.data?.detail || "Login failed. Check username/email and password.");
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
    <div className="auth-shell page-fade">
    <div className="card auth-card">
      <div className="auth-brand auth-brand-centered">
        <img className="auth-logo" src={logoUrl} alt="" />
        <div>
          <h2 style={{ margin: 0 }}>Community Share</h2>
          <div className="muted">Login to your account</div>
        </div>
      </div>
      <form onSubmit={submit} className="list">
        <div>
          <label className="muted" htmlFor="login-identifier">Username or email</label>
          <input
            id="login-identifier"
            value={identifier}
            autoComplete="username"
            placeholder="alex or alex@example.com"
            required
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (fieldErrs.identifier) {
                setFieldErrs((prev) => ({ ...prev, identifier: undefined }));
              }
            }}
          />
          {fieldErrs.identifier && (
            <div className="muted" style={{ color: "#ff8fa3", marginTop: 6 }}>{fieldErrs.identifier}</div>
          )}
        </div>
        <div>
          <label className="muted" htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            value={password}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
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
        <button className="btn auth-submit" type="submit">Log in</button>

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

        <div className="auth-link-row">
          <Link to="/password-reset">Forgot password?</Link>
        </div>


        

        <div className="auth-link-row auth-link-row-bordered">
          <span className="muted">No account?</span>
          <Link to="/register">Create new account</Link>
        </div>
      </form>
    </div>
    </div>
  );
}
