import { useCallback, useEffect, useState } from "react";
import { Maximize2, Volume2, VolumeX } from "lucide-react";
import api from "../services/api";
import { socket } from "../services/socket";
import { getLocalDateString } from "../utils/dateUtils";

const playChimeAndSpeak = (text) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    }
    if ("speechSynthesis" in window && text) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    }
  } catch {
    // ignore audio block
  }
};

export default function TVDisplay() {
  const [boards, setBoards] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [nowTime, setNowTime] = useState(() => new Date().toLocaleTimeString());
  const today = getLocalDateString();

  const fetchAllBoards = useCallback(async () => {
    try {
      const { data } = await api.get("/services");
      const services = data.services || [];
      const snapshots = await Promise.all(
        services.map((s) =>
          api
            .get(`/queue/live?serviceId=${s._id}&date=${today}`)
            .then((r) => r.data)
            .catch(() => null)
        )
      );
      setBoards(snapshots.filter(Boolean));
    } catch {
      // ignore
    }
  }, [today]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/services").then(async ({ data }) => {
      if (!active) return;
      const services = data.services || [];
      const snapshots = await Promise.all(
        services.map((s) =>
          api
            .get(`/queue/live?serviceId=${s._id}&date=${today}`)
            .then((r) => r.data)
            .catch(() => null)
        )
      );
      if (active) setBoards(snapshots.filter(Boolean));
    });
    return () => {
      active = false;
    };
  }, [today]);

  useEffect(() => {
    const onGlobalUpdate = (payload) => {
      fetchAllBoards();
      if (
        soundEnabled &&
        (payload?.event === "token:serving" ||
          (payload?.event === "token:status-changed" && payload?.status === "Serving"))
      ) {
        playChimeAndSpeak(
          `Token ${payload.tokenNumber}, please proceed to ${payload.serviceName || "your counter"}`
        );
      }
    };
    socket.on("queue:global-updated", onGlobalUpdate);
    return () => {
      socket.off("queue:global-updated", onGlobalUpdate);
    };
  }, [fetchAllBoards, soundEnabled]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-950 text-white px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
              <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
              Waiting Room Live Display
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
              Now Serving Board
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-slate-900 border border-slate-800 px-4 py-2 font-mono text-lg font-bold text-cyan-300">
              {nowTime}
            </span>
            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                soundEnabled
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4" /> Voice Alerts On
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" /> Muted
                </>
              )}
            </button>
            <button
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              <Maximize2 className="h-4 w-4" /> Fullscreen
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {boards.map((b) => (
            <div
              key={b.service._id}
              className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    {b.service.name}
                  </h2>
                  <p className="text-sm text-cyan-300 font-medium">
                    {b.service.providerName} &bull; {b.service.centerName}
                  </p>
                </div>
                <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-bold text-slate-300">
                  Waiting: {b.waitingList?.length || 0}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 items-center">
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-600 p-6 text-center shadow-lg">
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-100">
                    Now Serving
                  </p>
                  <p className="mt-1 text-5xl font-extrabold tracking-tight text-white">
                    {b.currentServing?.tokenNumber || "---"}
                  </p>
                  <p className="mt-1 text-xs text-indigo-100 truncate">
                    {b.currentServing
                      ? b.currentServing.userId?.name ||
                        b.currentServing.guestName ||
                        "Patient"
                      : "Counter Ready"}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Next Up
                  </p>
                  {b.waitingList?.length > 0 ? (
                    b.waitingList.slice(0, 3).map((t) => (
                      <div
                        key={t._id}
                        className="flex items-center justify-between rounded-xl bg-slate-800/80 px-3.5 py-2"
                      >
                        <span className="font-extrabold text-cyan-300">
                          {t.tokenNumber}
                        </span>
                        <span className="text-xs text-slate-300 truncate max-w-[130px]">
                          {t.userId?.name || t.guestName || "Walk-in"}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 py-4">No waiting tokens</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
