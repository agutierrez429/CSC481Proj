import axios from "axios";

const fallbackApiBase = "http://127.0.0.1:8000/api";
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || fallbackApiBase).trim();
export const AUTH_TOKEN_CHANGED_EVENT = "communityshare:auth-token-changed";

export function getToken() {
  return localStorage.getItem("token");
}

export function setToken(token: string | null) {
  if (!token) localStorage.removeItem("token");
  else localStorage.setItem("token", token);

  window.dispatchEvent(new Event(AUTH_TOKEN_CHANGED_EVENT));
}

export const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function getReviews(profileId: number) {
  const res = await api.get(`/profiles/${profileId}/reviews/`);
  return res.data;
}

export async function createReview(profileId: number, rating: number, comment: string) {
  const res = await api.post(`/profiles/${profileId}/reviews/`, {
    rating,
    comment,
  });
  return res.data;
}