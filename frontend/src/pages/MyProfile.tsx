import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getToken, setToken } from "../lib/api";
import type { Profile } from "../lib/types";

type ProfileForm = {
  display_name: string;
  skill_description: string;
  city: string;
  state: string;
};

function toForm(profile: Profile): ProfileForm {
  return {
    display_name: profile.display_name || "",
    skill_description: profile.skill_description || "",
    city: profile.city || "",
    state: profile.state || "",
  };
}

export default function MyProfile() {
  const nav = useNavigate();
  const authed = !!getToken();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    display_name: "",
    skill_description: "",
    city: "",
    state: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function set<K extends keyof ProfileForm>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function loadProfile() {
    if (!authed) {
      nav("/login");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/auth/me/");
      setProfile(res.data);
      setForm(toForm(res.data));
    } catch {
      setError("Could not load your profile right now.");
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = new FormData();
      payload.append("display_name", form.display_name.trim());
      payload.append("skill_description", form.skill_description.trim());
      payload.append("city", form.city.trim());
      payload.append("state", form.state.trim());
      if (selectedFile) payload.append("profile_picture", selectedFile);

      const res = await api.patch(`/profiles/${profile.id}/`, payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setProfile(res.data);
      setForm(toForm(res.data));
      setSelectedFile(null);
      setSuccess("Your profile has been updated.");
    } catch {
      setError("Could not save your profile right now.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    const confirmed = window.confirm(
      "Delete your account permanently? This cannot be undone."
    );
    if (!confirmed) return;

    try {
      await api.delete("/auth/delete/");
      setToken(null);
      nav("/");
    } catch {
      setError("Could not delete your account right now.");
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  if (!authed) {
    return null;
  }

  if (loading) {
    return <div className="card muted page-fade">Loading your profile...</div>;
  }

  if (!profile) {
    return (
      <div className="card page-fade">
        <h2 style={{ marginTop: 0 }}>My Profile</h2>
        {error ? <div className="pill" style={{ borderColor: "#ff5471" }}>{error}</div> : null}
      </div>
    );
  }

  return (
    <div className="list page-fade">
      <div className="card profile-panel">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ marginTop: 0 }}>My Profile</h2>
            <div className="muted">View your public profile details and update them anytime.</div>
          </div>
          <Link className="pill" to="/profiles">Browse other profiles</Link>
        </div>
      </div>

      <form className="card list profile-panel" onSubmit={saveProfile}>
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

          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontWeight: 800 }}>{profile.display_name}</div>
            <div className="muted">@{profile.user.username}</div>
            <div className="muted" style={{ marginTop: 8 }}>
              {profile.community
                ? `Community: ${profile.community.city}, ${profile.community.state}`
                : "No community assigned yet"}
            </div>
          </div>
        </div>

        <div>
          <div className="muted">Profile picture</div>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              setSelectedFile(e.target.files?.[0] || null);
              setSuccess(null);
            }}
          />
        </div>

        <div>
          <div className="muted">Display name</div>
          <input
            value={form.display_name}
            onChange={(e) => {
              set("display_name", e.target.value);
              setSuccess(null);
            }}
          />
        </div>

        <div>
          <div className="muted">Skill description</div>
          <textarea
            value={form.skill_description}
            onChange={(e) => {
              set("skill_description", e.target.value);
              setSuccess(null);
            }}
          />
        </div>

        <div className="grid2">
          <div>
            <div className="muted">City</div>
            <input
              value={form.city}
              onChange={(e) => {
                set("city", e.target.value);
                setSuccess(null);
              }}
            />
          </div>
          <div>
            <div className="muted">State</div>
            <input
              value={form.state}
              onChange={(e) => {
                set("state", e.target.value);
                setSuccess(null);
              }}
            />
          </div>
        </div>

        {error ? <div className="pill" style={{ borderColor: "#ff5471" }}>{error}</div> : null}
        {success ? <div className="pill" style={{ borderColor: "#46d68c" }}>{success}</div> : null}

        <div className="row">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </button>
          <Link className="btn secondary" to="/profiles">Back to profiles</Link>
        </div>
      </form>

      <div className="card profile-panel">
        <h3 style={{ marginTop: 0 }}>Account actions</h3>
        <div className="muted" style={{ marginBottom: 12 }}>
          Manage your session or remove your account from here.
        </div>
        <div className="row">
          <button
            className="btn secondary"
            onClick={() => {
              setToken(null);
              nav("/login");
            }}
          >
            Log out
          </button>
          <button
            className="btn secondary"
            onClick={deleteAccount}
            style={{ border: "1px solid #b84a5f", color: "#ffd7de" }}
          >
            Delete account
          </button>
        </div>
      </div>
    </div>
  );
}
