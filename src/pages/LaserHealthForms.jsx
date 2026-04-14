import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { FORM_STATUSES, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import { FileText, Send, Eye, CheckCircle, AlertTriangle, Clock, Filter } from "lucide-react";
import toast from "react-hot-toast";

const STATUS_TABS = [
  { value: "",          label: "הכל" },
  { value: "flagged",   label: "מסומנים ⚠" },
  { value: "signed",    label: "חתומים" },
  { value: "sent",      label: "נשלחו" },
  { value: "approved",  label: "מאושרים" },
  { value: "rejected",  label: "נדחו" },
];

function StatusBadge({ status }) {
  const s = FORM_STATUSES[status] || FORM_STATUSES.draft;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium ${s.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
      {s.label}
    </span>
  );
}

function QuickStats({ forms }) {
  const counts = {};
  Object.keys(FORM_STATUSES).forEach(k => { counts[k] = forms.filter(f => f.status === k).length; });
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-5">
      {Object.entries(counts).map(([k, v]) => (
        <div key={k} className="bg-white rounded-xl p-3 text-center border border-gray-100 shadow-sm">
          <p className="text-lg font-bold text-gray-900">{v}</p>
          <StatusBadge status={k} />
        </div>
      ))}
    </div>
  );
}

export default function LaserHealthForms() {
  const [forms, setForms]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [statusTab, setTab]     = useState("");
  const [query, setQuery]       = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    base44.entities.HealthForm?.list?.("-created_date", 200)
      .then(setForms)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const sendReminder = async (form) => {
    try {
      await base44.entities.HealthForm.update(form.id, { last_reminder: new Date().toISOString() });
      toast.success(`תזכורת נשלחה ל-${form.client_name}`);
    } catch {
      toast.error("שגיאה בשליחת תזכורת");
    }
  };

  const filtered = forms.filter(f => {
    const matchS = !statusTab || f.status === statusTab;
    const matchQ = !query || f.client_name?.includes(query) || f.client_phone?.includes(query);
    return matchS && matchQ;
  });

  const formatDate = (iso) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("he-IL");
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: ROSE, borderTopColor: "transparent" }} />
    </div>
  );

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen" dir="rtl">

      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-900">טפסי הצהרת בריאות</h1>
        <Link to={createPageUrl("LaserCustomers")}>
          <button className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg text-white"
            style={{ background: ROSE }}>
            <Send className="w-4 h-4" /> שלח טופס
          </button>
        </Link>
      </div>

      <QuickStats forms={forms} />

      {/* Search */}
      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 mb-4 max-w-sm">
        <Filter className="w-4 h-4 text-gray-400 flex-shrink-0" />
        <input value={query} onChange={e => setQuery(e.target.value)}
          placeholder="חיפוש לפי שם..."
          className="flex-1 text-sm bg-transparent focus:outline-none" />
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 flex-wrap mb-4">
        {STATUS_TABS.map(t => (
          <button key={t.value}
            onClick={() => setTab(t.value)}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-colors ${
              statusTab === t.value
                ? "text-white border-transparent"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
            style={statusTab === t.value ? { background: ROSE } : {}}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">לא נמצאו טפסים</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-400 border-b border-gray-100">
                <tr>
                  <th className="text-right p-3 font-medium">לקוח</th>
                  <th className="text-right p-3 font-medium">סטטוס</th>
                  <th className="text-right p-3 font-medium hidden md:table-cell">סימונים</th>
                  <th className="text-right p-3 font-medium hidden sm:table-cell">נשלח</th>
                  <th className="text-right p-3 font-medium hidden lg:table-cell">עודכן</th>
                  <th className="text-right p-3 font-medium">פעולות</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(form => (
                  <tr key={form.id}
                    className="border-t border-gray-50 hover:bg-pink-50/30 transition-colors">
                    <td className="p-3">
                      <p className="font-medium text-gray-800">{form.client_name || "—"}</p>
                      <p className="text-xs text-gray-400">{form.client_phone || ""}</p>
                    </td>
                    <td className="p-3"><StatusBadge status={form.status} /></td>
                    <td className="p-3 hidden md:table-cell">
                      {form.flagged_reasons
                        ? <span className="text-xs text-amber-600 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />{form.flagged_reasons}
                          </span>
                        : <span className="text-xs text-gray-300">—</span>
                      }
                    </td>
                    <td className="p-3 text-xs text-gray-500 hidden sm:table-cell">
                      {formatDate(form.sent_date)}
                    </td>
                    <td className="p-3 text-xs text-gray-400 hidden lg:table-cell">
                      {formatDate(form.updated_date)}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        {["flagged", "signed"].includes(form.status) && (
                          <button onClick={() => navigate(createPageUrl("LaserHealthFormReview") + `?id=${form.id}`)}
                            className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg text-white"
                            style={{ background: ROSE }}>
                            <Eye className="w-3 h-3" /> בדיקה
                          </button>
                        )}
                        {form.status === "approved" && (
                          <span className="flex items-center gap-1 text-xs text-green-600">
                            <CheckCircle className="w-3 h-3" /> מאושר
                          </span>
                        )}
                        {["sent", "draft"].includes(form.status) && (
                          <button onClick={() => sendReminder(form)}
                            className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
                            <Clock className="w-3 h-3" /> תזכורת
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-center text-xs text-gray-400 mt-3">{filtered.length} טפסים</p>
    </div>
  );
}
