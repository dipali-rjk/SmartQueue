import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, Printer, QrCode, RefreshCw, XCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import api from "../services/api";
import { getLocalDateString } from "../utils/dateUtils";

const STATUS_BADGE = {
  Booked: "bg-indigo-50 text-indigo-700 border-indigo-200",
  CheckedIn: "bg-cyan-50 text-cyan-700 border-cyan-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function UserDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qrModal, setQrModal] = useState(null);
  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [newSlot, setNewSlot] = useState("");
  const [slots, setSlots] = useState([]);

  const fetchMyAppointments = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/appointments/my");
      setAppointments(data.appointments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get("/appointments/my")
      .then(({ data }) => {
        if (active) setAppointments(data.appointments || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!rescheduleModal || !newDate) return;
    api
      .get(
        `/appointments/slots?serviceId=${rescheduleModal.serviceId._id}&date=${newDate}`
      )
      .then((res) => setSlots(res.data.slots || []));
  }, [rescheduleModal, newDate]);

  const handleCancel = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) return;
    await api.put(`/appointments/${id}/cancel`);
    fetchMyAppointments();
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    await api.put(`/appointments/${rescheduleModal._id}/reschedule`, {
      date: newDate,
      timeSlot: newSlot,
    });
    setRescheduleModal(null);
    fetchMyAppointments();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            My Appointments & Tokens
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View your active tokens, download QR receipts, or reschedule.
          </p>
        </div>
        <Link
          to="/book"
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 transition"
        >
          + New Appointment
        </Link>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading appointments...</div>
      ) : appointments.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-600">You have no appointments yet.</p>
          <Link
            to="/book"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            Book Your First Appointment
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {appointments.map((appt) => (
            <div
              key={appt._id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE[appt.status] || "bg-slate-100"
                      }`}
                    >
                      {appt.status}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                      {appt.serviceId?.name}
                    </h3>
                    <p className="text-xs font-medium text-indigo-600">
                      {appt.serviceId?.providerName} &bull; {appt.serviceId?.centerName}
                    </p>
                  </div>
                  {appt.tokenId && (
                    <div className="rounded-2xl bg-indigo-50 px-4 py-2 text-center border border-indigo-100">
                      <p className="text-[10px] font-bold uppercase text-indigo-500">
                        Token
                      </p>
                      <p className="text-2xl font-extrabold text-indigo-700">
                        {appt.tokenId.tokenNumber}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500">
                        {appt.tokenId.status}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-400" /> {appt.date}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-400" /> {appt.timeSlot}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <button
                  onClick={() => setQrModal(appt)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <QrCode className="h-3.5 w-3.5" /> QR Receipt
                </button>
                <Link
                  to={`/queue?serviceId=${appt.serviceId?._id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Live Queue
                </Link>
                {["Booked", "CheckedIn"].includes(appt.status) && (
                  <>
                    <button
                      onClick={() => {
                        setRescheduleModal(appt);
                        setNewDate(appt.date);
                        setNewSlot("");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                    </button>
                    <button
                      onClick={() => handleCancel(appt._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QR Receipt Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">
              Appointment Receipt
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {qrModal.serviceId?.name} &bull; {qrModal.date} ({qrModal.timeSlot})
            </p>
            <p className="mt-3 text-3xl font-extrabold text-indigo-700">
              {qrModal.tokenId?.tokenNumber}
            </p>
            <div className="my-4 inline-block rounded-2xl border border-slate-200 p-4">
              <QRCodeSVG value={qrModal.qrCodeData} size={160} />
            </div>
            <p className="text-xs font-mono text-slate-500">{qrModal.qrCodeData}</p>
            <div className="no-print mt-5 flex justify-center gap-3">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                <Printer className="h-4 w-4" /> Print
              </button>
              <button
                onClick={() => setQrModal(null)}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleReschedule}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Reschedule Appointment
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Date
              </label>
              <input
                type="date"
                required
                min={getLocalDateString()}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select New Time Slot
              </label>
              <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto">
                {slots.map((s) => (
                  <button
                    type="button"
                    key={s.time}
                    disabled={!s.available}
                    onClick={() => setNewSlot(s.time)}
                    className={`rounded-lg py-1.5 text-xs font-semibold ${
                      !s.available
                        ? "bg-slate-100 text-slate-400 line-through"
                        : newSlot === s.time
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 text-slate-700"
                    }`}
                  >
                    {s.time}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newSlot}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
