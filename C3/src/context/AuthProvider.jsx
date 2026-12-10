import { useEffect, useState } from "react";
import api, { readSession, sessionExpiredEvent, sessionExpiry, writeSession } from "../services/api";
import { AuthContext } from "./authContext";

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  useEffect(() => {
    const expire = () => setSession(null);
    window.addEventListener(sessionExpiredEvent, expire);
    return () => window.removeEventListener(sessionExpiredEvent, expire);
  }, []);

  useEffect(() => {
    if (!session) return;
    const expiry = sessionExpiry(session.token);
    if (expiry === null) return;
    let timer;
    function checkExpiry() {
      const remaining = expiry - Date.now();
      if (remaining <= 0) {
        writeSession(null);
        window.dispatchEvent(new Event(sessionExpiredEvent));
      } else {
        timer = window.setTimeout(checkExpiry, Math.min(remaining, 2_147_483_647));
      }
    }
    checkExpiry();
    return () => window.clearTimeout(timer);
  }, [session]);

  async function login(credentials) {
    const { data } = await api.post("/auth/login", credentials);
    const nextSession = { token: data.token, user: data.user };
    writeSession(nextSession);
    setSession(nextSession);
  }

  function logout() {
    writeSession(null);
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
