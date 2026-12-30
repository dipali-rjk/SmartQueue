import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    date: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    timeSlot: {
      type: String,
      required: true, // HH:mm
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["Booked", "CheckedIn", "Completed", "Cancelled"],
      default: "Booked",
    },
    qrCodeData: {
      type: String,
      required: true,
      unique: true,
    },
    tokenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Token",
      default: null,
    },
  },
  { timestamps: true }
);

appointmentSchema.index(
  { serviceId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["Booked", "CheckedIn", "Completed"] },
    },
  }
);

export default mongoose.model("Appointment", appointmentSchema);
