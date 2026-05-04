import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getReviewHighlights, getToken } from "../lib/api";
import type { Profile, ReviewHighlight } from "../lib/types";

const skillCategories = [
  "Resume",
  "Coding",
  "Guitar",
  "Home repair",
  "Automotive",
  "Cook",
  "Tutor",
  "Super Smash",
];

function shortSkill(text: string) {
  const trimmed = (text || "").trim();
  if (!trimmed) return "No skill description yet.";
  return trimmed.length > 140 ? `${trimmed.slice(0, 140)}...` : trimmed;
}

function shortReview(text: string) {
  const trimmed = (text || "").trim();
  if (!trimmed) return "No comment provided.";
  return trimmed.length > 150 ? `${trimmed.slice(0, 150)}...` : trimmed;
}

function ratingValue(profile: Profile) {
  return profile.average_rating ?? -1;
}

function reviewCount(profile: Profile) {
  return profile.review_count ?? 0;
}

export default function Home() {
  const nav = useNavigate();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [reviewHighlights, setReviewHighlights] = useState<ReviewHighlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [meId, setMeId] = useState<number | null>(null);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [alertSaving, setAlertSaving] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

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

  async function loadReviewHighlights() {
    try {
      const data = await getReviewHighlights();
      setReviewHighlights(data);
    } catch {
      setReviewHighlights([]);
    }
  }

  async function searchProfiles(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (!query) {
      setSearchedQuery("");
      setAlertMessage(null);
      await loadProfiles();
      return;
    }

    setLoading(true);
    setError(null);
    setAlertMessage(null);
    setSearchedQuery(query);
    try {
      const res = await api.get("/search/", { params: { q: query } });
      setProfiles(res.data.profiles || []);
    } catch {
      setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function searchByCategory(category: string) {
    setQ(category);
    setLoading(true);
    setError(null);
    setAlertMessage(null);
    setSearchedQuery(category);
    try {
      const res = await api.get("/search/", { params: { q: category } });
      setProfiles(res.data.profiles || []);
    } catch {
      setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function createAlert() {
    const query = searchedQuery.trim();
    if (!query || !authed) return;

    setAlertSaving(true);
    setAlertMessage(null);
    try {
      await api.post("/skill-alerts/", { query });
      setAlertMessage(`Alert saved for "${query}". We'll keep it on your account for when that skill shows up.`);
    } catch {
      setAlertMessage("Could not save your alert right now.");
    } finally {
      setAlertSaving(false);
    }
  }

  useEffect(() => {
    loadProfiles();
    loadMe();
    loadReviewHighlights();
  }, []);

  const featured = useMemo(() => {
    return [...profiles]
      .filter((profile) => profile.id !== meId)
      .sort((a, b) => {
        const ratingDifference = ratingValue(b) - ratingValue(a);
        if (ratingDifference !== 0) return ratingDifference;

        const reviewDifference = reviewCount(b) - reviewCount(a);
        if (reviewDifference !== 0) return reviewDifference;

        const skillDifference =
          Number(Boolean(b.skill_description?.trim())) -
          Number(Boolean(a.skill_description?.trim()));
        if (skillDifference !== 0) return skillDifference;

        return a.display_name.localeCompare(b.display_name);
      })
      .slice(0, 3);
  }, [meId, profiles]);

  const newestProfiles = useMemo(() => {
    return [...profiles]
      .filter(
        (profile) =>
          profile.id !== meId &&
          Boolean(profile.skill_description?.trim()) &&
          profile.average_rating != null
      )
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .slice(0, 4);
  }, [meId, profiles]);

  const homeReviewHighlights = reviewHighlights.slice(0, 3);

  return (
    <div className="list page-fade">
      <section className="landing-header">
        <div>
          <h1 style={{ margin: 0 }}>Find Skill Sharers Near You</h1>
          <p className="muted" style={{ margin: "6px 0 0 0" }}>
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
        <div className="row section-title">
          <h2 style={{ margin: 0 }}>Skill Categories</h2>
        </div>
        <div className="skill-category-grid">
          {skillCategories.map((category) => (
            <button
              key={category}
              className="skill-category-button"
              onClick={() => searchByCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <section className="list">
        <div className="row section-title">
          <h2 style={{ margin: 0 }}>
            {q.trim() ? `Results for "${q.trim()}"` : "Popular Skill Sharers"}
          </h2>
          {!loading && <span className="pill">{featured.length} shown</span>}
        </div>

        {error && <div className="card">{error}</div>}
        {loading && <div className="card muted">Loading profiles...</div>}

        {!loading && !error && featured.length === 0 && (
          <div className="card">
            <h3 style={{ marginTop: 0 }}>
              {searchedQuery ? `No matches for "${searchedQuery}"` : "No profiles found yet."}
            </h3>
            {searchedQuery ? (
              <div className="list">
                <div className="muted">Want an alert for this skill when someone adds it?</div>
                {authed ? (
                  <div className="row">
                    <button className="btn" onClick={createAlert} disabled={alertSaving}>
                      {alertSaving ? "Saving alert..." : "Set up alert"}
                    </button>
                  </div>
                ) : (
                  <div className="muted">
                    <Link to="/login" style={{ textDecoration: "underline" }}>
                      Log in
                    </Link>{" "}
                    to save a skill alert.
                  </div>
                )}
                {alertMessage && (
                  <div
                    className="pill"
                    style={{
                      borderColor: alertMessage.startsWith("Alert saved") ? "#46d68c" : "#ff5471",
                    }}
                  >
                    {alertMessage}
                  </div>
                )}
              </div>
            ) : (
              <div className="muted">Try a different search to find skill sharers near you.</div>
            )}
          </div>
        )}

        <div className="discover-grid">
          {featured.map((profile) => (
            <article
              key={profile.id}
              className="discover-card"
              style={{ color: "inherit", cursor: "pointer" }}
              onClick={() => nav(`/profiles/${profile.id}`)}
            >
              <div className="discover-avatar" aria-hidden="true">
                {profile.profile_picture_url ? (
                  <img
                    className="discover-avatar-image"
                    src={profile.profile_picture_url}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  profile.display_name.slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="discover-body">
                <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h3 style={{ margin: 0 }}>{profile.display_name}</h3>
                    <div className="muted">@{profile.user.username}</div>
                    {profile.average_rating != null && (
                      <div className="muted" style={{ marginTop: 4 }}>
                        {Number(profile.average_rating).toFixed(1)} {"\u2605"}
                        {reviewCount(profile) ? ` (${reviewCount(profile)})` : ""}
                      </div>
                    )}
                  </div>
                  <span className="pill static-pill">
                    {profile.city || "?"}, {profile.state || "?"}
                  </span>
                </div>

                <p className="discover-skill">{shortSkill(profile.skill_description)}</p>

                <div className="row" style={{ justifyContent: "space-between" }}>
                  {profile.community ? (
                    <Link
                      className="pill"
                      to={`/communities/${profile.community.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      View community
                    </Link>
                  ) : (
                    <span className="pill muted">No community</span>
                  )}

                  {authed && meId !== profile.id ? (
                    <button
                      className="btn secondary"
                      onClick={async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const thread = await api.post("/threads/with_user/", {
                          profile_id: profile.id,
                        });
                        window.location.href = `/messages?thread=${thread.data.id}`;
                      }}
                    >
                      Message
                    </button>
                  ) : (
                    <Link
                      className="btn secondary"
                      to={authed ? "/my-profile" : "/login"}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {authed ? "My profile" : "Log in to message"}
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="list">
        <div className="row section-title">
          <h2 style={{ margin: 0 }}>Newest Skill Sharers</h2>
          {!loading && <span className="pill">{newestProfiles.length} shown</span>}
        </div>

        <div className="mini-profile-grid">
          {newestProfiles.map((profile) => (
            <article
              key={profile.id}
              className="mini-profile-card"
              onClick={() => nav(`/profiles/${profile.id}`)}
            >
              <div className="discover-avatar" aria-hidden="true">
                {profile.profile_picture_url ? (
                  <img
                    className="discover-avatar-image"
                    src={profile.profile_picture_url}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  profile.display_name.slice(0, 1).toUpperCase()
                )}
              </div>

              <div className="discover-body">
                <div style={{ fontWeight: 800 }}>{profile.display_name}</div>
                <div className="muted">@{profile.user.username}</div>
                <div className="muted" style={{ marginTop: 6 }}>
                  {shortSkill(profile.skill_description)}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="list">
        <div className="row section-title">
          <h2 style={{ margin: 0 }}>Review Highlights</h2>
          {homeReviewHighlights.length > 0 && (
            <span className="pill">{homeReviewHighlights.length} shown</span>
          )}
        </div>

        {homeReviewHighlights.length === 0 ? (
          <div className="card muted">No review highlights yet.</div>
        ) : (
          <div className="review-highlight-grid">
            {homeReviewHighlights.map((review) => (
              <article
                key={review.id}
                className="review-highlight-card"
                onClick={() => nav(`/profiles/${review.reviewee.id}`)}
              >
                <div className="row" style={{ alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontWeight: 800 }}>{review.reviewee.display_name}</div>
                    <div className="muted">@{review.reviewee.user.username}</div>
                  </div>
                  <div style={{ flex: 1 }} />
                  <span className="pill static-pill">
                    {Number(review.rating).toFixed(1)} {"\u2605"}
                  </span>
                </div>

                <p className="review-highlight-quote">"{shortReview(review.comment)}"</p>

                <div className="muted">
                  From {review.reviewer.display_name}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
