import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { DEAL_STATUSES, TREATMENT_AREAS, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import { Package, Plus, TrendingUp, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

function StatusBadge({ status }) {
  const s = DEAL_STATUSES[status] || DEAL_STATUSES.pending;
  return <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${s.color}`}>{s.label}</span>;
}

function ProgressBar({ done, total }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>{done} / {total} טיפולים</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, background: pct === 100 ? "#10B981" : ROSE }} />
      </div>
    </div>
  );
}

function CreateModal({ customers, onClose, onCreate }) {
  const [data, setData] = useState({
    customer_id: "", treatment_type: "", sessions_total: 6,
    price_total: 0, start_date: new Date().toISOString().split("T")[0],
    status: "active",
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!data.customer_id || !data.treatment_type) return toast.error("בחר לקוח ואזור טיפול");
    setSaving(true);
    try {
      const deal = await base44.entities.Deal.create({
        ...data,
        sessions_done: 0,
        created_date: new Date().toISOString(),
      });
      const cust = customers.find(c => c.id === data.customer_id);
      onCreate({ ...deal, customer_name: cust?.full_name });
      toast.success("עסקה נוצרה בהצלחה");
      onClose();
    } catch (err) {
      toast.error("שגיאה ביצירת עסקה");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">עסקה / חבילת טיפולים חדשה</h2>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">לקוח *</label>
            <select value={data.customer_id}
              onChange={e => setData(p => ({ ...p, customer_id: e.target.value }))}
              required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
              <option value="">— בחר לקוח —</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">אזור טיפול *</label>
            <select value={data.treatment_type}
              onChange={e => setData(p => ({ ...p, treatment_type: e.target.value }))}
              required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
              <option value="">— בחר אזור —</option>
              {TREATMENT_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">מס׳ טיפולים</label>
              <input type="number" min={1} max={20} value={data.sessions_total}
                onChange={e => setData(p => ({ ...p, sessions_total: +e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">מחיר כולל (₪)</label>
              <input type="number" min={0} value={data.price_total}
                onChange={e => setData(p => ({ ...p, price_total: +e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">תאריך התחלה</label>
            <input type="date" value={data.start_date}
              onChange={e => setData(p => ({ ...p, start_date: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg text-white font-medium text-sm disabled:opacity-60"
              style={{ background: ROSE }}>
              {saving ? "שומר..." : "צור עסקה"}
            </button>
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-gray-200 text-gray-600 font-medium text-sm">
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function LaserDeals() {
  const [deals, setDeals]         = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showCreate, setCreate]   = useState(false);

  useEffect(() => {
    Promise.all([
      base44.entities.Deal?.list?.("-created_date", 200)        ?? Promise.resolve([]),
      base44.entities.LaserCustomer?.list?.("-created_date", 200) ?? Promise.resolve([]),
    ])
      .then(([d, c]) => { setDeals(d); setCustomers(c); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const totalRevenue = deals
    .filter(d => d.status === "active" || d.status === "completed")
    .reduce((sum, d) => sum + (d.price_total || 0), 0);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: ROSE, borderTopColor: "transparent" }} />
    </div>
  );

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen" dir="rtl">
      {showCreate && (
        <CreateModal
          customers={customers}
          onClose={() => setCreate(false)}
          onCreate={d => setDeals(p => [d, ...p])}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-900">עסקאות וחבילות טיפולים</h1>
        <button onClick={() => setCreate(true)}
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg text-white"
          style={{ background: ROSE }}>
          <Plus className="w-4 h-4" /> עסקה חדשה
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[
          { label: "עסקאות פעילות", value: deals.filter(d => d.status === "active").length, icon: Package },
          { label: "טיפולים שהושלמו", value: deals.reduce((s, d) => s + (d.sessions_done || 0), 0), icon: CheckCircle },
          { label: "סה״כ הכנסות", value: `₪${totalRevenue.toLocaleString()}`, icon: TrendingUp },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm text-center">
            <Icon className="w-5 h-5 mx-auto mb-1" style={{ color: ROSE }} />
            <p className="text-xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Deal Cards */}
      <div className="space-y-3">
        {deals.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <Package className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">אין עסקאות עדיין</p>
          </div>
        ) : deals.map(deal => {
          const done = deal.sessions_done || 0;
          const total = deal.sessions_total || 1;
          const remaining = Math.max(0, total - done);
          return (
            <div key={deal.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold text-gray-900">{deal.customer_name || deal.customer_id}</p>
                  <p className="text-sm text-gray-500">{deal.treatment_type}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-700">₪{(deal.price_total||0).toLocaleString()}</span>
                  <StatusBadge status={deal.status} />
                </div>
              </div>
              <ProgressBar done={done} total={total} />
              <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
                <span>נותרו: {remaining} טיפולים</span>
                <span>התחלה: {deal.start_date || "—"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
