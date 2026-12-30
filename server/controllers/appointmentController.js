import crypto from "crypto";
import Appointment from "../models/Appointment.js";
import Service from "../models/Service.js";
import Token from "../models/Token.js";
import { generateAtomicToken } from "../utils/tokenGenerator.js";
import { notifyUser } from "../utils/emailService.js";
import { emitQueueUpdate } from "../socket/socketHandler.js";
import {
  generateServiceSlots,
  getLocalDateString,
  toMinutes,
} from "../utils/dateUtils.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const validateBookingDateAndSlot = (service, date, timeSlot) => {
  if (!DATE_REGEX.test(date)) {
    return "Invalid date format (expected YYYY-MM-DD)";
  }
  const today = getLocalDateString();
  if (date < today) {
    return "Cannot book or reschedule to a past date";
  }
  const validSlots = generateServiceSlots(service);
  if (!validSlots.includes(timeSlot)) {
    return `Invalid time slot '${timeSlot}'. Please choose an available slot within working hours.`;
  }
  return null;
};

export const getAvailableSlots = async (req, res) => {
  try {
    const { serviceId, date } = req.query;
    if (!serviceId || !date) {
      return res.status(400).json({
        success: false,
        message: "serviceId and date are required",
      });
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    const allSlots = generateServiceSlots(service);
    const booked = await Appointment.find({
      serviceId,
      date,
      status: { $ne: "Cancelled" },
    }).select("timeSlot");

    const bookedSet = new Set(booked.map((b) => b.timeSlot));
    const slots = allSlots.map((time) => ({
      time,
      available: !bookedSet.has(time),
    }));

    res.json({ success: true, slots });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const bookAppointment = async (req, res) => {
  try {
    const { serviceId, date, timeSlot, notes } = req.body;
    if (!serviceId || !date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: "serviceId, date, and timeSlot are required",
      });
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({
        success: false,
        message: "Service not found or currently unavailable",
      });
    }

    const validationError = validateBookingDateAndSlot(service, date, timeSlot);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    // Prevent duplicate booking for same user + service + date
    const duplicateUserBooking = await Appointment.findOne({
      userId: req.user._id,
      serviceId,
      date,
      status: { $in: ["Booked", "CheckedIn"] },
    });
    if (duplicateUserBooking) {
      return res.status(400).json({
        success: false,
        message: "You already have an active appointment for this service on this date",
      });
    }

    // Check daily capacity
    const dailyCount = await Token.countDocuments({
      serviceId,
      date,
      status: { $ne: "Cancelled" },
    });
    if (dailyCount >= service.maxDailyTokens) {
      return res.status(400).json({
        success: false,
        message: "Daily token limit reached for this service",
      });
    }

    const qrCodeData = `SQ-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

    // Atomic slot reservation enforced by partial unique index on (serviceId, date, timeSlot)
    let appointment;
    try {
      appointment = await Appointment.create({
        userId: req.user._id,
        serviceId,
        date,
        timeSlot,
        notes: notes || "",
        status: "Booked",
        qrCodeData,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({
          success: false,
          message: "Selected time slot is already booked",
        });
      }
      throw err;
    }

    const { tokenNumber, sequenceNumber } = await generateAtomicToken(
      service._id,
      service.prefix || "A",
      date
    );

    const token = await Token.create({
      tokenNumber,
      sequenceNumber,
      slotMinutes: toMinutes(timeSlot),
      userId: req.user._id,
      serviceId: service._id,
      appointmentId: appointment._id,
      date,
      status: "Waiting",
    });

    appointment.tokenId = token._id;
    await appointment.save();

    await notifyUser({
      user: req.user,
      title: "Appointment Confirmed",
      message: `Your appointment for ${service.name} (${service.providerName}) on ${date} at ${timeSlot} is confirmed. Token: ${tokenNumber}.`,
      type: "confirmation",
      emailSubject: `SmartQueue Confirmation - Token ${tokenNumber}`,
    });

    emitQueueUpdate(service._id.toString(), date, {
      event: "token:created",
      tokenNumber,
    });

    const populated = await Appointment.findById(appointment._id)
      .populate("serviceId")
      .populate("tokenId");

    res.status(201).json({
      success: true,
      appointment: populated,
      token,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({ userId: req.user._id })
      .populate("serviceId")
      .populate("tokenId")
      .sort({ date: -1, timeSlot: -1 });

    res.json({ success: true, appointments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const rescheduleAppointment = async (req, res) => {
  try {
    const { date, timeSlot } = req.body;
    const appointment = await Appointment.findById(req.params.id).populate(
      "serviceId"
    );

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    if (
      appointment.userId.toString() !== req.user._id.toString() &&
      req.user.role === "user"
    ) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    if (appointment.status === "Cancelled" || appointment.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "Cannot reschedule a completed or cancelled appointment",
      });
    }

    const validationError = validateBookingDateAndSlot(
      appointment.serviceId,
      date,
      timeSlot
    );
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const oldDate = appointment.date;
    appointment.date = date;
    appointment.timeSlot = timeSlot;

    try {
      await appointment.save();
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({
          success: false,
          message: "Selected time slot is already booked",
        });
      }
      throw err;
    }

    if (oldDate !== date && appointment.tokenId) {
      await Token.findByIdAndUpdate(appointment.tokenId, { status: "Cancelled" });
      const { tokenNumber, sequenceNumber } = await generateAtomicToken(
        appointment.serviceId._id,
        appointment.serviceId.prefix || "A",
        date
      );
      const newToken = await Token.create({
        tokenNumber,
        sequenceNumber,
        slotMinutes: toMinutes(timeSlot),
        userId: appointment.userId,
        serviceId: appointment.serviceId._id,
        appointmentId: appointment._id,
        date,
        status: "Waiting",
      });
      appointment.tokenId = newToken._id;
      await appointment.save();
    } else if (appointment.tokenId) {
      await Token.findByIdAndUpdate(appointment.tokenId, {
        slotMinutes: toMinutes(timeSlot),
      });
    }

    await notifyUser({
      user: req.user,
      title: "Appointment Rescheduled",
      message: `Your appointment for ${appointment.serviceId.name} has been rescheduled to ${date} at ${timeSlot}.`,
      type: "reschedule",
      emailSubject: "SmartQueue Appointment Rescheduled",
    });

    emitQueueUpdate(appointment.serviceId._id.toString(), oldDate, {
      event: "appointment:rescheduled",
    });
    emitQueueUpdate(appointment.serviceId._id.toString(), date, {
      event: "appointment:rescheduled",
    });

    const updated = await Appointment.findById(appointment._id)
      .populate("serviceId")
      .populate("tokenId");

    res.json({ success: true, appointment: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate("serviceId")
      .populate("userId");

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    if (
      appointment.userId._id.toString() !== req.user._id.toString() &&
      req.user.role === "user"
    ) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }
    if (["Completed", "Cancelled"].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment that is already ${appointment.status}`,
      });
    }

    appointment.status = "Cancelled";
    await appointment.save();

    if (appointment.tokenId) {
      await Token.findByIdAndUpdate(appointment.tokenId, { status: "Cancelled" });
    }

    await notifyUser({
      user: appointment.userId,
      title: "Appointment Cancelled",
      message: `Your appointment for ${appointment.serviceId.name} on ${appointment.date} at ${appointment.timeSlot} has been cancelled.`,
      type: "cancellation",
      emailSubject: "SmartQueue Appointment Cancelled",
    });

    emitQueueUpdate(appointment.serviceId._id.toString(), appointment.date, {
      event: "appointment:cancelled",
    });

    res.json({ success: true, message: "Appointment cancelled" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyQRCheckIn = async (req, res) => {
  try {
    const { qrCodeData } = req.body;
    if (!qrCodeData) {
      return res.status(400).json({ success: false, message: "QR code is required" });
    }

    const appointment = await Appointment.findOne({ qrCodeData: qrCodeData.trim() })
      .populate("userId", "name email phone")
      .populate("serviceId", "name providerName centerName")
      .populate("tokenId");

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Invalid QR code" });
    }

    if (appointment.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "This appointment was cancelled",
      });
    }

    if (appointment.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "This appointment is already completed",
      });
    }

    appointment.status = "CheckedIn";
    await appointment.save();

    emitQueueUpdate(appointment.serviceId._id.toString(), appointment.date, {
      event: "appointment:checkedin",
    });

    res.json({
      success: true,
      message: `Checked in ${appointment.userId.name} (Token ${appointment.tokenId?.tokenNumber})`,
      appointment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
