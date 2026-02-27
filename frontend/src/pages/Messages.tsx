import React, { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import type { Thread, Profile } from "../lib/types";

function useQueryParam(name: string) {
  return useMemo(() => new URLSearchParams(window.location.search).get(name), [name, window.location.search]);
}

export default function Messages() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<Thread | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [body, setBody] = useState("");
  const threadParam = useQueryParam("thread");

  async function load() {
    const res = await api.get("/threads/");
    setThreads(res.data);
  }
  async function loadMe() {
    const res = await api.get("/auth/me/");
    setMe(res.data);
  }

  useEffect(() => {
    load(); loadMe();
  }, []);

  useEffect(() => {
    if (!threads.length) return;
    const id = threadParam ? Number(threadParam) : null;
    const found = id ? threads.find(t => t.id === id) : threads[0];
    setActive(found || null);
  }, [threads, threadParam]);

  async function openThread(t: Thread) {
    setActive(t);
    const url = new URL(window.location.href);
    url.searchParams.set("thread", String(t.id));
    window.history.replaceState({}, "", url.toString());
  }

  async function send() {
    const text = body.trim();
    if (!text || !active) return;
    await api.post(`/threads/${active.id}/send/`, { body: text });
    setBody("");
    await load();
  }

  const other = useMemo(() => {
    if (!active || !me) return null;
    return active.a.id === me.id ? active.b : active.a;
  }, [active, me]);

  return (
    <div className="grid2">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Threads</h2>
        <div className="list">
          {threads.map(t => (
            <button
              key={t.id}
              className={"pill"}
              style={{
                textAlign: "left",
                cursor: "pointer",
                background: active?.id === t.id ? "#23304d" : "#0f1626"
              }}
              onClick={() => openThread(t)}
            >
              {me && (t.a.id === me.id ? t.b.display_name : t.a.display_name)}
            </button>
          ))}
          {!threads.length && <div className="muted">No threads yet. Go to Profiles and click Message.</div>}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>
          {other ? `Chat with ${other.display_name}` : "Messages"}
        </h2>

        {active ? (
          <>
            <div className="card" style={{ background: "#0f1626", borderColor: "#263453" }}>
              <div className="list">
                {active.messages.map(m => (
                  <div key={m.id}>
                    <div className="muted" style={{ fontSize: 12 }}>
                      <b style={{ color: "#e7e9ee" }}>{m.sender.display_name}</b>{" "}
                      <span>• {new Date(m.created_at).toLocaleString()}</span>
                    </div>
                    <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 10 }}>
              <div className="muted">Send a message</div>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} />
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn" onClick={send}>Send</button>
              </div>
            </div>
          </>
        ) : (
          <div className="muted">Select a thread.</div>
        )}
      </div>
    </div>
  );
}
