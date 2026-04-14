import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { FORM_STATUSES, ROSE, ROSE_LIGHT, ROSE_BORDER } from "@/api/laserEntities";
import { FileText, Package, Calendar, CheckCircle, AlertTriangle, Lock, ArrowLeft, Shield } from "lucide-react";

function StatusBadge({ status }) {
  const s = FORM_STATUSES[status] || { label: "ממתין", color: "bg-gray-100 text-gray-500", dot: "bg-gray-300" };
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium ${s.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function BlockedBanner() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-amber-800">פעולה נדרשת לפני תחילת טיפולים</p>
        <p className="text-xs text-amber-600 mt-0.5">
          יש להשלים את הצהרת הבריאות ולקבל אישור הצוות לפני קביעת טיפולים
        </p>
      </div>
    </div>
  );
}

export default function LaserClientPortal() {
  const location = useLocation();
  const params   = new URLSearchParams(location.search);
  const token    = params.get("token");
  const custId   = params.get("cid");

  const [customer, setCustomer] = useState(null);
  const [form, setForm]         = useState(null);
  const [deal, setDeal]         = useState(null);
  const [treatments, setTx]     = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!custId) { setLoading(false); return; }
    Promise.all([
      base44.entities.LaserCustomer?.get?.(custId)             ?? Promise.resolve(null),
      base44.entities.HealthForm?.list?.("-created_date", 50)  ?? Promise.resolve([]),
      base44.entities.Deal?.list?.("-created_date", 50)        ?? Promise.resolve([]),
      base44.entities.Treatment?.list?.("-scheduled_date", 50) ?? Promise.resolve([]),
    ]).then(([c, forms, deals, tx]) => {
      setCustomer(c);
      setForm(forms.find(f => f.customer_id === custId) || null);
      setDeal(deals.find(d => d.customer_id === custId) || null);
      setTx(tx.filter(t => t.customer_id === custId).slice(0, 5));
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [custId]);

  const formApproved = form?.status === "approved";
  const done  = deal?.sessions_done  || 0;
  const total = deal?.sessions_total || 0;
  const pct   = total > 0 ? Math.round((done / total) * 100) : 0;

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: ROSE, borderTopColor: "transparent" }} />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50" dir="rtl">

      {/* Header */}
      <div className="px-4 pt-8 pb-4 text-center">
        <div className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center shadow-md"
          style={{ background: ROSE }}>
          <span className="text-2xl font-bold text-white">R</span>
        </div>
        <h1 className="text-2xl font-bold" style={{ color: ROSE }}>רוית ביוטי</h1>
        <p className="text-sm text-gray-500 mt-0.5">Ravit Beauty — הסרת שיער בלייזר</p>
        {customer && (
          <p className="text-sm text-gray-700 font-medium mt-2">שלום, {customer.full_name} 👋</p>
        )}
      </div>

      <div className="max-w-lg mx-auto px-4 pb-10 space-y-4">

        {/* No token / not found */}
        {!custId && (
          <div className="text-center py-12">
            <Lock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">קישור לא תקין — פנה/י לקליניקה</p>
          </div>
        )}

        {custId && (
          <>
            {/* Block banner if form not approved */}
            {!formApproved && <BlockedBanner />}

            {/* Health Form Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4" style={{ color: ROSE }} />
                <h2 className="font-semibold text-gray-800">הצהרת בריאות</h2>
              </div>

              {!form || form.status === "draft" ? (
                <div>
                  <p className="text-sm text-gray-600 mb-3">יש להשלים ולחתום על הצהרת הבריאות לפני תחילת הטיפולים</p>
                  <a href={createPageUrl("LaserHealthFormWizard") + (custId ? `?cid=${custId}` : "")}>
                    <button className="w-full py-3 rounded-xl text-white font-semibold text-sm"
                      style={{ background: ROSE }}>
                      מלא/י הצהרת בריאות &larr;
                    </button>
                  </a>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">סטטוס</span>
                    <StatusBadge status={form.status} />
                  </div>
                  {form.status === "approved" && (
                    <div className="flex items-center gap-2 p-2.5 bg-green-50 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <p className="text-xs text-green-700 font-medium">מאושר — ניתן להתחיל טיפולים!</p>
                    </div>
                  )}
                  {form.status === "flagged" && (
                    <div className="flex items-center gap-2 p-2.5 bg-amber-50 rounded-lg">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <p className="text-xs text-amber-700">הטופס בבדיקה — הצוות יצור איתך קשר בקרוב</p>
                    </div>
                  )}
                  {form.status === "signed" && (
                    <p className="text-xs text-gray-500">נחתם ✓ ממתין לאישור הצוות</p>
                  )}
                </div>
              )}
            </div>

            {/* Deal / Package Card */}
            {deal && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Package className="w-4 h-4" style={{ color: ROSE }} />
                  <h2 className="font-semibold text-gray-800">חבילת הטיפולים שלי</h2>
                </div>
                <p className="text-sm font-medium text-gray-700 mb-3">{deal.treatment_type}</p>
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{done} / {total} טיפולים</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, background: pct === 100 ? "#10B981" : ROSE }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1.5">נותרו: {Math.max(0, total - done)} טיפולים</p>
                </div>
              </div>
            )}

            {/* Upcoming / Recent Treatments */}
            {treatments.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Calendar className="w-4 h-4" style={{ color: ROSE }} />
                  <h2 className="font-semibold text-gray-800">טיפולים אחרונים</h2>
                </div>
                <div className="space-y-2">
                  {treatments.map(t => (
                    <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-gray-50">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${t.status==="completed"?"bg-green-400":"bg-blue-400"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-700">{t.treatment_area}</p>
                        <p className="text-xs text-gray-400">{t.scheduled_date}</p>
                      </div>
                      <span className="text-xs text-gray-400">{t.status==="completed"?"הושלם":"מתוכנן"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CTA if approved */}
            {formApproved && !deal && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 text-center">
                <p className="text-sm text-gray-600 mb-3">מוכנה להתחיל? צרי קשר לקביעת טיפול</p>
                <a href="tel:+972" className="inline-block px-6 py-2.5 rounded-xl text-white font-medium text-sm"
                  style={{ background: ROSE }}>
                  חייגי עכשיו
                </a>
              </div>
            )}

            {/* Footer */}
            <div className="text-center pt-2 pb-4">
              <div className="flex items-center justify-center gap-1 text-xs text-gray-400">
                <Shield className="w-3 h-3" />
                המידע שלך מוגן ומאובטח | רוית ביוטי
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
