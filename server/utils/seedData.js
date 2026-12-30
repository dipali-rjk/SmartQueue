import User from "../models/User.js";
import Service from "../models/Service.js";
import Appointment from "../models/Appointment.js";
import Token from "../models/Token.js";
import { generateAtomicToken } from "./tokenGenerator.js";
import { getLocalDateString, toMinutes } from "./dateUtils.js";

export const seedInitialData = async () => {
  const userCount = await User.countDocuments();
  const serviceCount = await Service.countDocuments();

  if (userCount > 0 && serviceCount > 0) {
    return;
  }

  console.log("Seeding initial SmartQueue demo data...");

  let services = await Service.find();
  if (services.length === 0) {
    services = await Service.insertMany([
      {
        name: "General Consultation",
        category: "Healthcare",
        description: "Primary health checkup, fever, and general physician consultation.",
        providerName: "Dr. Ananya Sharma",
        centerName: "City Care Clinic - Wing A",
        prefix: "A",
        avgDurationMinutes: 15,
        workingHours: { start: "09:00", end: "17:00" },
        maxDailyTokens: 60,
      },
      {
        name: "Cardiology Specialist",
        category: "Healthcare",
        description: "Heart health evaluation, ECG review, and blood pressure management.",
        providerName: "Dr. Vikram Mehta",
        centerName: "City Care Clinic - Heart Wing",
        prefix: "C",
        avgDurationMinutes: 20,
        workingHours: { start: "10:00", end: "16:00" },
        maxDailyTokens: 40,
      },
      {
        name: "Dental & Oral Care",
        category: "Dental",
        description: "Dental checkup, scaling, cavity care, and orthodontic advice.",
        providerName: "Dr. Priya Nair",
        centerName: "Smile Hub - Floor 2",
        prefix: "D",
        avgDurationMinutes: 20,
        workingHours: { start: "09:30", end: "17:30" },
        maxDailyTokens: 45,
      },
      {
        name: "Lab Diagnostics & Blood Test",
        category: "Diagnostics",
        description: "Fast sample collection, CBC, thyroid, and routine lab panels.",
        providerName: "Metro Diagnostics Desk",
        centerName: "Ground Floor Lab",
        prefix: "L",
        avgDurationMinutes: 10,
        workingHours: { start: "08:00", end: "14:00" },
        maxDailyTokens: 80,
      },
    ]);
  }

  if (userCount === 0) {
    const admin = await User.create({
      name: "System Admin",
      email: "admin@smartqueue.com",
      password: process.env.SEED_PASSWORD || "password123",
      phone: "+91 98765 00001",
      role: "admin",
    });

    const staff = await User.create({
      name: "Dr. Ananya Desk (Staff)",
      email: "staff@smartqueue.com",
      password: process.env.SEED_PASSWORD || "password123",
      phone: "+91 98765 00002",
      role: "staff",
      assignedService: services[0]._id,
    });

    const patient1 = await User.create({
      name: "Rahul Verma",
      email: "user@smartqueue.com",
      password: process.env.SEED_PASSWORD || "password123",
      phone: "+91 98765 00003",
      role: "user",
    });

    const patient2 = await User.create({
      name: "Sneha Patel",
      email: "sneha@smartqueue.com",
      password: process.env.SEED_PASSWORD || "password123",
      phone: "+91 98765 00004",
      role: "user",
    });

    // Create 2 sample appointments + tokens for today so live queue looks alive immediately
    const today = getLocalDateString();
    const sampleBookings = [
      { user: patient2, slot: "09:00", status: "Serving" },
      { user: patient1, slot: "09:15", status: "Waiting" },
    ];

    for (let i = 0; i < sampleBookings.length; i++) {
      const b = sampleBookings[i];
      const appt = await Appointment.create({
        userId: b.user._id,
        serviceId: services[0]._id,
        date: today,
        timeSlot: b.slot,
        notes: "Routine checkup",
        status: b.status === "Serving" ? "CheckedIn" : "Booked",
        qrCodeData: `SQ-DEMO-${100 + i}`,
      });
      const { tokenNumber, sequenceNumber } = await generateAtomicToken(
        services[0]._id,
        services[0].prefix,
        today
      );
      const token = await Token.create({
        tokenNumber,
        sequenceNumber,
        slotMinutes: toMinutes(b.slot),
        userId: b.user._id,
        serviceId: services[0]._id,
        appointmentId: appt._id,
        date: today,
        status: b.status,
        calledAt: b.status === "Serving" ? new Date() : null,
        servedBy: b.status === "Serving" ? staff._id : null,
      });
      appt.tokenId = token._id;
      await appt.save();
    }

    console.log(
      `Seeded Admin (${admin.email}), Staff (${staff.email}), User (${patient1.email})`
    );
  }
};
