import React, { useEffect, useState } from "react";

type SearchBarProps = {
  onSearch: (q: string) => void;
  value?: string;
};

export default function SearchBar({ onSearch, value }: SearchBarProps) {
  const [q, setQ] = useState(value || "");

  useEffect(() => {
    setQ(value || "");
  }, [value]);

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
