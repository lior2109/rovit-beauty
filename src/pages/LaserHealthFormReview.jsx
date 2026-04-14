import { useState, useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { FORM_STATUSES, MEDICAL_QUESTIONS, FLAGGING_QUESTION_IDS, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import { ArrowRight, AlertTriangle, CheckCircle, XCircle, Shield, User, FileText } from "lucide-react";
import toast from "react-hot-toast";

function StatusBadge({ status }) {
  const s = FORM_STATUSES[status] || FORM_STATUSES.draft;
  return <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${s.color}`}>{s.label}</span>;
}

function QuestionRow({ q, answer }) {
  const isYes   = answer?.value === "yes";
  const isFlag  = isYes && q.flag;
  return (
    <div className={`p-3 rounded-lg border mb-2 ${isFlag ? "bg-amber-50 border-amber-200" : "bg-gray-50 border-gray-100"}`}>
      <div className="flex items-start gap-3">
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
          isYes ? (isFlag ? "bg-amber-500 text-white" : "bg-rose-500 text-white")
                : "bg-gray-200 text-gray-500"
        }`}>
          {isYes ? "✓" : "✗"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm text-gray-800">{q.he}</p>
            {isFlag && (
              <span className="flex items-center gap-1 text-xs text-amber-600 font-medium">
                <AlertTriangle className="w-3 h-3" /> מצריך אישור
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{q.en}</p>
          {answer?.notes && (
            <p className="mt-1 text-xs text-gray-700 bg-white rounded p-2 border border-gray-200">
              הערות: {answer.notes}
            </p>
          )}
        </div>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded flex-shrink-0 ${
          isYes ? "bg-rose-100 text-rose-700" : "bg-gray-100 text-gray-500"
        }`}>
          {isYes ? "כן" : "לא"}
        </span>
      </div>
    </div>
  );
}

export default function LaserHealthFormReview() {
  const location = useLocation();
  const id = new URLSearchParams(location.search).get("id");

  const [form, setForm]       = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [note, setNote]       = useState("");
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      base44.entities.HealthForm?.get?.(id) ?? Promise.resolve(null),
      base44.entities.HealthAnswer?.list?.("-created_date", 100) ?? Promise.resolve([]),
    ]).then(([f, ans]) => {
      setForm(f);
      const map = {};
      ans.filter(a => a.form_id === id).forEach(a => { map[a.question_id] = a; });
      setAnswers(map);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async (status) => {
    setSaving(true);
    try {
      const updated = await base44.entities.HealthForm.update(id, {
        status, reviewed_at: new Date().toISOString(), reviewer_note: note,
      });
      setForm(updated);
      toast.success(status === "approved" ? "✓ טופס אושר — ניתן להתחיל טיפולים" : "× טופס נדחה");
    } catch {
      toast.error("שגיאה בעדכון סטטוס");
    } finally {
      setSaving(false);
    }
  };

  const groupedQuestions = MEDICAL_QUESTIONS.reduce((acc, q) => {
    if (!acc[q.section]) acc[q.section] = [];
    acc[q.section].push(q);
    return acc;
  }, {});

  const flaggedCount = MEDICAL_QUESTIONS.filter(q => q.flag && answers[q.id]?.value === "yes").length;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: ROSE, borderTopColor: "transparent" }} />
    </div>
  );
  if (!form) return <div className="p-6 text-center text-gray-400">טופס לא נמצא</div>;

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen" dir="rtl">

      <Link to={createPageUrl("LaserHealthForms")}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 mb-5">
        <ArrowRight className="w-4 h-4" /> חזרה לטפסים
      </Link>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-lg font-bold text-gray-900">{form.client_name}</h1>
              <StatusBadge status={form.status} />
            </div>
            <p className="text-sm text-gray-500">{form.client_phone} • {form.client_email}</p>
            <p className="text-xs text-gray-400 mt-1">
              נשלח: {form.sent_date ? new Date(form.sent_date).toLocaleDateString("he-IL") : "—"} •
              נחתם: {form.signed_at ? new Date(form.signed_at).toLocaleDateString("he-IL") : "ממתין"}
            </p>
          </div>
          {flaggedCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 rounded-xl border border-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-sm text-amber-700 font-medium">{flaggedCount} תשובות מסומנות</span>
            </div>
          )}
        </div>

        {/* Treatment details */}
        {(form.treatment_area || form.machine_type) && (
          <div className="mt-3 pt-3 border-t border-gray-100 flex gap-4 text-sm">
            {form.treatment_area && <span className="text-gray-600">אזור: <strong>{form.treatment_area}</strong></span>}
            {form.machine_type   && <span className="text-gray-600">מכשיר: <strong>{form.machine_type}</strong></span>}
          </div>
        )}
      </div>

      {/* Already decided */}
      {form.status === "approved" && (
        <div className="mb-4 p-4 bg-green-50 rounded-xl border border-green-200 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <div>
            <p className="text-sm font-medium text-green-800">טופס מאושר</p>
            {form.reviewer_note && <p className="text-xs text-green-700 mt-0.5">{form.reviewer_note}</p>}
          </div>
        </div>
      )}
      {form.status === "rejected" && (
        <div className="mb-4 p-4 bg-red-50 rounded-xl border border-red-200 flex items-center gap-3">
          <XCircle className="w-5 h-5 text-red-600" />
          <div>
            <p className="text-sm font-medium text-red-800">טופס נדחה</p>
            {form.reviewer_note && <p className="text-xs text-red-700 mt-0.5">{form.reviewer_note}</p>}
          </div>
        </div>
      )}

      {/* Medical Questionnaire */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4" style={{ color: ROSE }} />
          <h2 className="font-semibold text-gray-800">שאלון רפואי</h2>
        </div>
        {Object.entries(groupedQuestions).map(([section, qs]) => (
          <div key={section} className="mb-5">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 pb-1 border-b border-gray-100">
              {section}
            </h3>
            {qs.map(q => <QuestionRow key={q.id} q={q} answer={answers[q.id]} />)}
          </div>
        ))}
      </div>

      {/* Declarations check */}
      {form.declarations_confirmed && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4" style={{ color: ROSE }} />
            <h2 className="font-semibold text-gray-800 text-sm">הצהרות לקוח</h2>
          </div>
          <div className="flex items-center gap-2 text-sm text-green-700">
            <CheckCircle className="w-4 h-4" />
            כל ההצהרות אושרו על ידי הלקוח
          </div>
          {form.signature_name && (
            <p className="text-xs text-gray-500 mt-1">חתם/ה: {form.signature_name} • {form.signed_at ? new Date(form.signed_at).toLocaleDateString("he-IL") : ""}</p>
          )}
        </div>
      )}

      {/* Approval Panel */}
      {["flagged", "signed", "completed"].includes(form.status) && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 sticky bottom-4">
          <h2 className="font-semibold text-gray-800 mb-3 text-sm">החלטה</h2>
          <textarea value={note} onChange={e => setNote(e.target.value)}
            placeholder="הערות לאישור/דחייה (אופציונלי)..."
            rows={2}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:border-rose-300 resize-none"
          />
          <div className="flex gap-3">
            <button onClick={() => updateStatus("approved")} disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-medium text-sm disabled:opacity-60"
              style={{ background: "#10B981" }}>
              <CheckCircle className="w-4 h-4" />
              {saving ? "שומר..." : "אשר טופס — התחל טיפולים"}
            </button>
            <button onClick={() => updateStatus("rejected")} disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-200 text-red-600 font-medium text-sm hover:bg-red-50 disabled:opacity-60">
              <XCircle className="w-4 h-4" />
              {saving ? "שומר..." : "דחה טופס"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
