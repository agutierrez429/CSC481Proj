import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, getToken } from "../lib/api";
import type { Profile } from "../lib/types";

function shortSkill(text: string) {
  const t = (text || "").trim();
  if (!t) return "No skill description yet.";
  return t.length > 140 ? `${t.slice(0, 140)}...` : t;
}

export default function Home() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [meId, setMeId] = useState<number | null>(null);

  const authed = !!getToken();

  async function loadProfiles() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/profiles/");
      setProfiles(res.data);
    } catch {
      setError("Could not load skill profiles right now.");
    } finally {
      setLoading(false);
    }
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

  async function searchProfiles(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (!query) {
      await loadProfiles();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/search/", { params: { q: query } });
      setProfiles(res.data.profiles || []);
    } catch {
      setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfiles();
    loadMe();
  }, []);

  const featured = useMemo(() => {
    return [...profiles]
      .sort((a, b) => Number(Boolean(b.skill_description?.trim())) - Number(Boolean(a.skill_description?.trim())))
      .slice(0, 12);
  }, [profiles]);

  return (
    <div className="list">
      <section className="landing-header">
        <div>
          <h1 style={{ margin: 0 }}>Find Skill Sharers Near You</h1>
          <p className="muted" style={{ margin: "4px 0 0 0" }}>
            Browse local people sharing practical skills.
          </p>
        </div>

        <form className="landing-search" onSubmit={searchProfiles}>
          <div className="landing-search-field">
            <label>What skill</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Python tutoring, guitar, resume review..."
            />
          </div>
        </form>
      </section>

      <section className="list">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>
            {q.trim() ? `Results for "${q.trim()}"` : "Popular Skill Sharers"}
          </h2>
          {!loading && <span className="pill">{featured.length} shown</span>}
        </div>

        {error && <div className="card">{error}</div>}
        {loading && <div className="card muted">Loading profiles...</div>}

        {!loading && !error && featured.length === 0 && (
          <div className="card muted">No profiles found yet.</div>
        )}

        <div className="discover-grid">
          {featured.map((p) => (
            <article key={p.id} className="discover-card">
              <div className="discover-avatar" aria-hidden>
                {p.display_name.slice(0, 1).toUpperCase()}
              </div>
              <div className="discover-body">
                <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h3 style={{ margin: 0 }}>{p.display_name}</h3>
                    <div className="muted">@{p.user.username}</div>
                  </div>
                  <span className="pill">{p.city || "?"}, {p.state || "?"}</span>
                </div>

                <p className="discover-skill">{shortSkill(p.skill_description)}</p>

                <div className="row" style={{ justifyContent: "space-between" }}>
                  {p.community ? (
                    <Link className="pill" to={`/communities/${p.community.id}`}>
                      {p.community.city}, {p.community.state}
                    </Link>
                  ) : (
                    <span className="pill muted">No community</span>
                  )}

                  {authed && meId !== p.id ? (
                    <button
                      className="btn secondary"
                      onClick={async () => {
                        const t = await api.post("/threads/with_user/", { profile_id: p.id });
                        window.location.href = `/messages?thread=${t.data.id}`;
                      }}
                    >
                      Message
                    </button>
                  ) : (
                    <Link className="btn secondary" to={authed ? "/profiles" : "/login"}>
                      {authed ? "View profile" : "Log in to message"}
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
