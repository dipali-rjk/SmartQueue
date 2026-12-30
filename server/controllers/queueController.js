import Token from "../models/Token.js";
import Service from "../models/Service.js";
import Appointment from "../models/Appointment.js";
import { notifyUser } from "../utils/emailService.js";
import { emitQueueUpdate } from "../socket/socketHandler.js";
import { generateAtomicToken } from "../utils/tokenGenerator.js";
import { getLocalDateString, getLocalTimeMinutes } from "../utils/dateUtils.js";

const sanitizePublicToken = (t) => {
  if (!t) return null;
  return {
    _id: t._id,
    tokenNumber: t.tokenNumber,
    status: t.status,
    appointmentId: t.appointmentId
      ? { timeSlot: t.appointmentId.timeSlot }
      : null,
  };
};

const buildQueueSnapshot = async (serviceId, date, currentUser = null) => {
  const service = await Service.findById(serviceId);
  if (!service) return null;

  const tokens = await Token.find({ serviceId, date })
    .populate("userId", "name email phone")
    .populate("appointmentId", "timeSlot status qrCodeData")
    .sort({ slotMinutes: 1, sequenceNumber: 1 });

  const currentServing = tokens.find((t) => t.status === "Serving") || null;
  const waitingList = tokens.filter((t) => t.status === "Waiting");
  const completedList = tokens.filter((t) => t.status === "Completed");
  const skippedList = tokens.filter((t) => t.status === "Skipped");

  const avgMins = service.avgDurationMinutes || 15;
  let myPosition = null;
  if (currentUser?._id) {
    const myActiveToken = tokens.find(
      (t) =>
        t.userId?._id?.toString() === currentUser._id.toString() &&
        ["Waiting", "Serving"].includes(t.status)
    );
    if (myActiveToken) {
      const myIdx = waitingList.findIndex(
        (t) => t._id.toString() === myActiveToken._id.toString()
      );
      const ahead = myActiveToken.status === "Serving" ? 0 : Math.max(0, myIdx);
      myPosition = {
        token: sanitizePublicToken(myActiveToken),
        peopleAhead:
          myActiveToken.status === "Serving"
            ? 0
            : ahead + (currentServing ? 1 : 0),
        estimatedWaitMinutes:
          myActiveToken.status === "Serving"
            ? 0
            : (ahead + (currentServing ? 1 : 0)) * avgMins,
      };
    }
  }

  const isPrivileged = ["staff", "admin"].includes(currentUser?.role);

  return {
    service,
    date,
    currentServing: isPrivileged
      ? currentServing
      : sanitizePublicToken(currentServing),
    waitingList: isPrivileged
      ? waitingList
      : waitingList.map(sanitizePublicToken),
    completedCount: completedList.length,
    skippedCount: skippedList.length,
    totalTokens: tokens.length,
    avgDurationMinutes: avgMins,
    myPosition,
  };
};

