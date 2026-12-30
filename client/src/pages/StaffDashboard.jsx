import { useCallback, useEffect, useState } from "react";
import { CheckCircle, Play, QrCode, SkipForward, UserPlus } from "lucide-react";
import api from "../services/api";
import { socket } from "../services/socket";
import { getLocalDateString } from "../utils/dateUtils";

export default function StaffDashboard() {
  const [services, setServices] = useState([]);
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(getLocalDateString());
  const [queue, setQueue] = useState(null);
  const [qrInput, setQrInput] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    api.get("/services").then((res) => {
      const list = res.data.services || [];
      setServices(list);
      if (list.length > 0) setServiceId(list[0]._id);
    });
  }, []);

  const fetchQueue = useCallback(async () => {
    if (!serviceId) return;
    const { data } = await api.get(
      `/queue/live?serviceId=${serviceId}&date=${date}`
    );
    setQueue(data);
  }, [serviceId, date]);

  useEffect(() => {
    if (!serviceId) return;
    let active = true;
    api
      .get(`/queue/live?serviceId=${serviceId}&date=${date}`)
      .then(({ data }) => {
        if (active) setQueue(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [serviceId, date]);

  useEffect(() => {
    if (!serviceId) return;
    socket.emit("join:queue", { serviceId, date });
    const handler = () => fetchQueue();
    socket.on("queue:updated", handler);
    return () => {
      socket.emit("leave:queue", { serviceId, date });
      socket.off("queue:updated", handler);
    };
  }, [serviceId, date, fetchQueue]);

  const callNext = async () => {
    const { data } = await api.post("/queue/next", { serviceId, date });
    setFeedback(data.message);
    fetchQueue();
  };

  const updateStatus = async (tokenId, status) => {
    await api.patch(`/queue/token/${tokenId}/status`, { status });
    setFeedback(`Token updated to ${status}`);
    fetchQueue();
  };

  const handleQrVerify = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/appointments/verify-qr", {
        qrCodeData: qrInput,
      });
      setFeedback(data.message);
      setQrInput("");
      fetchQueue();
    } catch (err) {
      setFeedback(err.response?.data?.message || "QR verification failed");
    }
  };

  const handleWalkIn = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/queue/walk-in", {
        serviceId,
        guestName: walkInName,
        guestPhone: walkInPhone,
        date,
      });
      setFeedback(data.message);
      setWalkInName("");
      setWalkInPhone("");
      fetchQueue();
    } catch (err) {
      setFeedback(err.response?.data?.message || "Walk-in token failed");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Staff Queue Desk
          </h1>
          <p className="text-sm text-slate-600">
            Call next tokens, manage waiting patients, and verify QR check-ins.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
          >
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} — {s.providerName}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
          />
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-800">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Current Serving Control */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Currently Serving
              </p>
              <p className="text-5xl font-extrabold text-indigo-700 mt-1">
                {queue?.currentServing?.tokenNumber || "None"}
              </p>
              {queue?.currentServing && (
                <p className="mt-1 text-sm font-medium text-slate-700">
                  {queue.currentServing.userId?.name ||
                    queue.currentServing.guestName ||
                    "Walk-in"}{" "}
                  {queue.currentServing.userId?.email
                    ? `(${queue.currentServing.userId.email})`
                    : queue.currentServing.guestPhone
                    ? `(${queue.currentServing.guestPhone})`
                    : ""}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={callNext}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-indigo-700 transition"
              >
                <Play className="h-4 w-4" /> Call Next Token
              </button>
              {queue?.currentServing && (
                <>
                  <button
                    onClick={() =>
                      updateStatus(queue.currentServing._id, "Completed")
                    }
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle className="h-4 w-4" /> Complete
                  </button>
                  <button
                    onClick={() =>
                      updateStatus(queue.currentServing._id, "Skipped")
                    }
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 px-4 py-3.5 text-sm font-bold text-white hover:bg-amber-600"
                  >
                    <SkipForward className="h-4 w-4" /> Skip
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Waiting Queue Table */}
          <h2 className="mt-6 mb-3 text-base font-bold text-slate-900">
            Waiting Queue ({queue?.waitingList?.length || 0})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2">Token</th>
                  <th className="py-2">Patient</th>
                  <th className="py-2">Slot</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queue?.waitingList?.map((t) => (
                  <tr key={t._id}>
                    <td className="py-3 font-extrabold text-indigo-700">
                      {t.tokenNumber}
                    </td>
                    <td className="py-3 font-medium text-slate-800">
                      {t.userId?.name || t.guestName || "Walk-in"}
                      {!t.userId && (
                        <span className="ml-2 rounded bg-cyan-50 px-1.5 py-0.5 text-[10px] font-bold text-cyan-700">
                          Walk-In
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-slate-500">
                      {t.appointmentId?.timeSlot || "Walk-in"}
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <button
                        onClick={() => updateStatus(t._id, "Serving")}
                        className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        Serve Now
                      </button>
                      <button
                        onClick={() => updateStatus(t._id, "Skipped")}
                        className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                      >
                        Skip
                      </button>
                    </td>
                  </tr>
                ))}
                {(!queue?.waitingList || queue.waitingList.length === 0) && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      No waiting tokens
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Walk-In & QR Check-In */}
        <div className="space-y-6 h-fit">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-emerald-600 font-bold">
              <UserPlus className="h-5 w-5" />
              <h2>Walk-In Token Desk</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Generate an instant queue token for walk-in patients at reception.
            </p>
            <form onSubmit={handleWalkIn} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                placeholder="Patient / Visitor Name"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="tel"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                placeholder="Phone Number (Optional)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                Issue Walk-In Token
              </button>
            </form>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-indigo-600 font-bold">
              <QrCode className="h-5 w-5" />
              <h2>QR Appointment Check-In</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Enter or scan the patient&apos;s QR code ID (e.g., SQ-DEMO-101) to mark them checked in.
            </p>
            <form onSubmit={handleQrVerify} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="SQ-XXXXXXXXXXXX"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                Verify & Check In
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
