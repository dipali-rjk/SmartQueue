import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export const socket = io(SOCKET_URL, {
  autoConnect: true,
  auth: {
    token: localStorage.getItem("sq_token") || "",
  },
});

export const reconnectSocketWithToken = (token) => {
  socket.auth = { token: token || "" };
  if (socket.connected) {
    socket.disconnect();
  }
  socket.connect();
};
