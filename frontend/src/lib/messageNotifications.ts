import type { Profile, Thread } from "./types";

const STORAGE_KEY = "community-share-seen-message-ids";

type SeenMessageMap = Record<string, number>;

function readSeenMap(): SeenMessageMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

function writeSeenMap(seenMap: SeenMessageMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seenMap));
}

export function getOtherProfile(thread: Thread, me: Profile | null) {
  if (!me) return null;
  return thread.a.id === me.id ? thread.b : thread.a;
}

export function getLatestIncomingMessage(thread: Thread, me: Profile | null) {
  if (!me) return null;
  const incoming = thread.messages.filter((message) => message.sender.id !== me.id);
  return incoming.length ? incoming[incoming.length - 1] : null;
}

export function markThreadSeen(thread: Thread) {
  const latestMessage = thread.messages.length
    ? thread.messages[thread.messages.length - 1]
    : null;
  if (!latestMessage) return;

  const seenMap = readSeenMap();
  seenMap[String(thread.id)] = latestMessage.id;
  writeSeenMap(seenMap);
}

export function getUnreadThreadIds(threads: Thread[], me: Profile | null) {
  const seenMap = readSeenMap();

  return threads
    .filter((thread) => {
      const latestIncomingMessage = getLatestIncomingMessage(thread, me);
      if (!latestIncomingMessage) return false;

      const seenMessageId = seenMap[String(thread.id)] || 0;
      return latestIncomingMessage.id > seenMessageId;
    })
    .map((thread) => thread.id);
}

export function getUnreadCount(threads: Thread[], me: Profile | null) {
  return getUnreadThreadIds(threads, me).length;
}
