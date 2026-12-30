import Counter from "../models/Counter.js";

/**
 * Generates an atomic, collision-free daily token number per service & date.
 * Example: service prefix "A", sequence 101 -> "A101".
 */
export const generateAtomicToken = async (serviceId, prefix, date) => {
  const key = `${serviceId}_${date}`;
  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { returnDocument: "after", upsert: true }
  );

  const sequenceNumber = 100 + counter.seq;
  const tokenNumber = `${prefix.toUpperCase()}${sequenceNumber}`;
  return {
    tokenNumber,
    sequenceNumber,
  };
};
