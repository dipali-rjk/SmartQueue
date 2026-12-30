import User from "../models/User.js";
import Service from "../models/Service.js";
import Appointment from "../models/Appointment.js";
import Token from "../models/Token.js";
import { getLocalDateString } from "../utils/dateUtils.js";

export const getDashboardStats = async (req, res) => {
  try {
    const today = getLocalDateString();

    const [
      totalUsers,
      totalServices,
      totalAppointments,
      todayAppointments,
      activeWaitingTokens,
      completedToday,
    ] = await Promise.all([
      User.countDocuments(),
      Service.countDocuments({ isActive: true }),
      Appointment.countDocuments(),
      Appointment.countDocuments({ date: today, status: { $ne: "Cancelled" } }),
      Token.countDocuments({ date: today, status: "Waiting" }),
      Token.countDocuments({ date: today, status: "Completed" }),
    ]);

    // Daily trend (last 7 days)
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(getLocalDateString(d));
    }

    const dailyAgg = await Appointment.aggregate([
      { $match: { date: { $in: dates } } },
      {
        $group: {
          _id: "$date",
          bookings: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
        },
      },
    ]);

    const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
    const dailyTrend = dates.map((d) => ({
      date: d.slice(5),
      bookings: dailyMap.get(d)?.bookings || 0,
      completed: dailyMap.get(d)?.completed || 0,
    }));

    // Service distribution
    const serviceAgg = await Token.aggregate([
      {
        $group: {
          _id: "$serviceId",
          totalTokens: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: "services",
          localField: "_id",
          foreignField: "_id",
          as: "service",
        },
      },
      { $unwind: "$service" },
      {
        $project: {
          name: "$service.name",
          totalTokens: 1,
          completed: 1,
        },
      },
    ]);

    // Staff performance
    const staffAgg = await Token.aggregate([
      { $match: { servedBy: { $ne: null }, status: "Completed" } },
      { $group: { _id: "$servedBy", servedCount: { $sum: 1 } } },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "staff",
        },
      },
      { $unwind: "$staff" },
      {
        $project: {
          name: "$staff.name",
          email: "$staff.email",
          servedCount: 1,
        },
      },
    ]);

    res.json({
      success: true,
      summary: {
        totalUsers,
        totalServices,
        totalAppointments,
        todayAppointments,
        activeWaitingTokens,
        completedToday,
      },
      dailyTrend,
      serviceStats: serviceAgg,
      staffPerformance: staffAgg,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .populate("assignedService", "name")
      .sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUserByAdmin = async (req, res) => {
  try {
    const { role, isActive, assignedService } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role, isActive, assignedService: assignedService || null },
      { returnDocument: "after" }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllAppointments = async (req, res) => {
  try {
    const filter = {};
    if (req.query.date) filter.date = req.query.date;
    if (req.query.serviceId) filter.serviceId = req.query.serviceId;
    if (req.query.status) filter.status = req.query.status;

    const appointments = await Appointment.find(filter)
      .populate("userId", "name email phone")
      .populate("serviceId", "name providerName prefix")
      .populate("tokenId", "tokenNumber status")
      .sort({ date: -1, timeSlot: 1 })
      .limit(200);

    res.json({ success: true, appointments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllTokens = async (req, res) => {
  try {
    const filter = {};
    if (req.query.date) filter.date = req.query.date;
    if (req.query.serviceId) filter.serviceId = req.query.serviceId;
    if (req.query.status) filter.status = req.query.status;

    const tokens = await Token.find(filter)
      .populate("userId", "name email")
      .populate("serviceId", "name providerName")
      .sort({ date: -1, sequenceNumber: 1 })
      .limit(200);

    res.json({ success: true, tokens });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
