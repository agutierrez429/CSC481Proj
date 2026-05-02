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
  const [skillFilter, setSkillFilter] = useState("");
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

  useEffect(() => {
    load();
    loadMe();
  }, [communityId]);

  async function createPost() {
    const body = content.trim();
    if (!body) return;
    await api.post("/posts/", { community_id: communityId, content: body });
    setContent("");
    await load();
  }

  const filteredPosts = useMemo(() => {
    const query = skillFilter.trim().toLowerCase();
    if (!query) return posts;

    return posts.filter((post) => {
      const skill = post.author.skill_description?.toLowerCase() || "";
      const name = post.author.display_name?.toLowerCase() || "";
      return skill.includes(query) || name.includes(query);
    });
  }, [posts, skillFilter]);

  return (
    <div className="list page-fade">
      <div className="card community-panel">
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
        <div style={{ marginTop: 12 }}>
          <div className="muted">Filter by skill</div>
          <div className="row" style={{ marginTop: 8 }}>
            <input
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              placeholder="Search skill descriptions in this community"
              style={{ flex: 1, minWidth: 260 }}
            />
            <span className="pill">{filteredPosts.length} shown</span>
          </div>
        </div>
      </div>

      {authed ? (
        <div className="card community-panel">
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
        <div className="card community-panel">
          <div className="muted">Log in to post in this community.</div>
          <Link to="/login" className="btn" style={{ display: "inline-block", marginTop: 10 }}>
            Log in
          </Link>
        </div>
      )}

      {filteredPosts.map((post) => (
        <div key={post.id} className="card community-panel">
          <div className="row">
            <div style={{ fontWeight: 800 }}>
              {post.author.display_name}
              {post.author.average_rating != null && (
                <span style={{ marginLeft: 8, fontWeight: 500 }}>
                  {post.author.average_rating.toFixed(1)} ★
                </span>
              )}
            </div>
            <div className="muted">@{post.author.user.username}</div>
            <div style={{ flex: 1 }} />
            <span className="pill">{new Date(post.created_at).toLocaleString()}</span>
          </div>
          <div className="muted" style={{ marginTop: 6 }}>
            Skill: {post.author.skill_description || "No skill description"}
          </div>
          <div style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>{post.content}</div>
        </div>
      ))}

      {!filteredPosts.length && (
        <div className="card muted">
          No posts match that skill filter in this community.
        </div>
      )}
    </div>
  );
}