import React, { useEffect, useState } from "react";
import { api, getToken } from "../lib/api";
import type { Profile } from "../lib/types";
import { Link } from "react-router-dom";

export default function Home() {
  const [me, setMe] = useState<Profile | null>(null);

  useEffect(() => {
    if (!getToken()) return;
    api.get("/auth/me/").then(r => setMe(r.data)).catch(() => setMe(null));
  }, []);

  return (
    <div className="grid2">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>What is this?</h2>
        <p className="muted">
          Community Share is a prototype where people in the same general area can share skills,
          post updates, and message each other.
        </p>
        <div className="row">
          <Link className="btn" to="/profiles">Browse Profiles</Link>
          <Link className="btn secondary" to="/communities">Browse Communities</Link>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Your status</h2>
        {me ? (
          <>
            <div className="row">
              <div>
                <div style={{ fontWeight: 700 }}>{me.display_name}</div>
                <div className="muted">@{me.user.username}</div>
              </div>
              <div style={{ flex: 1 }} />
              {me.community && (
                <span className="pill">
                  {me.community.city}, {me.community.state}
                </span>
              )}
            </div>
            <hr />
            <div className="muted">Skill</div>
            <div>{me.skill_description || <span className="muted">No skill set yet</span>}</div>
          </>
        ) : (
          <>
            <p className="muted">Not logged in.</p>
            <div className="row">
              <Link className="btn" to="/login">Log in</Link>
              <Link className="btn secondary" to="/register">Create account</Link>
            </div>
            {/*
            <p className="muted" style={{ marginTop: 12 }}>
              Tip: run <code>python manage.py seed</code> to get demo users (alex/maya/sam).
            </p>
            */}
          </>
        )}
      </div>
    </div>
  );
}
