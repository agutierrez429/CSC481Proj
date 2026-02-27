import React, { useEffect, useState } from "react";
import { api, getToken } from "../lib/api";
import type { Profile } from "../lib/types";
import SearchBar from "../components/SearchBar";
import { Link } from "react-router-dom";

export default function Profiles() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [meId, setMeId] = useState<number | null>(null);
  const authed = !!getToken();

  async function loadAll() {
    const res = await api.get("/profiles/");
    setProfiles(res.data);
  }

  async function loadMe() {
    if (!authed) return setMeId(null);
    const res = await api.get("/auth/me/");
    setMeId(res.data.id);
  }

  async function doSearch(q: string) {
    if (!q) return loadAll();
    const res = await api.get("/search/", { params: { q } });
    setProfiles(res.data.profiles);
  }

  useEffect(() => { loadAll(); loadMe(); }, []);

  return (
    <div className="list">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Profiles</h2>
        <SearchBar onSearch={doSearch} />
        {!authed && <p className="muted">Tip: Log in to message people.</p>}
      </div>

      {profiles.map(p => (
        <div key={p.id} className="card">
          <div className="row">
            <div>
              <div style={{ fontWeight: 800 }}>{p.display_name}</div>
              <div className="muted">@{p.user.username}</div>
            </div>
            <div style={{ flex: 1 }} />
            <span className="pill">{p.city || "?"}, {p.state || "?"}</span>
            {p.community && (
              <Link className="pill" to={`/communities/${p.community.id}`}>
                Community: {p.community.city}, {p.community.state}
              </Link>
            )}
          </div>
          <hr />
          <div className="muted">Skill</div>
          <div>{p.skill_description || <span className="muted">No description</span>}</div>

          {authed && meId !== p.id && (
            <div className="row" style={{ marginTop: 12 }}>
              <button
                className="btn"
                onClick={async () => {
                  const t = await api.post("/threads/with_user/", { profile_id: p.id });
                  window.location.href = "/messages?thread=" + t.data.id;
                }}
              >
                Message
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
