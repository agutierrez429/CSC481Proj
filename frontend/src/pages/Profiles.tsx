import React, { useEffect, useState } from "react";
import { api, getToken } from "../lib/api";
import type { Profile } from "../lib/types";
import SearchBar from "../components/SearchBar";
import { Link } from "react-router-dom";

type ProfileWithPicture = Profile & {
  profile_picture?: string | null;
  profile_picture_url?: string | null;
};

export default function Profiles() {
  const [profiles, setProfiles] = useState<ProfileWithPicture[]>([]);
  const [meId, setMeId] = useState<number | null>(null);
  const authed = !!getToken();

  async function loadAll() {
    const res = await api.get("/profiles/");
    setProfiles(res.data);
  }

  async function loadMe() {
    if (!authed) {
      setMeId(null);
      return;
    }
    try {
      const res = await api.get("/auth/me/");
      setMeId(res.data.id);
    } catch {
      setMeId(null);
    }
  }

  async function doSearch(q: string) {
    if (!q) return loadAll();
    const res = await api.get("/search/", { params: { q } });
    setProfiles(res.data.profiles);
  }

  useEffect(() => {
    loadAll();
    loadMe();
  }, []);

  const visibleProfiles = profiles.filter((p) => p.id !== meId);

  return (
    <div className="list page-fade">
      <div className="card">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ marginTop: 0 }}>Profiles</h2>
            {authed && (
              <p className="muted" style={{ marginBottom: 0 }}>
                Your own profile is available under My Profile.
              </p>
            )}
          </div>
          {authed && <Link className="pill" to="/my-profile">Go to My Profile</Link>}
        </div>
        <SearchBar onSearch={doSearch} />
        {!authed && <p className="muted">Tip: Log in to message people.</p>}
      </div>

      {visibleProfiles.map((p) => (
        <div key={p.id} className="card profile-panel">
          <div className="row" style={{ alignItems: "flex-start", gap: 16 }}>
            <div>
              {p.profile_picture_url ? (
                <img
                  className="profile-avatar-md"
                  src={p.profile_picture_url}
                  alt={`${p.display_name}'s profile`}
                  style={{
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : (
                <div className="profile-avatar-md">
                  {p.display_name?.charAt(0).toUpperCase() || "?"}
                </div>
              )}
            </div>

            <div>
              <Link to={`/profiles/${p.id}`} className="profile-link">
                {p.display_name}
              </Link>
              {p.average_rating != null && (
                <span style={{ marginLeft: 8 }}>{p.average_rating.toFixed(1)} ★</span>
              )}
              <div className="muted">@{p.user.username}</div>
            </div>

            <div style={{ flex: 1 }} />

            <span className="pill static-pill">
              {p.city || "?"}, {p.state || "?"}
            </span>

            {p.community && (
              <Link className="pill" to={`/communities/${p.community.id}`}>
                View community
              </Link>
            )}
          </div>

          <hr />

          <div className="muted">Skill</div>
          <div>{p.skill_description || <span className="muted">No description</span>}</div>
          <div className="row" style={{ marginTop: 12 }}>
            <Link className="btn secondary" to={`/profiles/${p.id}`}>View profile</Link>
            {authed && (
              <button
                className="btn"
                onClick={async () => {
                  const t = await api.post("/threads/with_user/", { profile_id: p.id });
                  window.location.href = "/messages?thread=" + t.data.id;
                }}
              >
                Message
              </button>
            )}
          </div>
        </div>
      ))}

      {!visibleProfiles.length && (
        <div className="card muted">No other profiles match your search right now.</div>
      )}
    </div>
  );
}