import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { TREATMENT_STATUSES, TREATMENT_AREAS, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import { Calendar, Plus, Camera, Zap } from "lucide-react";
import toast from "react-hot-toast";

function StatusBadge({ status }) {
  const s = TREATMENT_STATUSES[status] || TREATMENT_STATUSES.scheduled;
  return <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${s.color}`}>{s.label}</span>;
}

function AddTreatmentModal({ customers, onClose, onCreate }) {
  const [data, setData] = useState({
    customer_id: "", treatment_area: "", scheduled_date: new Date().toISOString().split("T")[0],
    scheduled_time: "10:00", therapist_name: "", notes: "", status: "scheduled",
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!data.customer_id || !data.treatment_area) return toast.error("בחר לקוח ואזור טיפול");
    setSaving(true);
    try {
      const cust = customers.find(c => c.id === data.customer_id);
      const tx = await base44.entities.Treatment.create({
        ...data, client_name: cust?.full_name, created_date: new Date().toISOString(),
      });
      onCreate({ ...tx, customer_name: cust?.full_name });
      toast.success("טיפול נוסף בהצלחה");
      onClose();
    } catch { toast.error("שגיאה בהוספת טיפול"); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">הוסף טיפול</h2>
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
            <select value={data.treatment_area}
              onChange={e => setData(p => ({ ...p, treatment_area: e.target.value }))}
              required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
              <option value="">— בחר אזור —</option>
              {TREATMENT_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">תאריך</label>
              <input type="date" value={data.scheduled_date}
                onChange={e => setData(p => ({ ...p, scheduled_date: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">שעה</label>
              <input type="time" value={data.scheduled_time}
                onChange={e => setData(p => ({ ...p, scheduled_time: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">מטפל/ת</label>
            <input value={data.therapist_name}
              onChange={e => setData(p => ({ ...p, therapist_name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="שם המטפל/ת" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">הערות</label>
            <textarea value={data.notes}
              onChange={e => setData(p => ({ ...p, notes: e.target.value }))}
              rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg text-white font-medium text-sm disabled:opacity-60"
              style={{ background: ROSE }}>
              {saving ? "שומר..." : "הוסף טיפול"}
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

export default function LaserTreatments() {
  const [treatments, setTreatments] = useState([]);
  const [customers, setCustomers]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showAdd, setAdd]           = useState(false);
  const [filterStatus, setFilter]   = useState("");

  useEffect(() => {
    Promise.all([
      base44.entities.Treatment?.list?.("-scheduled_date", 200)    ?? Promise.resolve([]),
      base44.entities.LaserCustomer?.list?.("-created_date", 200)  ?? Promise.resolve([]),
    ])
      .then(([t, c]) => { setTreatments(t); setCustomers(c); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const markDone = async (tx) => {
    try {
      const updated = await base44.entities.Treatment.update(tx.id, { status: "completed" });
      setTreatments(p => p.map(t => t.id === tx.id ? updated : t));
      toast.success("טיפול סומן כהושלם");
    } catch { toast.error("שגיאה"); }
  };

  const filtered = treatments.filter(t => !filterStatus || t.status === filterStatus);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: ROSE, borderTopColor: "transparent" }} />
    </div>
  );

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen" dir="rtl">
      {showAdd && (
        <AddTreatmentModal
          customers={customers}
          onClose={() => setAdd(false)}
          onCreate={t => setTreatments(p => [t, ...p])}
        />
      )}

      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-900">מעקב טיפולים</h1>
        <button onClick={() => setAdd(true)}
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg text-white"
          style={{ background: ROSE }}>
          <Plus className="w-4 h-4" /> טיפול חדש
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {[{v:"",l:"הכל"}, {v:"scheduled",l:"מתוכננים"}, {v:"completed",l:"הושלמו"}, {v:"cancelled",l:"בוטלו"}].map(t => (
          <button key={t.v} onClick={() => setFilter(t.v)}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-colors ${
              filterStatus === t.v ? "text-white border-transparent" : "border-gray-200 bg-white text-gray-600"
            }`}
            style={filterStatus === t.v ? { background: ROSE } : {}}>
            {t.l}
          </button>
        ))}
      </div>

      {/* Treatments List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <Calendar className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">אין טיפולים</p>
          </div>
        ) : filtered.map(t => (
          <div key={t.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex gap-4">
            <div className="flex-shrink-0 text-center">
              <p className="text-sm font-bold text-gray-900">{t.scheduled_time || "—"}</p>
              <p className="text-xs text-gray-400">{t.scheduled_date}</p>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <p className="font-semibold text-gray-900 text-sm">{t.client_name || t.customer_name}</p>
                <StatusBadge status={t.status} />
              </div>
              <p className="text-xs text-gray-500">{t.treatment_area} • {t.therapist_name || "—"}</p>
              {t.notes && <p className="text-xs text-gray-400 mt-1 italic">{t.notes}</p>}
              {t.skin_reaction && (
                <p className="text-xs text-amber-600 mt-1">תגובת עור: {t.skin_reaction}</p>
              )}
            </div>
            <div className="flex flex-col gap-2 flex-shrink-0">
              {t.status === "scheduled" && (
                <button onClick={() => markDone(t)}
                  className="text-xs px-2.5 py-1.5 rounded-lg text-white"
                  style={{ background: "#10B981" }}>
                  סמן הושלם
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
