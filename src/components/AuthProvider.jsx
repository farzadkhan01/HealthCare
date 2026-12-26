"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, ApiError } from "@/lib/api";

const AuthContext = createContext(null);
const SESSION_HINT_KEY = "hc_has_session";

function setSessionHint(active) {
  if (typeof window === "undefined") return;
  try {
    if (active) {
      window.localStorage.setItem(SESSION_HINT_KEY, "1");
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage errors (private browsing, etc.)
  }
}

function hasSessionHint() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.get("/api/me");
      const nextUser = data?.user ?? null;
      setUser(nextUser);
      setSessionHint(Boolean(nextUser));
      return nextUser;
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 401 || err.status === 404)
      ) {
        setUser(null);
        setSessionHint(false);
        return null;
      }
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasSessionHint()) {
      setUser(null);
      setLoading(false);
      return;
    }
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const data = await api.post("/api/login", credentials);
    const nextUser = data?.user ?? null;
    setUser(nextUser);
    setSessionHint(Boolean(nextUser));
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    return api.post("/api/register", payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/api/logout");
    } finally {
      setUser(null);
      setSessionHint(false);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
