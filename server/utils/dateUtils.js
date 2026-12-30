/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST) timezone so midnight-to-5:30 AM IST
 * never shifts back to yesterday's UTC date.
 */
export const getLocalDateString = (date = new Date()) => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

export const getLocalTimeMinutes = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value || 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value || 0);
  return hour * 60 + minute;
};

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const toHHMM = (mins) => {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
};

export const generateServiceSlots = (service) => {
  const startMins = toMinutes(service.workingHours?.start || "09:00");
  const endMins = toMinutes(service.workingHours?.end || "17:00");
  const step = service.avgDurationMinutes || 15;
  const slots = [];
  for (let m = startMins; m + step <= endMins; m += step) {
    slots.push(toHHMM(m));
  }
  return slots;
};
