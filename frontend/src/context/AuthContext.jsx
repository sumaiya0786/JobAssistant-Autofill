import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { clearApiCache, apiError } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const retrySession = useCallback(() => {
    setSessionError("");
    setReady(false);
    setAttempt(n => n + 1);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("ja_token");
    const controller = new AbortController();
    if (!token) {
      setUser(false);
      setSessionError("");
      setReady(true);
      return;
    }
    api.get("/auth/me", { signal: controller.signal, timeout: 60000 })
      .then(res => {
        if (!controller.signal.aborted && token === localStorage.getItem("ja_token")) setUser(res.data.user);
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.response?.status === 401) setUser(false);
        else if (token === localStorage.getItem("ja_token")) setSessionError(apiError(err));
      })
      .finally(() => { if (!controller.signal.aborted) setReady(true); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const expired = () => {
      setUser(false);
      setSessionError("");
      setReady(true);
    };
    const sync = e => {
      if (e.key === "ja_token") {
        clearApiCache();
        retrySession();
      }
    };
    window.addEventListener("jobassist:session-expired", expired);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("jobassist:session-expired", expired);
      window.removeEventListener("storage", sync);
    };
  }, [retrySession]);

  const login = (token, u) => {
    clearApiCache();
    localStorage.setItem("ja_token", token);
    setSessionError("");
    setUser(u);
    setReady(true);
  };
  const logout = () => {
    localStorage.removeItem("ja_token");
    clearApiCache();
    setSessionError("");
    setUser(false);
  };

  return <AuthContext.Provider value={{ user, setUser, ready, login, logout, sessionError, retrySession }}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
