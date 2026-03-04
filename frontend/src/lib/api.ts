import axios from "axios";

const fallbackApiBase = "http://127.0.0.1:8000/api";
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || fallbackApiBase).trim();

export function getToken() {
  return localStorage.getItem("token");
}

export function setToken(token: string | null) {
  if (!token) localStorage.removeItem("token");
  else localStorage.setItem("token", token);
}

export const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
