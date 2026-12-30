import express from "express";
import {
  getAvailableSlots,
  bookAppointment,
  getMyAppointments,
  rescheduleAppointment,
  cancelAppointment,
  verifyQRCheckIn,
} from "../controllers/appointmentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/slots", getAvailableSlots);
router.post("/", protect, bookAppointment);
router.get("/my", protect, getMyAppointments);
router.put("/:id/reschedule", protect, rescheduleAppointment);
router.put("/:id/cancel", protect, cancelAppointment);
router.post("/verify-qr", protect, authorize("staff", "admin"), verifyQRCheckIn);

export default router;
