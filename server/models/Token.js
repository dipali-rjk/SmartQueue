import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema(
  {
    tokenNumber: {
      type: String,
      required: true,
    },
    sequenceNumber: {
      type: Number,
      required: true,
    },
    slotMinutes: {
      type: Number,
      default: 0,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    guestName: {
      type: String,
      trim: true,
      default: "",
    },
    guestPhone: {
      type: String,
      trim: true,
      default: "",
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },
    date: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    status: {
      type: String,
      enum: ["Waiting", "Serving", "Completed", "Cancelled", "Skipped"],
      default: "Waiting",
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    servedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

tokenSchema.index({ serviceId: 1, date: 1, tokenNumber: 1 }, { unique: true });

export default mongoose.model("Token", tokenSchema);
