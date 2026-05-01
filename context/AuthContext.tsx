import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authAPI } from "../services/api";

interface User {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "employee";
  phone?: string;
  isActive?: boolean;
  tenantCompany?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { name: string; email: string; password: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (payload: { name?: string; phone?: string; avatar?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const storedToken = await AsyncStorage.getItem("token");
        const storedUser = await AsyncStorage.getItem("user");
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (_) { }
      setLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authAPI.login(email, password);
    await AsyncStorage.setItem("token", data.token);
    await AsyncStorage.setItem("user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const register = async (payload: { name: string; email: string; password: string; phone?: string }) => {
    const data = await authAPI.register(payload);
    // After registration, we might want to automatically log them in, 
    // but the current backend register only returns the user object, not a token.
    // So we'll just redirect to login or handle it accordingly.
    // For now, let's just complete the request.
    return data;
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem("token");
      await AsyncStorage.removeItem("user");
    } catch (e) {
      console.warn("AsyncStorage cleanup failed:", e);
    } finally {
      setToken(null);  // always runs
      setUser(null);   // always runs → triggers RootGuard → redirects to /login
    }
  };

  const refreshUser = async () => {
    const data = await authAPI.getMe();
    await AsyncStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  };

  const updateUser = async (payload: { name?: string; phone?: string; avatar?: string }) => {
    const data = await authAPI.updateProfile(payload);
    await AsyncStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
