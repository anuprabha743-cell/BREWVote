
import React, {
  useEffect,
  useState
} from "react";

import {
  getCurrentUser,
  loginUser,
  registerUser
} from "../services/api";
import AuthContext from "./AuthStore";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("brewvote-user")) || null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    () => localStorage.getItem("brewvote-token") || ""
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    getCurrentUser(token)
      .then((data) => {
        localStorage.setItem("brewvote-user", JSON.stringify(data.user));
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem("brewvote-token");
        localStorage.removeItem("brewvote-user");
        setToken("");
        setUser(null);
      });
  }, [token]);

  const saveSession = (data) => {
    localStorage.setItem("brewvote-token", data.token);
    localStorage.setItem("brewvote-user", JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
  };

  const login = async (email, password) => {
    const data = await loginUser({ email, password });
    saveSession(data);
    return data;
  };

  const register = async (name, email, password) => {
    const data = await registerUser({ name, email, password });
    saveSession(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("brewvote-token");
    localStorage.removeItem("brewvote-user");

    setToken("");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        isAuthenticated: Boolean(token && user)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
