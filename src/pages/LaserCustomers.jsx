import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { FORM_STATUSES, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import { Search, Plus, User, FileText, ChevronRight, Filter } from "lucide-react";
import toast from "react-hot-toast";

const STATUS_OPTS = [
  { value: "",          label: "כל הלקוחות" },
  { value: "active",    label: "פעילים" },
  { value: "lead",      label: "ליד" },
  { value: "inactive",  label: "לא פעילים" },
];

function FormBadge({ status }) {
  if (!status) return <span className="text-xs text-gray-400">אין טופס</span>;
  const s = FORM_STATUSES[status] || FORM_STATUSES.draft;
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.color}`}>{s.label}</span>;
}

function CreateModal({ onClose, onCreate }) {
  const [data, setData] = useState({ full_name: "", phone: "", email: "", status: "lead" });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!data.full_name || !data.phone) return toast.error("שם ומספר טלפון נדרשים");
    setSaving(true);
    try {
      const created = await base44.entities.LaserCustomer.create({
        ...data, created_date: new Date().toISOString(),
      });
      onCreate(created);
      toast.success("לקוח נוצר בהצלחה");
      onClose();
    } catch (err) {
      toast.error("שגיאה ביצירת לקוח");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">לקוח / מטופלת חדש/ה</h2>
        <form onSubmit={submit} className="space-y-3">
          {[
            { key: "full_name", label: "שם מלא *",    type: "text",  req: true  },
            { key: "phone",     label: "טלפון *",     type: "tel",   req: true  },
            { key: "email",     label: "אימייל",      type: "email", req: false },
          ].map(f => (
            <div key={f.key}>
              <label className="text-xs font-medium text-gray-600 block mb-1">{f.label}</label>
              <input
                type={f.type}
                value={data[f.key]}
                onChange={e => setData(p => ({ ...p, [f.key]: e.target.value }))}
                required={f.req}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-rose-400 transition-colors"
                style={{ "--tw-ring-color": ROSE }}
              />
            </div>
          ))}
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">סטטוס</label>
            <select value={data.status} onChange={e => setData(p => ({ ...p, status: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none">
              <option value="lead">ליד</option>
              <option value="active">פעיל</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg text-white font-medium text-sm disabled:opacity-60"
              style={{ background: ROSE }}>
              {saving ? "שומר..." : "צור לקוח"}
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

export default function LaserCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [query, setQuery]         = useState("");
  const [statusFilter, setStatus] = useState("");
  const [showCreate, setCreate]   = useState(false);

  useEffect(() => {
    base44.entities.LaserCustomer?.list?.("-created_date", 200)
      .then(setCustomers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter(c => {
    const matchQ = !query || c.full_name?.includes(query) || c.phone?.includes(query) || c.email?.includes(query);
    const matchS = !statusFilter || c.status === statusFilter;
    return matchQ && matchS;
  });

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
          onClose={() => setCreate(false)}
          onCreate={c => setCustomers(p => [c, ...p])}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-900">לקוחות ומטופלים</h1>
        <button onClick={() => setCreate(true)}
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg text-white shadow-sm"
          style={{ background: ROSE }}>
          <Plus className="w-4 h-4" /> לקוח חדש
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query} onChange={e => setQuery(e.target.value)}
            placeholder="חיפוש לפי שם, טלפון, אימייל..."
            className="w-full border border-gray-200 rounded-lg pr-9 pl-3 py-2 text-sm bg-white focus:outline-none focus:border-rose-300"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          {STATUS_OPTS.map(o => (
            <button key={o.value}
              onClick={() => setStatus(o.value)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors border ${
                statusFilter === o.value
                  ? "text-white border-transparent" : "border-gray-200 text-gray-600 bg-white hover:bg-gray-50"
              }`}
              style={statusFilter === o.value ? { background: ROSE, borderColor: ROSE } : {}}>
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <User className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">לא נמצאו לקוחות</p>
          </div>
        ) : filtered.map(c => (
          <Link key={c.id} to={createPageUrl("LaserCustomerDetail") + `?id=${c.id}`}>
            <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-4
              hover:shadow-md hover:border-pink-100 transition-all cursor-pointer">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0"
                style={{ background: ROSE }}>
                {c.full_name?.[0] || "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{c.full_name}</p>
                <p className="text-sm text-gray-500">{c.phone} {c.email ? `• ${c.email}` : ""}</p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <FormBadge status={c.health_form_status} />
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filtered.length > 0 && (
        <p className="text-center text-xs text-gray-400 mt-4">{filtered.length} לקוחות</p>
      )}
    </div>
  );
}
