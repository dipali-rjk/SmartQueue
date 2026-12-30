import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../services/api";
import { reconnectSocketWithToken, socket } from "../services/socket";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((title, message, type = "info") => {
    setToast({ title, message, type });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications");
      if (data.success) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("sq_token");
    if (!token) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    api
      .get("/auth/me")
      .then(async ({ data }) => {
        setUser(data.user);
        socket.emit("join:user", data.user._id);
        await fetchNotifications();
      })
      .catch(() => {
        localStorage.removeItem("sq_token");
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [fetchNotifications]);

  useEffect(() => {
    const handleNewNotification = (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
      showToast(notif.title, notif.message, notif.type);
    };

    socket.on("notification:new", handleNewNotification);
    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, [showToast]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("sq_token", data.token);
    reconnectSocketWithToken(data.token);
    setUser(data.user);
    await fetchNotifications();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem("sq_token", data.token);
    reconnectSocketWithToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("sq_token");
    reconnectSocketWithToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  const markNotificationRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        notifications,
        unreadCount,
        fetchNotifications,
        markNotificationRead,
        markAllRead,
        toast,
        showToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
