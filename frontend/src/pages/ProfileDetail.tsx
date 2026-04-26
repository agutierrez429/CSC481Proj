import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, getToken } from "../lib/api";
import type { Profile } from "../lib/types";

export default function ProfileDetail() {
  const { id } = useParams();
  const profileId = Number(id);
  const authed = !!getToken();
  const nav = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [meId, setMeId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadProfile() {
    if (!profileId) {
      setError("Profile not found.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/profiles/${profileId}/`);
      setProfile(res.data);
    } catch {
      setError("Could not load that profile right now.");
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

  useEffect(() => {
    loadProfile();
    loadMe();
  }, [profileId]);

  if (loading) {
    return <div className="card muted page-fade">Loading profile...</div>;
  }

  if (!profile) {
    return (
      <div className="card page-fade">
        <h2 style={{ marginTop: 0 }}>Profile</h2>
        <div className="muted">{error || "That profile could not be found."}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <Link className="btn secondary" to="/profiles">Back to profiles</Link>
        </div>
      </div>
    );
  }

  const viewingSelf = meId === profile.id;

  return (
    <div className="list page-fade">
      <div className="card profile-panel">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
          <div className="row" style={{ alignItems: "flex-start", gap: 16 }}>
            <div>
              {profile.profile_picture_url ? (
                <img
                  className="profile-avatar-lg"
                  src={profile.profile_picture_url}
                  alt={`${profile.display_name}'s profile`}
                  style={{
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : (
                <div className="profile-avatar-lg">
                  {profile.display_name?.charAt(0).toUpperCase() || "?"}
                </div>
              )}
            </div>

            <div>
              <h2 style={{ marginTop: 0, marginBottom: 4 }}>{profile.display_name}</h2>
              <div className="muted">@{profile.user.username}</div>
              <div className="muted" style={{ marginTop: 8 }}>
                {profile.city || "?"}, {profile.state || "?"}
              </div>
            </div>
          </div>

          <div className="row">
            <Link className="pill" to="/profiles">Back to profiles</Link>
            {profile.community && (
              <Link className="pill" to={`/communities/${profile.community.id}`}>
                View community
              </Link>
            )}
          </div>
        </div>

        <hr />

        <div className="muted">Skill</div>
        <div>{profile.skill_description || <span className="muted">No description</span>}</div>

        {authed && viewingSelf && (
          <div className="row" style={{ marginTop: 16 }}>
            <Link className="btn" to="/my-profile">Edit my profile</Link>
          </div>
        )}

        {authed && !viewingSelf && (
          <div className="row" style={{ marginTop: 16 }}>
            <button
              className="btn"
              onClick={async () => {
                const t = await api.post("/threads/with_user/", { profile_id: profile.id });
                nav(`/messages?thread=${t.data.id}`);
              }}
            >
              Message
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
