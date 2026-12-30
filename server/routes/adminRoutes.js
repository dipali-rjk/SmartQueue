import express from "express";
import {
  getDashboardStats,
  getAllUsers,
  updateUserByAdmin,
  getAllAppointments,
  getAllTokens,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("admin"));
router.get("/stats", getDashboardStats);
router.get("/users", getAllUsers);
router.patch("/users/:id", updateUserByAdmin);
router.get("/appointments", getAllAppointments);
router.get("/tokens", getAllTokens);

export default router;
