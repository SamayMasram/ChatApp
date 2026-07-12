import { createContext, useContext, useState, useCallback } from 'react';
import { loginRequest, registerRequest } from '../api/api';
import { connectSocket, disconnectSocket } from '../socket/socket';

const AuthContext = createContext(null);

const STORAGE_KEY = 'chat-app-username';
const TOKEN_KEY = 'chat-app-token';
const TAGNAME_KEY = 'chat-app-tagname';

export function AuthProvider({ children }) {
  const [username, setUsername] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [tagname, setTagname] = useState(() => localStorage.getItem(TAGNAME_KEY));
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const login = useCallback(async (name, password) => {
    setError('');
    setIsLoggingIn(true);
    try {
      const data = await loginRequest(name, password);
      localStorage.setItem(STORAGE_KEY, data.username);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(TAGNAME_KEY, data.tagname);
      setUsername(data.username);
      setTagname(data.tagname);
      connectSocket(data.username);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const register = useCallback(async (name, password, tag) => {
    setError('');
    setIsLoggingIn(true);
    try {
      const data = await registerRequest(name, password, tag);
      localStorage.setItem(STORAGE_KEY, data.username);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(TAGNAME_KEY, data.tagname);
      setUsername(data.username);
      setTagname(data.tagname);
      connectSocket(data.username);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const logout = useCallback(() => {
    disconnectSocket();
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TAGNAME_KEY);
    setUsername(null);
    setTagname(null);
  }, []);

  // If we have a persisted username (e.g. after a refresh), reconnect
  // the socket immediately so presence/typing work without a re-login.
  const resumeSession = useCallback(() => {
    if (username) connectSocket(username);
  }, [username]);

  return (
    <AuthContext.Provider
      value={{ username, tagname, error, isLoggingIn, login, register, logout, resumeSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
