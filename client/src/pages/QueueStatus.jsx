import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Activity, Clock, Users } from "lucide-react";
import api from "../services/api";
import { socket } from "../services/socket";
import { getLocalDateString } from "../utils/dateUtils";

export default function QueueStatus() {
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [serviceId, setServiceId] = useState(searchParams.get("serviceId") || "");
  const [date, setDate] = useState(getLocalDateString());
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/services").then((res) => {
      const list = res.data.services || [];
      setServices(list);
      if (!serviceId && list.length > 0) {
        setServiceId(list[0]._id);
      }
    });
  }, [serviceId]);

  const fetchQueue = useCallback(async () => {
    if (!serviceId || !date) return;
    try {
      const { data } = await api.get(
        `/queue/live?serviceId=${serviceId}&date=${date}`
      );
      setQueueData(data);
    } catch {
      setQueueData(null);
    } finally {
      setLoading(false);
    }
  }, [serviceId, date]);

  useEffect(() => {
    if (!serviceId || !date) return;
    let active = true;
    api
      .get(`/queue/live?serviceId=${serviceId}&date=${date}`)
      .then(({ data }) => {
        if (active) setQueueData(data);
      })
      .catch(() => {
        if (active) setQueueData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [serviceId, date]);

  useEffect(() => {
    if (!serviceId || !date) return;
    socket.emit("join:queue", { serviceId, date });
    const onUpdate = () => fetchQueue();
    socket.on("queue:updated", onUpdate);
    return () => {
      socket.emit("leave:queue", { serviceId, date });
      socket.off("queue:updated", onUpdate);
    };
  }, [serviceId, date, fetchQueue]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
            <span className="h-2 w-2 animate-ping rounded-full bg-emerald-500" />
            Real-Time Socket.IO Updates
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Live Queue Board
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm"
          >
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.providerName})
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm"
          />
        </div>
      </div>

      {loading && !queueData ? (
        <div className="py-16 text-center text-slate-500">Loading live queue...</div>
      ) : queueData ? (
        <div className="space-y-6">
          {/* Personal Position Banner if user has an active token */}
          {queueData.myPosition && (
            <div className="rounded-3xl bg-gradient-to-r from-indigo-600 to-cyan-600 p-6 text-white shadow-xl">
              <div className="grid gap-4 sm:grid-cols-3 items-center text-center sm:text-left">
                <div>
                  <p className="text-xs uppercase tracking-wider text-indigo-100">
                    Your Active Token
                  </p>
                  <p className="text-4xl font-extrabold">
                    {queueData.myPosition.token.tokenNumber}
                  </p>
                  <span className="inline-block mt-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">
                    {queueData.myPosition.token.status}
                  </span>
                </div>
                <div className="text-center">
                  <p className="text-xs uppercase tracking-wider text-indigo-100">
                    People Ahead of You
                  </p>
                  <p className="text-4xl font-extrabold">
                    {queueData.myPosition.peopleAhead}
                  </p>
                </div>
                <div className="text-center sm:text-right">
                  <p className="text-xs uppercase tracking-wider text-indigo-100">
                    Estimated Wait Time
                  </p>
                  <p className="text-4xl font-extrabold">
                    {queueData.myPosition.estimatedWaitMinutes === 0
                      ? "Your Turn!"
                      : `${queueData.myPosition.estimatedWaitMinutes} min`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Top Stats */}
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl bg-slate-900 p-7 text-white shadow-lg text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
                Now Serving
              </p>
              <p className="mt-2 text-6xl font-extrabold tracking-tight text-white">
                {queueData.currentServing?.tokenNumber || "---"}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {queueData.currentServing
                  ? queueData.currentServing.userId?.name
                  : "No active token at counter"}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm flex flex-col justify-center items-center">
              <Users className="h-7 w-7 text-indigo-600 mb-2" />
              <p className="text-xs font-semibold uppercase text-slate-500">
                Waiting in Queue
              </p>
              <p className="mt-1 text-4xl font-extrabold text-slate-900">
                {queueData.waitingList?.length || 0}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm flex flex-col justify-center items-center">
              <Activity className="h-7 w-7 text-emerald-600 mb-2" />
              <p className="text-xs font-semibold uppercase text-slate-500">
                Completed Today
              </p>
              <p className="mt-1 text-4xl font-extrabold text-slate-900">
                {queueData.completedCount || 0}
              </p>
            </div>
          </div>

          {/* Waiting List */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Upcoming Tokens
              </h2>
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" /> ~{queueData.avgDurationMinutes} min/token
              </span>
            </div>

            {queueData.waitingList?.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Queue is currently empty.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {queueData.waitingList.map((t, idx) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3"
                  >
                    <div>
                      <p className="text-lg font-extrabold text-indigo-700">
                        {t.tokenNumber}
                      </p>
                      <p className="text-xs text-slate-500">
                        Slot: {t.appointmentId?.timeSlot || "Walk-in"}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-xs">
                      # {idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
