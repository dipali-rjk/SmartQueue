import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Calendar, CheckCircle2, Clock, Printer, Stethoscope } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import api from "../services/api";
import { getLocalDateString } from "../utils/dateUtils";

export default function BookAppointment() {
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState(
    searchParams.get("serviceId") || ""
  );
  const [date, setDate] = useState(getLocalDateString());
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookedResult, setBookedResult] = useState(null);

  useEffect(() => {
    api.get("/services").then((res) => {
      const list = res.data.services || [];
      setServices(list);
      if (!selectedService && list.length > 0) {
        setSelectedService(list[0]._id);
      }
    });
  }, [selectedService]);

  useEffect(() => {
    if (!selectedService || !date) return;
    let active = true;
    api
      .get(`/appointments/slots?serviceId=${selectedService}&date=${date}`)
      .then((res) => {
        if (active) {
          setSlots(res.data.slots || []);
          setSelectedSlot("");
        }
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [selectedService, date]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      setError("Please select an available time slot");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/appointments", {
        serviceId: selectedService,
        date,
        timeSlot: selectedSlot,
        notes,
      });
      setBookedResult(data.appointment);
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (bookedResult) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Appointment Confirmed!
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your atomic queue token has been generated.
          </p>

          <div className="mt-6 rounded-2xl bg-indigo-50 p-6 border border-indigo-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Your Token Number
            </p>
            <p className="mt-1 text-5xl font-extrabold text-indigo-700">
              {bookedResult.tokenId?.tokenNumber}
            </p>
            <p className="mt-2 text-sm font-medium text-slate-700">
              {bookedResult.serviceId?.name} &bull; {bookedResult.serviceId?.providerName}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {bookedResult.date} at {bookedResult.timeSlot}
            </p>
          </div>

          <div className="mt-6 flex flex-col items-center">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <QRCodeSVG value={bookedResult.qrCodeData} size={148} />
            </div>
            <p className="mt-2 text-xs font-mono text-slate-500">
              {bookedResult.qrCodeData}
            </p>
            <p className="text-[11px] text-slate-400">
              Show this QR code at the reception desk for instant check-in
            </p>
          </div>

          <div className="no-print mt-8 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" /> Print / Save Receipt
            </button>
            <Link
              to={`/queue?serviceId=${bookedResult.serviceId?._id}`}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              Track Live Queue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Book an Appointment
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select a service, choose an available time slot, and receive your token instantly.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleBook}
        className="space-y-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm"
      >
        {/* Step 1: Service */}
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
            <Stethoscope className="h-4 w-4 text-indigo-600" />
            1. Select Doctor / Service
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {services.map((s) => (
              <button
                type="button"
                key={s._id}
                onClick={() => setSelectedService(s._id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  selectedService === s._id
                    ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{s.name}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {s.prefix}
                  </span>
                </div>
                <p className="mt-1 text-xs text-indigo-600 font-medium">
                  {s.providerName}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {s.centerName} &bull; {s.avgDurationMinutes} min/slot
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Date & Time Slot */}
        <div className="grid gap-6 sm:grid-cols-3">
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-2">
              <Calendar className="h-4 w-4 text-indigo-600" />
              2. Select Date
            </label>
            <input
              type="date"
              required
              min={getLocalDateString()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-2">
              <Clock className="h-4 w-4 text-indigo-600" />
              3. Available Time Slots
            </label>
            {loadingSlots ? (
              <p className="text-sm text-slate-500 py-3">Loading slots...</p>
            ) : slots.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">No slots configured.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-1">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSelectedSlot(slot.time)}
                    className={`rounded-xl py-2 text-xs font-semibold transition ${
                      !slot.available
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed line-through"
                        : selectedSlot === slot.time
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "border border-slate-200 text-slate-700 hover:border-indigo-400"
                    }`}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-bold text-slate-900 mb-2">
            Reason / Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Briefly describe your visit or symptoms..."
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !selectedSlot}
          className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-md hover:bg-indigo-700 disabled:opacity-50 transition"
        >
          {submitting
            ? "Generating Token & Confirming..."
            : "Confirm Appointment & Generate Token"}
        </button>
      </form>
    </div>
  );
}
