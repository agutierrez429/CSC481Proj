import React, { useState } from "react";

export default function SearchBar({ onSearch }: { onSearch: (q: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(q.trim());
      }}
    >
      <input
        placeholder="Search profiles or communities…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ flex: 1, minWidth: 240 }}
      />
      <button className="btn" type="submit">Search</button>
      <button className="btn secondary" type="button" onClick={() => { setQ(""); onSearch(""); }}>
        Clear
      </button>
    </form>
  );
}