export const getLiveQueue = async (req, res) => {
  try {
    const { serviceId, date } = req.query;
    const targetDate = date || getLocalDateString();

    if (!serviceId) {
      return res.status(400).json({
        success: false,
        message: "serviceId is required",
      });
    }

    const snapshot = await buildQueueSnapshot(
      serviceId,
      targetDate,
      req.user || null
    );
    if (!snapshot) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    res.json({ success: true, ...snapshot });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const callNextToken = async (req, res) => {
  try {
    const { serviceId, date } = req.body;
    const targetDate = date || getLocalDateString();

    if (!serviceId) {
      return res.status(400).json({ success: false, message: "serviceId is required" });
    }

    // Atomically complete currently serving token if any
    const previousServing = await Token.findOneAndUpdate(
      { serviceId, date: targetDate, status: "Serving" },
      { $set: { status: "Completed", completedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (previousServing?.appointmentId) {
      await Appointment.findByIdAndUpdate(previousServing.appointmentId, {
        status: "Completed",
      });
    }

    // Atomically claim the next waiting token ordered by slot time then sequenceNumber
    const nextToken = await Token.findOneAndUpdate(
      { serviceId, date: targetDate, status: "Waiting" },
      {
        $set: {
          status: "Serving",
          calledAt: new Date(),
          servedBy: req.user._id,
        },
      },
      {
        sort: { slotMinutes: 1, sequenceNumber: 1 },
        returnDocument: "after",
      }
    )
      .populate("userId")
      .populate("serviceId");

    if (!nextToken) {
      emitQueueUpdate(serviceId, targetDate, { event: "queue:empty" });
      return res.json({
        success: true,
        message: "No waiting tokens left in queue",
        currentServing: null,
      });
    }

    // Notify called user (if registered)
    if (nextToken.userId) {
      await notifyUser({
        user: nextToken.userId,
        title: `Token ${nextToken.tokenNumber} - It's Your Turn!`,
        message: `Please proceed to ${nextToken.serviceId.name} (${nextToken.serviceId.providerName}) at ${nextToken.serviceId.centerName}.`,
        type: "turn",
        emailSubject: `SmartQueue Alert: Token ${nextToken.tokenNumber} is Now Serving`,
      });
    }

    // Also notify the person right behind them
    const upNext = await Token.findOne({
      serviceId,
      date: targetDate,
      status: "Waiting",
    })
      .sort({ slotMinutes: 1, sequenceNumber: 1 })
      .populate("userId")
      .populate("serviceId");

    if (upNext && upNext.userId) {
      await notifyUser({
        user: upNext.userId,
        title: `Token ${upNext.tokenNumber} - You Are Next!`,
        message: `Get ready! You are next in line for ${upNext.serviceId.name}.`,
        type: "turn",
      });
    }

    emitQueueUpdate(serviceId, targetDate, {
      event: "token:serving",
      tokenNumber: nextToken.tokenNumber,
      serviceName: nextToken.serviceId.name,
      providerName: nextToken.serviceId.providerName,
    });

    res.json({
      success: true,
      message: `Now serving token ${nextToken.tokenNumber}`,
      currentServing: nextToken,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTokenStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ["Waiting", "Serving", "Completed", "Skipped", "Cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid token status" });
    }

    const token = await Token.findById(req.params.id)
      .populate("userId")
      .populate("serviceId");
    if (!token) {
      return res.status(404).json({ success: false, message: "Token not found" });
    }

    token.status = status;
    if (status === "Serving") {
      token.calledAt = new Date();
      token.servedBy = req.user._id;
    }
    if (status === "Completed") {
      token.completedAt = new Date();
      if (token.appointmentId) {
        await Appointment.findByIdAndUpdate(token.appointmentId, { status: "Completed" });
      }
    }
    if (status === "Cancelled" && token.appointmentId) {
      await Appointment.findByIdAndUpdate(token.appointmentId, { status: "Cancelled" });
    }

    await token.save();

    if (status === "Serving" && token.userId) {
      await notifyUser({
        user: token.userId,
        title: `Token ${token.tokenNumber} - It's Your Turn!`,
        message: `Please proceed to ${token.serviceId.name} (${token.serviceId.providerName}).`,
        type: "turn",
        emailSubject: `SmartQueue Alert: Token ${token.tokenNumber} is Now Serving`,
      });
    }

    emitQueueUpdate(token.serviceId._id.toString(), token.date, {
      event: "token:status-changed",
      tokenNumber: token.tokenNumber,
      status,
      serviceName: token.serviceId.name,
      providerName: token.serviceId.providerName,
    });

    res.json({ success: true, token });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createWalkInToken = async (req, res) => {
  try {
    const { serviceId, guestName, guestPhone, date } = req.body;
    const targetDate = date || getLocalDateString();

    if (!serviceId || !guestName) {
      return res.status(400).json({
        success: false,
        message: "serviceId and guestName are required",
      });
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({
        success: false,
        message: "Service not found or inactive",
      });
    }

    const { tokenNumber, sequenceNumber } = await generateAtomicToken(
      service._id,
      service.prefix || "A",
      targetDate
    );

    const token = await Token.create({
      tokenNumber,
      sequenceNumber,
      slotMinutes: getLocalTimeMinutes(),
      guestName: guestName.trim(),
      guestPhone: (guestPhone || "").trim(),
      serviceId: service._id,
      date: targetDate,
      status: "Waiting",
    });

    emitQueueUpdate(service._id.toString(), targetDate, {
      event: "token:walkin-created",
      tokenNumber,
    });

    res.status(201).json({
      success: true,
      message: `Walk-in Token ${tokenNumber} generated for ${guestName}`,
      token,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
