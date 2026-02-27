import React, { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Community } from "../lib/types";
import SearchBar from "../components/SearchBar";
import { Link } from "react-router-dom";

export default function Communities() {
  const [communities, setCommunities] = useState<Community[]>([]);

  async function loadAll() {
    const res = await api.get("/communities/");
    setCommunities(res.data);
  }

  async function doSearch(q: string) {
    if (!q) return loadAll();
    const res = await api.get("/search/", { params: { q } });
    setCommunities(res.data.communities);
  }

  useEffect(() => { loadAll(); }, []);

  return (
    <div className="list">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Communities</h2>
        <SearchBar onSearch={doSearch} />
      </div>

      {communities.map(c => (
        <Link key={c.id} to={`/communities/${c.id}`} className="card">
          <div className="row">
            <div style={{ fontWeight: 800 }}>{c.city}, {c.state}</div>
            <div style={{ flex: 1 }} />
            <span className="pill">{c.member_count} members</span>
            <span className="pill">{c.post_count} posts</span>
          </div>
          <div className="muted" style={{ marginTop: 6 }}>{c.name}</div>
        </Link>
      ))}
    </div>
  );
}
