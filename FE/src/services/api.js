import axios from "axios";

const sessionKey = "flowlock-session";
export const sessionExpiredEvent = "flowlock-session-expired";

export function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(sessionKey));
    if (typeof session?.token !== "string" || typeof session.user?.id !== "string") return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionExpiry(token) {
  try {
    const payload = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const expiry = JSON.parse(atob(payload)).exp;
    return Number.isFinite(expiry) ? expiry * 1000 : null;
  } catch {
    return null;
  }
}

export function writeSession(session) {
  if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
  else sessionStorage.removeItem(sessionKey);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://flowlock-kanban-backend.onrender.com/api",
});

api.interceptors.request.use((config) => {
  const session = readSession();
  if (session?.token && !config.url.startsWith("/auth/")) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const status = error.response?.status;
  const message = error.response?.data?.error;
  const token = readSession()?.token;
  const sentToken = error.config?.headers?.Authorization;
  if (token && sentToken === `Bearer ${token}` &&
      (status === 401 || (status === 403 && message === "Invalid or expired token."))) {
    writeSession(null);
    window.dispatchEvent(new Event(sessionExpiredEvent));
  }
  return Promise.reject(error);
});

export function apiErrorMessage(error) {
  if (error.response) {
    return error.response.data?.error || `API request failed (${error.response.status}).`;
  }
  return error.request ? "Could not reach the API." : error.message;
}

export default api;
