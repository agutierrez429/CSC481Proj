import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, getToken } from "../lib/api";
import type { Community, Post, Profile } from "../lib/types";

export default function CommunityFeed() {
  const { id } = useParams();
  const communityId = Number(id);
  const [community, setCommunity] = useState<Community | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [me, setMe] = useState<Profile | null>(null);
  const [content, setContent] = useState("");
  const authed = !!getToken();

  async function load() {
    const c = await api.get(`/communities/${communityId}/`);
    setCommunity(c.data);
    const p = await api.get(`/posts/`, { params: { community_id: communityId } });
    setPosts(p.data);
  }

  async function loadMe() {
    if (!authed) return setMe(null);
    const res = await api.get("/auth/me/");
    setMe(res.data);
  }

  useEffect(() => { load(); loadMe(); }, [communityId]);

  async function createPost() {
    const body = content.trim();
    if (!body) return;
    await api.post("/posts/", { community_id: communityId, content: body });
    setContent("");
    await load();
  }

  return (
    <div className="list">
      <div className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>
            {community ? `${community.city}, ${community.state}` : "Community"}
          </h2>
          <div style={{ flex: 1 }} />
          <Link to="/communities" className="pill">All communities</Link>
        </div>
        <div className="muted" style={{ marginTop: 6 }}>
          Posts are shared within this general area.
        </div>
      </div>

      {authed ? (
        <div className="card">
          <div className="muted">Create a post</div>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn" onClick={createPost}>Post</button>
            {me?.community?.id !== communityId && (
              <span className="pill muted">
                Note: your profile community may be different; posting here is still allowed for the prototype.
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="muted">Log in to post in this community.</div>
          <Link to="/login" className="btn" style={{ display: "inline-block", marginTop: 10 }}>Log in</Link>
        </div>
      )}

      {posts.map(post => (
        <div key={post.id} className="card">
          <div className="row">
            <div style={{ fontWeight: 800 }}>{post.author.display_name}</div>
            <div className="muted">@{post.author.user.username}</div>
            <div style={{ flex: 1 }} />
            <span className="pill">{new Date(post.created_at).toLocaleString()}</span>
          </div>
          <div style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>{post.content}</div>
        </div>
      ))}
    </div>
  );
}
