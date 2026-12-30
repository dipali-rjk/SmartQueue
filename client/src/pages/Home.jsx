import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  Clock,
  QrCode,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import api from "../services/api";

export default function Home() {
  const [services, setServices] = useState([]);

  useEffect(() => {
    api
      .get("/services")
      .then((res) => setServices(res.data.services || []))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(56,189,248,0.18),_transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-1 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                Zero-Wait Intelligent Queue Platform
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-tight">
                Skip the Waiting Room.{" "}
                <span className="bg-gradient-to-r from-cyan-300 to-indigo-300 bg-clip-text text-transparent">
                  Track Your Turn Live.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base sm:text-lg text-indigo-100/80 leading-relaxed">
                Book appointments with doctors & service desks in seconds, get an
                instant atomic token with QR verification, and watch live queue
                updates from anywhere.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/book"
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 hover:bg-cyan-300 transition"
                >
                  Book Appointment <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/queue"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20 transition"
                >
                  <Clock className="h-4 w-4 text-cyan-300" />
                  View Live Queue
                </Link>
              </div>
            </div>

            {/* Live Preview Card */}
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-xl shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">
                    Live Token Display
                  </p>
                  <p className="text-lg font-bold">General Consultation</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                  Live
                </span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/10 p-5 text-center">
                  <p className="text-xs text-indigo-200">Now Serving</p>
                  <p className="mt-1 text-4xl font-extrabold text-cyan-300">A101</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-5 text-center">
                  <p className="text-xs text-indigo-200">Avg. Wait / Token</p>
                  <p className="mt-1 text-4xl font-extrabold text-white">15m</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-950/40 px-4 py-3 text-xs text-indigo-100">
                <span>Instant Turn Alerts via Socket.IO & Email</span>
                <BellRing className="h-4 w-4 text-amber-300" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900">How SmartQueue Works</h2>
          <p className="mt-2 text-slate-600">
            Four seamless steps from booking to consultation without crowded lobbies.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: CalendarCheck,
              title: "1. Book Online",
              desc: "Select a doctor or service desk, pick an available date and time slot.",
              color: "bg-indigo-50 text-indigo-600",
            },
            {
              icon: QrCode,
              title: "2. Get Token & QR",
              desc: "Receive an atomic daily token number and a scannable QR receipt.",
              color: "bg-cyan-50 text-cyan-600",
            },
            {
              icon: Clock,
              title: "3. Track Live Queue",
              desc: "Monitor people ahead of you and real-time estimated waiting time.",
              color: "bg-emerald-50 text-emerald-600",
            },
            {
              icon: BellRing,
              title: "4. Turn Notification",
              desc: "Get instant in-app and email alerts right before your token is called.",
              color: "bg-amber-50 text-amber-600",
            },
          ].map((step) => (
            <div
              key={step.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition"
            >
              <div
                className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${step.color}`}
              >
                <step.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Available Services */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">
              Available Doctors & Services
            </h2>
            <p className="mt-1 text-slate-600">
              Choose a department to book your appointment or inspect its live queue.
            </p>
          </div>
          <Link
            to="/book"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Book Now &rarr;
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((srv) => (
            <div
              key={srv._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                    {srv.category}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                    Prefix: {srv.prefix}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{srv.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-indigo-600">
                  <Stethoscope className="h-4 w-4" /> {srv.providerName}
                </p>
                <p className="mt-2 text-xs text-slate-500 line-clamp-2">
                  {srv.description}
                </p>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span>
                    {srv.workingHours?.start} - {srv.workingHours?.end}
                  </span>
                  <span>~{srv.avgDurationMinutes} min/token</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={`/book?serviceId=${srv._id}`}
                    className="rounded-lg bg-indigo-600 py-2 text-center text-xs font-semibold text-white hover:bg-indigo-700 transition"
                  >
                    Book Slot
                  </Link>
                  <Link
                    to={`/queue?serviceId=${srv._id}`}
                    className="rounded-lg border border-slate-200 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Live Queue
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between px-4 gap-2">
          <span className="flex items-center gap-1.5 font-semibold text-slate-700">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            SmartQueue &copy; {new Date().getFullYear()} — Intelligent Appointment & Queue Management
          </span>
          <span>Powered by React, Node.js, MongoDB & Socket.IO</span>
        </div>
      </footer>
    </div>
  );
}
