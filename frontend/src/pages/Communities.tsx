import React, { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Community } from "../lib/types";
import SearchBar from "../components/SearchBar";
import CommunitiesOverviewMap from "../components/CommunitiesOverviewMap";
import { Link, useSearchParams } from "react-router-dom";

export default function Communities() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get("q") || "";
  const mapCommunityCount = communities.filter(
    (community) => community.latitude != null && community.longitude != null
  ).length;
  const hasMapCommunities = mapCommunityCount > 0;

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/communities/");
      setCommunities(res.data);
    } catch {
      setError("Could not load communities right now.");
    } finally {
      setLoading(false);
    }
  }

  async function loadSearch(query: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/search/", { params: { q: query } });
      setCommunities(res.data.communities || []);
    } catch {
      setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function doSearch(q: string) {
    const query = q.trim();
    if (query) {
      setSearchParams({ q: query });
    } else {
      setSearchParams({});
    }
  }

  useEffect(() => {
    const query = searchQuery.trim();
    if (query) {
      loadSearch(query);
    } else {
      loadAll();
    }
  }, [searchQuery]);

  return (
    <div className="list page-fade">
      <section className="card communities-hero">
        <h2 style={{ marginTop: 0 }}>Communities</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Browse local groups by area and explore the people and posts inside each one.
        </p>
        <SearchBar onSearch={doSearch} value={searchQuery} />
      </section>

      {error && <div className="card">{error}</div>}

      {loading && <div className="card muted">Loading communities...</div>}

      {!loading && !error && communities.length === 0 && (
        <div className="card muted">No communities found.</div>
      )}

      {!loading && !error && hasMapCommunities && (
        <section className="card communities-map-card">
          <div className="communities-map-header">
            <div>
              <h3 style={{ margin: 0 }}>Community Map</h3>
              <p className="muted" style={{ margin: "6px 0 0 0" }}>
                Current communities with known coordinates
              </p>
            </div>
            <span className="pill">{mapCommunityCount} locations</span>
          </div>

          <CommunitiesOverviewMap communities={communities} height={320} />
        </section>
      )}

      {!loading && !error && (
        <section className="list">
          <div className="communities-section-head">
            <h3 style={{ margin: 0 }}>
              {searchQuery ? `Communities matching "${searchQuery}"` : "All Communities"}
            </h3>
            <span className="pill">{communities.length} shown</span>
          </div>

          {communities.map((c) => (
            <Link key={c.id} to={`/communities/${c.id}`} className="card community-list-card">
              <div className="community-list-top">
                <div className="community-list-title-wrap">
                  <h3 className="community-list-title">{c.city}, {c.state}</h3>
                  <div className="muted community-list-subtitle">
                    Browse posts and people in this area
                  </div>
                </div>

                <div className="community-list-stats">
                  <span className="pill">{c.member_count} members</span>
                  <span className="pill">{c.post_count} posts</span>
                </div>
              </div>

              <div className="community-list-footer">
                <span className="community-list-link">View community</span>
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
