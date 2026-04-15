import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react/custom-fetch";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface User {
  id: number;
  username: string;
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Token getter for API client:
// Checks admin token first (so admin API calls work when on /admin),
// then falls back to the regular user token.
// Admin token is stored under a different key so it never overwrites user token.
setAuthTokenGetter(() =>
  sessionStorage.getItem("admin_auth_token") ?? localStorage.getItem("auth_token")
);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Only tracks REGULAR USER token — never the admin token
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("auth_token"));
  const queryClient = useQueryClient();

  const { data: user, isLoading, isError } = useGetMe({
    query: {
      enabled: !!token,
      retry: false,
      queryKey: getGetMeQueryKey()
    }
  });

  useEffect(() => {
    if (isError) {
      logout();
    }
  }, [isError]);

  const login = (newToken: string, newUser: User) => {
    // Only for regular (non-admin) users
    localStorage.setItem("auth_token", newToken);
    setToken(newToken);
    queryClient.setQueryData(getGetMeQueryKey(), newUser);
  };

  const logout = () => {
    localStorage.removeItem("auth_token");
    sessionStorage.removeItem("admin_auth_token");
    setToken(null);
    queryClient.removeQueries({ queryKey: getGetMeQueryKey() });
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ user: user || null, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
