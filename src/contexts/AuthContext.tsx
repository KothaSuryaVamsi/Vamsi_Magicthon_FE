import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { getMe, logoutUser } from "../utils/api";
import { getAuthCookie } from "../utils/cookies";

interface AuthState {
  user: { id: number; username: string } | null;
  loading: boolean;
}

interface AuthContextType extends AuthState {
  setUser: (user: { id: number; username: string } | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: number; username: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthCookie();
    if (!token) { setLoading(false); return; }
    getMe().then(setUser).catch(() => {
      logoutUser();
    }).finally(() => setLoading(false));
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
