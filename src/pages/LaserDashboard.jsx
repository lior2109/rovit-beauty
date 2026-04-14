import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { FORM_STATUSES, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import {
  Users, FileText, Calendar, TrendingUp, AlertTriangle,
  Plus, Activity, ChevronRight, Clock,
} from "lucide-react";

function StatCard({ icon: Icon, label, value, badge, trend, trendUp }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 flex gap-4 items-start">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: ROSE_LIGHT }}>
        <Icon className="w-5 h-5" style={{ color: ROSE }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-500 mb-0.5">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {badge && (
          <span className="mt-1 inline-block text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium">
            {badge}
          </span>
        )}
        {trend && (
          <span className={`mt-1 block text-xs font-medium ${trendUp ? "text-green-600" : "text-red-500"}`}>
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const s = FORM_STATUSES[status] || FORM_STATUSES.draft;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium ${s.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export default function LaserDashboard() {
  const [customers, setCustomers]   = useState([]);
  const [forms, setForms]           = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.LaserCustomer?.list?.("-created_date", 200) ?? Promise.resolve([]),
      base44.entities.HealthForm?.list?.("-created_date", 100)    ?? Promise.resolve([]),
      base44.entities.Treatment?.list?.("-scheduled_date", 50)    ?? Promise.resolve([]),
    ])
      .then(([c, f, t]) => { setCustomers(c); setForms(f); setTreatments(t); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const activeCustomers = customers.filter(c => c.status === "active").length;
  const pendingForms    = forms.filter(f => ["flagged", "signed"].includes(f.status));
  const flaggedCount    = pendingForms.filter(f => f.status === "flagged").length;
  const todayStr        = new Date().toISOString().split("T")[0];
  const todayTx         = treatments.filter(t => t.scheduled_date?.startsWith(todayStr));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: ROSE, borderTopColor: "transparent" }} />
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen" dir="rtl">

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">לוח בקרה — Laser Clinic OS</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {new Date().toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <Link to={createPageUrl("LaserCustomers")}>
          <button className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg text-white shadow-sm"
            style={{ background: ROSE }}>
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">לקוח חדש</span>
          </button>
        </Link>
      </div>

      {/* ── Stats ─────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Users}        label="לקוחות פעילים"  value={activeCustomers}
          trend="↑12% החודש" trendUp />
        <StatCard icon={AlertTriangle} label="טפסים ממתינים" value={pendingForms.length}
          badge={flaggedCount > 0 ? `${flaggedCount} מסומנים ⚠` : null} />
        <StatCard icon={Calendar}     label="טיפולים היום"   value={todayTx.length} />
        <StatCard icon={TrendingUp}   label="הכנסות החודש"
          value={`₪${(customers.length * 450).toLocaleString()}`} trend="↑8%" trendUp />
      </div>

      {/* ── Main Grid ─────────────────────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-5 gap-6">

        {/* Pending Forms Table */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-gray-400" />
              <h2 className="font-semibold text-gray-800 text-sm">טפסי בריאות ממתינים לאישור</h2>
            </div>
            <Link to={createPageUrl("LaserHealthForms")}
              className="text-xs font-medium flex items-center gap-1 hover:underline" style={{ color: ROSE }}>
              הכל <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {pendingForms.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-400">אין טפסים ממתינים לאישור</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-xs text-gray-400">
                    <th className="text-right p-3 font-medium">לקוח</th>
                    <th className="text-right p-3 font-medium">סטטוס</th>
                    <th className="text-right p-3 font-medium hidden sm:table-cell">סימונים</th>
                    <th className="text-right p-3 font-medium">פעולה</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingForms.slice(0, 6).map(form => (
                    <tr key={form.id} className="border-t border-gray-50 hover:bg-pink-50/40 transition-colors">
                      <td className="p-3 font-medium text-gray-800">{form.client_name || "—"}</td>
                      <td className="p-3"><StatusBadge status={form.status} /></td>
                      <td className="p-3 text-xs text-amber-600 hidden sm:table-cell">
                        {form.flagged_reasons || "—"}
                      </td>
                      <td className="p-3">
                        <Link to={createPageUrl("LaserHealthFormReview") + `?id=${form.id}`}>
                          <button className="text-xs px-3 py-1.5 rounded-lg text-white font-medium"
                            style={{ background: ROSE }}>
                            בדיקה
                          </button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Today's Schedule */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <h2 className="font-semibold text-gray-800 text-sm">לוח זמנים היום</h2>
            </div>
            <Link to={createPageUrl("LaserSchedule")}
              className="text-xs font-medium flex items-center gap-1 hover:underline" style={{ color: ROSE }}>
              לוח שנה <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="p-3 space-y-2">
            {todayTx.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">אין טיפולים מתוכננים להיום</p>
              </div>
            ) : (
              todayTx.map(t => (
                <div key={t.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-pink-50/30 transition-colors">
                  <div className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{t.client_name || "—"}</p>
                    <p className="text-xs text-gray-500">{t.treatment_area} • {t.therapist_name || "—"}</p>
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">{t.scheduled_time || "—"}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
