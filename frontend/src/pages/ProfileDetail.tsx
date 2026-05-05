import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { API_BASE, api, createReview, getReviews, getToken, updateReview } from "../lib/api";
import type { Profile, Review } from "../lib/types";

function normalizeProfilePictureUrl(profile: Profile | null) {
  const rawUrl = profile?.profile_picture_url || profile?.profile_picture;
  if (!rawUrl) return null;
  if (/^(https?:|data:|blob:)/i.test(rawUrl)) return rawUrl;

  let apiOrigin = window.location.origin;
  try {
    apiOrigin = new URL(API_BASE).origin;
  } catch {
    // Keep the current origin for relative API bases.
  }

  if (rawUrl.startsWith("/")) return `${apiOrigin}${rawUrl}`;
  return `${apiOrigin}/media/${rawUrl.replace(/^media\//, "")}`;
}

export default function ProfileDetail() {
  const { id } = useParams();
  const profileId = Number(id);
  const authed = !!getToken();
  const nav = useNavigate();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [meId, setMeId] = useState<number | null>(null);
  const [rating, setRating] = useState(5.0);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReview, setEditingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarImageFailed, setAvatarImageFailed] = useState(false);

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

  async function loadReviews() {
    if (!profileId) return;

    try {
      const data = await getReviews(profileId);
      setReviews(data);
    } catch {
      setReviews([]);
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
    loadReviews();
    loadMe();
  }, [profileId]);

  useEffect(() => {
    setEditingReview(false);
    setReviewNotice(null);
    setRating(5.0);
    setComment("");
  }, [profileId]);

  const profilePictureUrl = normalizeProfilePictureUrl(profile);

  useEffect(() => {
    setAvatarImageFailed(false);
  }, [profilePictureUrl]);

  const existingReview = meId
    ? reviews.find((review) => review.reviewer.id === meId) || null
    : null;
  const viewingSelf = profile ? meId === profile.id : false;
  const showReviewForm = authed && !viewingSelf && (!existingReview || editingReview);

  async function handleReviewSubmit() {
    if (!profile) return;

    const trimmed = comment.trim();
    const nextRating = Number(rating);
    if (!Number.isFinite(nextRating) || nextRating < 1 || nextRating > 5) {
      setReviewNotice("Rating must be between 1.0 and 5.0.");
      return;
    }

    try {
      setSubmittingReview(true);
      setReviewNotice(null);
      if (existingReview) {
        await updateReview(profile.id, Number(nextRating.toFixed(1)), trimmed);
        setReviewNotice("Your review was updated.");
      } else {
        await createReview(profile.id, Number(nextRating.toFixed(1)), trimmed);
        setReviewNotice("Your review was added.");
        setComment("");
        setRating(5.0);
      }
      setEditingReview(false);
      await Promise.all([loadProfile(), loadReviews()]);
    } catch (err: any) {
      const detail =
        err?.response?.data?.detail ||
        err?.response?.data?.rating?.[0] ||
        err?.response?.data?.non_field_errors?.[0] ||
        "Could not submit review.";
      setReviewNotice(detail);
      if (err?.response?.status === 409) {
        await loadReviews();
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  function beginEditReview() {
    if (!existingReview) return;
    setRating(Number(existingReview.rating));
    setComment(existingReview.comment || "");
    setEditingReview(true);
    setReviewNotice(null);
  }

  function cancelEditReview() {
    setEditingReview(false);
    setReviewNotice(null);
    if (!existingReview) {
      setRating(5.0);
      setComment("");
    }
  }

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

  return (
    <div className="list page-fade">
      <div className="card profile-panel">
        <div
          className="row"
          style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}
        >
          <div className="row" style={{ alignItems: "flex-start", gap: 16 }}>
            <div>
              {profilePictureUrl && !avatarImageFailed ? (
                <img
                  className="profile-avatar-lg"
                  src={profilePictureUrl}
                  alt=""
                  onError={() => setAvatarImageFailed(true)}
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
              <h2 style={{ marginTop: 0, marginBottom: 4 }}>
                {profile.display_name}
                {profile.average_rating != null && (
                  <span style={{ marginLeft: 10, fontSize: "0.9em" }}>
                    {Number(profile.average_rating).toFixed(1)} ★
                  </span>
                )}
              </h2>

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

      <div className="card profile-panel">
        <h3 style={{ marginTop: 0 }}>Reviews</h3>

        {reviewNotice && (
          <div className="pill" style={{ marginBottom: 16 }}>
            {reviewNotice}
          </div>
        )}

        {!authed && (
          <div className="muted" style={{ marginBottom: 16 }}>
            <Link to="/login" style={{ textDecoration: "underline" }}>
              Log in
            </Link>{" "}
            to leave a review.
          </div>
        )}

        {authed && viewingSelf && (
          <div className="muted" style={{ marginBottom: 16 }}>
            You cannot review your own profile.
          </div>
        )}

        {authed && !viewingSelf && existingReview && !editingReview && (
          <div className="review-status">
            <div>
              <div style={{ fontWeight: 800 }}>You already reviewed this profile.</div>
              <div className="muted">
                Your rating: {Number(existingReview.rating).toFixed(1)} ★
              </div>
            </div>
            <button className="btn secondary" onClick={beginEditReview}>
              Edit review
            </button>
          </div>
        )}

        {showReviewForm && (
          <div style={{ marginBottom: 20 }}>
            <div className="muted" style={{ marginBottom: 8 }}>
              {existingReview ? "Edit your review" : "Leave a review"}
            </div>

            <div className="row" style={{ alignItems: "center", gap: 10, marginBottom: 10 }}>
              <label htmlFor="rating">Rating</label>
              <input
                id="rating"
                type="number"
                min="1"
                max="5"
                step="0.1"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                style={{ width: 100 }}
              />
              <span className="muted">1.0 to 5.0</span>
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a review comment"
            />

            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn" onClick={handleReviewSubmit} disabled={submittingReview}>
                {submittingReview
                  ? "Saving..."
                  : existingReview
                    ? "Save Review"
                    : "Submit Review"}
              </button>
              {existingReview && (
                <button className="btn secondary" onClick={cancelEditReview}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}

        {reviews.length === 0 ? (
          <div className="muted">No reviews yet.</div>
        ) : (
          <div className="list">
            {reviews.map((review) => (
              <div key={review.id} className="card">
                <div className="row" style={{ alignItems: "center", gap: 8 }}>
                  <strong>{review.reviewer.display_name}</strong>
                  <span className="muted">@{review.reviewer.user.username}</span>
                  <span className="pill">{Number(review.rating).toFixed(1)} ★</span>
                  {review.reviewer.id === meId && !viewingSelf && (
                    <button type="button" className="pill" onClick={beginEditReview}>
                      Edit
                    </button>
                  )}
                  <div style={{ flex: 1 }} />
                  <span className="pill">
                    {new Date(review.created_at).toLocaleString()}
                  </span>
                </div>

                {review.comment ? (
                  <div style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>{review.comment}</div>
                ) : (
                  <div className="muted" style={{ marginTop: 10 }}>No comment provided.</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
