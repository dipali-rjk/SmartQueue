import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let ioInstance = null;

export const initSocket = (httpServer, clientUrl) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (
          !origin ||
          origin === (clientUrl || "http://localhost:5173") ||
          origin.endsWith(".onrender.com") ||
          (process.env.NODE_ENV === "development" &&
            /^http:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(origin))
        ) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by Socket CORS"));
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  // Verify JWT on handshake when provided so private user rooms cannot be spoofed
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.id;
      } catch {
        socket.userId = null;
      }
    }
    next();
  });

  ioInstance.on("connection", (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    socket.on("join:user", () => {
      if (socket.userId) {
        socket.join(`user:${socket.userId}`);
      }
    });

    socket.on("join:queue", ({ serviceId, date }) => {
      if (serviceId && date) {
        socket.join(`queue:${serviceId}:${date}`);
      }
    });

    socket.on("leave:queue", ({ serviceId, date }) => {
      if (serviceId && date) {
        socket.leave(`queue:${serviceId}:${date}`);
      }
    });
  });

  return ioInstance;
};

export const getIO = () => ioInstance;

export const emitQueueUpdate = (serviceId, date, payload) => {
  if (!ioInstance) return;
  ioInstance.to(`queue:${serviceId}:${date}`).emit("queue:updated", payload);
  ioInstance.emit("queue:global-updated", { serviceId, date, ...payload });
};

export const emitUserNotification = (userId, notification) => {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit("notification:new", notification);
};
