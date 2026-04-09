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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingForId, setUploadingForId] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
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
    const res = await api.get("/auth/me/");
    setMeId(res.data.id);
  }

  async function doSearch(q: string) {
    if (!q) return loadAll();
    const res = await api.get("/search/", { params: { q } });
    setProfiles(res.data.profiles);
  }

  async function handleProfilePictureUpload(profileId: number) {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("profile_picture", selectedFile);

    setUploadingForId(profileId);
    setUploadError(null);

    try {
      const res = await api.patch(`/profiles/${profileId}/`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setProfiles((prev) =>
        prev.map((profile) => (profile.id === profileId ? res.data : profile))
      );
      setSelectedFile(null);
    } catch (e) {
      setUploadError("Failed to upload profile picture.");
    } finally {
      setUploadingForId(null);
    }
  }

  useEffect(() => {
    loadAll();
    loadMe();
  }, []);

  return (
    <div className="list">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Profiles</h2>
        <SearchBar onSearch={doSearch} />
        {!authed && <p className="muted">Tip: Log in to message people.</p>}
      </div>

      {profiles.map((p) => (
        <div key={p.id} className="card">
          <div className="row" style={{ alignItems: "flex-start", gap: 16 }}>
            <div>
              {p.profile_picture_url ? (
                <img
                  src={p.profile_picture_url}
                  alt={`${p.display_name}'s profile`}
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: "50%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    border: "1px solid #444",
                  }}
                >
                  {p.display_name?.charAt(0).toUpperCase() || "?"}
                </div>
              )}
            </div>

            <div>
              <div style={{ fontWeight: 800 }}>{p.display_name}</div>
              <div className="muted">@{p.user.username}</div>
            </div>

            <div style={{ flex: 1 }} />

            <span className="pill">
              {p.city || "?"}, {p.state || "?"}
            </span>

            {p.community && (
              <Link className="pill" to={`/communities/${p.community.id}`}>
                Community: {p.community.city}, {p.community.state}
              </Link>
            )}
          </div>

          <hr />

          <div className="muted">Skill</div>
          <div>{p.skill_description || <span className="muted">No description</span>}</div>

          {authed && meId === p.id && (
            <div className="list" style={{ marginTop: 12 }}>
              <div className="muted">Upload profile picture</div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  setSelectedFile(e.target.files?.[0] || null);
                  setUploadError(null);
                }}
              />
              <div className="row" style={{ marginTop: 8 }}>
                <button
                  className="btn"
                  onClick={() => handleProfilePictureUpload(p.id)}
                  disabled={!selectedFile || uploadingForId === p.id}
                >
                  {uploadingForId === p.id ? "Uploading..." : "Upload Picture"}
                </button>
              </div>
              {uploadError && (
                <div className="pill" style={{ borderColor: "#ff5471" }}>
                  {uploadError}
                </div>
              )}
            </div>
          )}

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