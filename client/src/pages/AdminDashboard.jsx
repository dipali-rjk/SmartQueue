import { useCallback, useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  Activity,
  CalendarCheck,
  Download,
  Plus,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import api from "../services/api";
import { getLocalDateString } from "../utils/dateUtils";

export default function AdminDashboard() {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [newService, setNewService] = useState({
    name: "",
    category: "Healthcare",
    providerName: "",
    centerName: "Main Center",
    prefix: "B",
    avgDurationMinutes: 15,
    description: "",
  });

  const loadAll = useCallback(async () => {
    const [sRes, srvRes, uRes, aRes] = await Promise.all([
      api.get("/admin/stats"),
      api.get("/services?all=true"),
      api.get("/admin/users"),
      api.get("/admin/appointments"),
    ]);
    setStats(sRes.data);
    setServices(srvRes.data.services || []);
    setUsers(uRes.data.users || []);
    setAppointments(aRes.data.appointments || []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/admin/stats"),
      api.get("/services?all=true"),
      api.get("/admin/users"),
      api.get("/admin/appointments"),
    ]).then(([sRes, srvRes, uRes, aRes]) => {
      if (!active) return;
      setStats(sRes.data);
      setServices(srvRes.data.services || []);
      setUsers(uRes.data.users || []);
      setAppointments(aRes.data.appointments || []);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleAddService = async (e) => {
    e.preventDefault();
    await api.post("/services", newService);
    setNewService({
      name: "",
      category: "Healthcare",
      providerName: "",
      centerName: "Main Center",
      prefix: "B",
      avgDurationMinutes: 15,
      description: "",
    });
    loadAll();
  };

  const toggleService = async (srv) => {
    await api.put(`/services/${srv._id}`, { isActive: !srv.isActive });
    loadAll();
  };

  const deleteService = async (id) => {
    if (!window.confirm("Delete this service?")) return;
    await api.delete(`/services/${id}`);
    loadAll();
  };

  const updateUserRole = async (u, role) => {
    await api.patch(`/admin/users/${u._id}`, { role, isActive: u.isActive });
    loadAll();
  };

  const toggleUserActive = async (u) => {
    await api.patch(`/admin/users/${u._id}`, {
      role: u.role,
      isActive: !u.isActive,
    });
    loadAll();
  };

  const exportAppointmentsCSV = () => {
    const header = ["Token", "Patient", "Email", "Service", "Date", "TimeSlot", "Status"];
    const rows = appointments.map((a) => [
      a.tokenId?.tokenNumber || "",
      `"${(a.userId?.name || "").replace(/"/g, '""')}"`,
      a.userId?.email || "",
      `"${(a.serviceId?.name || "").replace(/"/g, '""')}"`,
      a.date,
      a.timeSlot,
      a.status,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartqueue-report-${getLocalDateString()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Admin Control Center
          </h1>
          <p className="text-sm text-slate-600">
            Analytics, service management, appointments, and user roles.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-200/70 p-1">
          {[
            { id: "overview", label: "Overview & Reports" },
            { id: "services", label: "Services" },
            { id: "appointments", label: "Appointments" },
            { id: "users", label: "Users" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Users",
              value: stats.summary.totalUsers,
              icon: Users,
              color: "text-indigo-600 bg-indigo-50",
            },
            {
              label: "Active Services",
              value: stats.summary.totalServices,
              icon: Stethoscope,
              color: "text-cyan-600 bg-cyan-50",
            },
            {
              label: "Today's Bookings",
              value: stats.summary.todayAppointments,
              icon: CalendarCheck,
              color: "text-emerald-600 bg-emerald-50",
            },
            {
              label: "Waiting Tokens Today",
              value: stats.summary.activeWaitingTokens,
              icon: Activity,
              color: "text-amber-600 bg-amber-50",
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                <p className="mt-1 text-3xl font-extrabold text-slate-900">
                  {kpi.value}
                </p>
              </div>
              <div className={`rounded-xl p-3 ${kpi.color}`}>
                <kpi.icon className="h-6 w-6" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Overview Tab */}
      {tab === "overview" && stats && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              7-Day Appointment & Completion Trend
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="bookings" name="Booked" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              Tokens by Service
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.serviceStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="totalTokens" name="Total Tokens" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Served" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Services Tab */}
      {tab === "services" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleAddService}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-indigo-600" /> Add New Service
            </h2>
            <input
              type="text"
              required
              placeholder="Service Name (e.g. Pediatrics)"
              value={newService.name}
              onChange={(e) => setNewService({ ...newService, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Doctor / Provider Name"
              value={newService.providerName}
              onChange={(e) =>
                setNewService({ ...newService, providerName: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                maxLength={3}
                placeholder="Prefix (e.g. P)"
                value={newService.prefix}
                onChange={(e) =>
                  setNewService({ ...newService, prefix: e.target.value.toUpperCase() })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                min={5}
                placeholder="Mins/Token"
                value={newService.avgDurationMinutes}
                onChange={(e) =>
                  setNewService({
                    ...newService,
                    avgDurationMinutes: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Short description"
              value={newService.description}
              onChange={(e) =>
                setNewService({ ...newService, description: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              Create Service
            </button>
          </form>

          <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2">Service</th>
                  <th className="py-2">Provider</th>
                  <th className="py-2">Prefix</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr key={s._id}>
                    <td className="py-3 font-bold text-slate-900">{s.name}</td>
                    <td className="py-3 text-slate-600">{s.providerName}</td>
                    <td className="py-3 font-mono font-bold">{s.prefix}</td>
                    <td className="py-3">
                      <button
                        onClick={() => toggleService(s)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          s.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {s.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => deleteService(s._id)}
                        className="text-rose-600 hover:text-rose-800 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Appointments Tab */}
      {tab === "appointments" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">
              All Appointments ({appointments.length})
            </h2>
            <button
              onClick={exportAppointmentsCSV}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              <Download className="h-4 w-4" /> Export CSV Report
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <th className="py-2">Token</th>
                <th className="py-2">Patient</th>
                <th className="py-2">Service</th>
                <th className="py-2">Date & Time</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((a) => (
                <tr key={a._id}>
                  <td className="py-3 font-extrabold text-indigo-700">
                    {a.tokenId?.tokenNumber || "-"}
                  </td>
                  <td className="py-3">
                    <p className="font-semibold text-slate-900">{a.userId?.name}</p>
                    <p className="text-xs text-slate-400">{a.userId?.email}</p>
                  </td>
                  <td className="py-3 text-slate-700">{a.serviceId?.name}</td>
                  <td className="py-3 text-slate-600">
                    {a.date} &bull; {a.timeSlot}
                  </td>
                  <td className="py-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2">Role</th>
                <th className="py-2">Account Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 font-bold text-slate-900">{u.name}</td>
                  <td className="py-3 text-slate-600">{u.email}</td>
                  <td className="py-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateUserRole(u, e.target.value)}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold"
                    >
                      <option value="user">user</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3">
                    <button
                      onClick={() => toggleUserActive(u)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        u.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.isActive ? "Active" : "Disabled"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
