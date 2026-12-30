import express from "express";
import {
  getLiveQueue,
  callNextToken,
  updateTokenStatus,
  createWalkInToken,
} from "../controllers/queueController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// Optional auth so logged-in users also get their personal queue position
const optionalAuth = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith("Bearer ")) {
      const decoded = jwt.verify(auth.split(" ")[1], process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select("-password");
    }
  } catch {
    // Ignore invalid token on public live board
  }
  next();
};

router.get("/live", optionalAuth, getLiveQueue);
router.post("/next", protect, authorize("staff", "admin"), callNextToken);
router.post("/walk-in", protect, authorize("staff", "admin"), createWalkInToken);
router.patch(
  "/token/:id/status",
  protect,
  authorize("staff", "admin"),
  updateTokenStatus
);

export default router;
