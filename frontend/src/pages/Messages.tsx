import React, { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import type { Thread, Profile } from "../lib/types";
import { getOtherProfile, getUnreadThreadIds, markThreadSeen } from "../lib/messageNotifications";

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
    load();
    loadMe();
    const intervalId = window.setInterval(load, 10000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!threads.length) return;
    const id = threadParam ? Number(threadParam) : null;
    const found = id ? threads.find((thread) => thread.id === id) : threads[0];
    setActive(found || null);
  }, [threads, threadParam]);

  async function openThread(thread: Thread) {
    setActive(thread);
    markThreadSeen(thread);
    const url = new URL(window.location.href);
    url.searchParams.set("thread", String(thread.id));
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
    return getOtherProfile(active, me);
  }, [active, me]);

  const unreadThreadIds = useMemo(() => getUnreadThreadIds(threads, me), [threads, me]);

  useEffect(() => {
    if (!active) return;
    markThreadSeen(active);
  }, [active]);

  return (
    <div className="grid2 messages-layout page-fade">
      <div className="card thread-panel">
        <h2 style={{ marginTop: 0 }}>Threads</h2>
        <div className="list">
          {threads.map((thread) => (
            <button
              key={thread.id}
              className={`pill thread-button${active?.id === thread.id ? " active" : ""}`}
              style={{ textAlign: "left" }}
              onClick={() => openThread(thread)}
            >
              <span>
                {me && (thread.a.id === me.id ? thread.b.display_name : thread.a.display_name)}
                {unreadThreadIds.includes(thread.id) ? " * New" : ""}
              </span>
            </button>
          ))}
          {!threads.length && <div className="muted">No threads yet. Go to Profiles and click Message.</div>}
        </div>
      </div>

      <div className="card thread-panel">
        <h2 style={{ marginTop: 0 }}>
          {other ? `Chat with ${other.display_name}` : "Messages"}
        </h2>

        {active ? (
          <>
            <div className="card message-stream">
              <div className="list">
                {active.messages.map((message) => (
                  <div key={message.id} className="message-bubble">
                    <div className="muted" style={{ fontSize: 12 }}>
                      <b style={{ color: "#e7e9ee" }}>{message.sender.display_name}</b>{" "}
                      <span>* {new Date(message.created_at).toLocaleString()}</span>
                    </div>
                    <div style={{ whiteSpace: "pre-wrap" }}>{message.body}</div>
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
