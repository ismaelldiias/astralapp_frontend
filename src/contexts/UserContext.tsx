import React, { createContext, useContext, useState } from "react";

type AuthState = "loggedOut" | "needsProfileCompletion" | "loggedIn";
type UserRole = "user" | "astrologer" | "admin";

export type User = {
  user_id: string;
  email: string;
  role: UserRole;
  isProfileComplete: boolean;
  isActive?: boolean;          // padronize um nome só
  nickname?: string;
  groups?: string[];
  natal_chart_id?: string;
};

type UserContextType = {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  authState: AuthState;
  setAuthState: (state: AuthState) => void;
  login: (userData: User, isNewUser: boolean) => void;
  logout: () => void;
};

const UserContext = createContext<UserContextType>({} as UserContextType);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authState, setAuthState] = useState<AuthState>("loggedOut");

  const login = (userData: User, isNewUser: boolean) => {
    setUser(userData);

    if (isNewUser) {
      setAuthState("needsProfileCompletion");
    } else {
      setAuthState("loggedIn");
    }
  };

  const logout = () => {
    setUser(null);
    setAuthState("loggedOut");
  };

  return (
    <UserContext.Provider
      value={{
        user,
        setUser,
        authState,
        setAuthState,
        login,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}