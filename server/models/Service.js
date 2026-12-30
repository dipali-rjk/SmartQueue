import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
    },
    category: {
      type: String,
      default: "Healthcare",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    providerName: {
      type: String,
      required: [true, "Provider/Doctor name is required"],
      trim: true,
    },
    centerName: {
      type: String,
      default: "Main Center",
      trim: true,
    },
    prefix: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      maxlength: 3,
      default: "A",
    },
    avgDurationMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 120,
    },
    workingHours: {
      start: { type: String, default: "09:00" },
      end: { type: String, default: "17:00" },
    },
    maxDailyTokens: {
      type: Number,
      default: 50,
      min: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Service", serviceSchema);
