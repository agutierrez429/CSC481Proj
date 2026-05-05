import React, { useEffect, useRef, useState } from "react";
import { Routes, Route, Link, useLocation, useNavigate } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { AUTH_TOKEN_CHANGED_EVENT, api, getToken } from "./lib/api";
import { getOtherProfile, getUnreadThreadIds } from "./lib/messageNotifications";
import {
  getNewSkillAlertMatches,
  markSkillAlertMatchNotified,
} from "./lib/skillAlertNotifications";
import type { Profile, SkillAlertMatch, Thread } from "./lib/types";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profiles from "./pages/Profiles";
import Communities from "./pages/Communities";
import CommunityFeed from "./pages/CommunityFeed";
import Messages from "./pages/Messages";
import MyProfile from "./pages/MyProfile";
import ProfileDetail from "./pages/ProfileDetail";
import PasswordReset from "./pages/PasswordReset";
import logoUrl from "../assets/logo.png";
import "leaflet/dist/leaflet.css";

function Nav() {
  const nav = useNavigate();
  const [token, setAuthToken] = useState(() => getToken());
  const authed = !!token;
  const [me, setMe] = useState<Profile | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifiedMessageIdsRef = useRef<Record<number, number>>({});

  function skillNotificationBody(profile: Profile) {
    const skill = (profile.skill_description || "").trim();
    if (!skill) return `${profile.display_name} has a matching skill.`;
    const shortSkill = skill.length > 110 ? `${skill.slice(0, 110)}...` : skill;
    return `${profile.display_name}: ${shortSkill}`;
  }

  async function loadNotifications() {
    if (!authed) {
      setMe(null);
      setUnreadCount(0);
      notifiedMessageIdsRef.current = {};
      return;
    }

    try {
      const [meRes, threadsRes, skillMatchesRes] = await Promise.all([
        api.get("/auth/me/"),
        api.get("/threads/"),
        api.get("/skill-alerts/matches/"),
      ]);

      const nextMe = meRes.data;
      const threads: Thread[] = threadsRes.data;
      const skillMatches: SkillAlertMatch[] = skillMatchesRes.data;
      const newSkillAlertMatches = getNewSkillAlertMatches(skillMatches);
      setMe(nextMe);
      const unreadThreadIds = getUnreadThreadIds(threads, nextMe);
      setUnreadCount(unreadThreadIds.length);

      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
        return;
      }
      if (Notification.permission !== "granted") return;

      threads.forEach((thread) => {
        const latestMessage = thread.messages.length
          ? thread.messages[thread.messages.length - 1]
          : null;
        if (!latestMessage || latestMessage.sender.id === nextMe.id) return;
        if (!unreadThreadIds.includes(thread.id)) return;

        const previousNotifiedMessageId = notifiedMessageIdsRef.current[thread.id] || 0;
        if (latestMessage.id <= previousNotifiedMessageId) return;

        notifiedMessageIdsRef.current[thread.id] = latestMessage.id;
        const otherProfile = getOtherProfile(thread, nextMe);
        new Notification(`New message from ${otherProfile?.display_name || "someone"}`, {
          body: latestMessage.body,
        });
      });

      newSkillAlertMatches.forEach((match) => {
        const notification = new Notification(`New match for "${match.query}"`, {
          body: skillNotificationBody(match.profile),
        });
        notification.onclick = () => {
          window.focus();
          nav(`/profiles/${match.profile.id}`);
        };
        markSkillAlertMatchNotified(match);
      });
    } catch {
      setUnreadCount(0);
    }
  }

  useEffect(() => {
    loadNotifications();
    if (!authed) return;

    const intervalId = window.setInterval(loadNotifications, 15000);
    return () => window.clearInterval(intervalId);
  }, [authed]);

  useEffect(() => {
    const syncToken = () => setAuthToken(getToken());
    window.addEventListener(AUTH_TOKEN_CHANGED_EVENT, syncToken);
    window.addEventListener("storage", syncToken);
    return () => {
      window.removeEventListener(AUTH_TOKEN_CHANGED_EVENT, syncToken);
      window.removeEventListener("storage", syncToken);
    };
  }, []);

  return (
    <div className="nav">
      <div className="inner">
        <Link to="/" className="row" style={{ gap: 8 }}>
          <img className="nav-logo" src={logoUrl} alt="" />
          <span style={{ fontWeight: 800 }}>Community Share</span>
        </Link>

        <div style={{ flex: 1 }} />

        <Link to="/" className="pill">Home</Link>
        <Link to="/profiles" className="pill">Profiles</Link>
        <Link to="/communities" className="pill">Communities</Link>
        {authed && (
          <Link to="/messages" className="pill">
            Messages{unreadCount ? ` (${unreadCount})` : ""}
          </Link>
        )}

        {authed && (
          <Link
            to="/my-profile"
            className="nav-avatar-link"
            aria-label="My profile"
            title="My Profile"
          >
            {me?.profile_picture_url ? (
              <img
                className="nav-avatar-image"
                src={me.profile_picture_url}
                alt={`${me.display_name}'s profile`}
              />
            ) : (
              <span className="nav-avatar-fallback">
                {me?.display_name?.charAt(0).toUpperCase() || "?"}
              </span>
            )}
          </Link>
        )}

        {authed ? null : (
          <Link to="/login" className="btn">Log in</Link>
        )}
      </div>
    </div>
  );
}

function getBackFallback(pathname: string) {
  if (pathname.startsWith("/profiles/")) return "/profiles";
  if (pathname.startsWith("/communities/")) return "/communities";
  if (pathname === "/my-profile") return "/profiles";
  return "/";
}

function BackButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const authPaths = ["/login", "/register", "/password-reset"];

  if (location.pathname === "/" || authPaths.includes(location.pathname)) return null;

  function goBack() {
    if (location.key && location.key !== "default") {
      navigate(-1);
      return;
    }

    navigate(getBackFallback(location.pathname), { replace: true });
  }

  return (
    <div className="back-button-bar">
      <button type="button" className="back-button" onClick={goBack} aria-label="Go back">
        <span className="back-button-icon" aria-hidden="true">&larr;</span>
        <span>Back</span>
      </button>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Nav />
      <div className="container">
        <BackButton />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/password-reset" element={<PasswordReset />} />
          <Route path="/profiles" element={<Profiles />} />
          <Route path="/profiles/:id" element={<ProfileDetail />} />
          <Route path="/my-profile" element={<MyProfile />} />
          <Route path="/communities" element={<Communities />} />
          <Route path="/communities/:id" element={<CommunityFeed />} />
          <Route path="/messages" element={<Messages />} />
        </Routes>
      </div>
    </QueryClientProvider>
  );
}
