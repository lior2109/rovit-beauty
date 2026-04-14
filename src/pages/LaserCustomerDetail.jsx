import { useState, useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { FORM_STATUSES, DEAL_STATUSES, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import {
  ArrowRight, User, FileText, Package, Calendar, AlertTriangle,
  CheckCircle, Clock, Phone, Mail, MapPin, Edit2, Send,
} from "lucide-react";
import toast from "react-hot-toast";

function FormBadge({ status }) {
  const s = FORM_STATUSES[status] || { label: "אין טופס", color: "bg-gray-100 text-gray-400", dot: "bg-gray-300" };
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium ${s.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 py-2">
      <Icon className="w-4 h-4 text-gray-400 flex-shrink-0" />
      <span className="text-xs text-gray-500 w-24 flex-shrink-0">{label}</span>
      <span className="text-sm text-gray-800">{value}</span>
    </div>
  );
}

export default function LaserCustomerDetail() {
  const location = useLocation();
  const id = new URLSearchParams(location.search).get("id");

  const [customer, setCustomer] = useState(null);
  const [form, setForm]         = useState(null);
  const [deal, setDeal]         = useState(null);
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      base44.entities.LaserCustomer?.get?.(id)             ?? Promise.resolve(null),
      base44.entities.HealthForm?.list?.("-created_date", 100)  ?? Promise.resolve([]),
      base44.entities.Deal?.list?.("-created_date", 100)        ?? Promise.resolve([]),
      base44.entities.Treatment?.list?.("-scheduled_date", 100) ?? Promise.resolve([]),
    ]).then(([c, forms, deals, tx]) => {
      setCustomer(c);
      setForm(forms.find(f => f.customer_id === id) || null);
      setDeal(deals.find(d => d.customer_id === id) || null);
      setTreatments(tx.filter(t => t.customer_id === id));
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const sendForm = async () => {
    try {
      await base44.entities.HealthForm.create({
        customer_id: id, client_name: customer.full_name,
        client_phone: customer.phone, client_email: customer.email,
        status: "sent", sent_date: new Date().toISOString(),
      });
      toast.success("טופס נשלח ללקוח");
    } catch { toast.error("שגיאה בשליחת טופס"); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: ROSE, borderTopColor: "transparent" }} />
    </div>
  );
  if (!customer) return <div className="p-6 text-center text-gray-400">לא נמצא לקוח</div>;

  const done = deal?.sessions_done || 0;
  const total = deal?.sessions_total || 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="p-4 lg:p-6 bg-gray-50 min-h-screen" dir="rtl">

      {/* Back */}
      <Link to={createPageUrl("LaserCustomers")}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 mb-5">
        <ArrowRight className="w-4 h-4" /> חזרה ללקוחות
      </Link>

      {/* Profile Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4 flex items-start gap-4">
        <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white flex-shrink-0"
          style={{ background: ROSE }}>
          {customer.full_name?.[0] || "?"}
        </div>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">{customer.full_name}</h1>
          <div className="mt-2 space-y-0">
            <InfoRow icon={Phone} label="טלפון"  value={customer.phone} />
            <InfoRow icon={Mail}  label="אימייל" value={customer.email} />
            <InfoRow icon={MapPin} label="כתובת" value={customer.address} />
          </div>
        </div>
        <div className="flex flex-col gap-2 flex-shrink-0">
          {!form || form.status === "draft" ? (
            <button onClick={sendForm}
              className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg text-white"
              style={{ background: ROSE }}>
              <Send className="w-3 h-3" /> שלח טופס בריאות
            </button>
          ) : (
            <FormBadge status={form?.status} />
          )}
          {form && ["flagged","signed"].includes(form.status) && (
            <Link to={createPageUrl("LaserHealthFormReview") + `?id=${form.id}`}>
              <button className="w-full flex items-center gap-2 text-xs px-3 py-2 rounded-lg border border-amber-300 text-amber-700 bg-amber-50">
                <AlertTriangle className="w-3 h-3" /> בדוק טופס
              </button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">

        {/* Health Form Card */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4" style={{ color: ROSE }} />
            <h2 className="font-semibold text-gray-800 text-sm">הצהרת בריאות</h2>
          </div>
          {form ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">סטטוס</span>
                <FormBadge status={form.status} />
              </div>
              {form.flagged_reasons && (
                <div className="flex items-start gap-2 p-2 bg-amber-50 rounded-lg border border-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700">{form.flagged_reasons}</p>
                </div>
              )}
              {form.status === "approved" && (
                <div className="flex items-center gap-2 p-2 bg-green-50 rounded-lg">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <p className="text-xs text-green-700">טופס מאושר — ניתן להתחיל טיפולים</p>
                </div>
              )}
              <p className="text-xs text-gray-400">
                נשלח: {form.sent_date ? new Date(form.sent_date).toLocaleDateString("he-IL") : "—"}
              </p>
            </div>
          ) : (
            <div className="text-center py-6">
              <FileText className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400">טרם נשלח טופס</p>
            </div>
          )}
        </div>

        {/* Deal / Package Card */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4" style={{ color: ROSE }} />
              <h2 className="font-semibold text-gray-800 text-sm">חבילת טיפולים</h2>
            </div>
            <Link to={createPageUrl("LaserDeals")}>
              <button className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 text-gray-600">
                ניהול
              </button>
            </Link>
          </div>
          {deal ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-800">{deal.treatment_type}</p>
              <div>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>{done} / {total} טיפולים</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct===100 ? "#10B981" : ROSE }} />
                </div>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>נותרו: {Math.max(0, total-done)} טיפולים</span>
                <span>₪{(deal.price_total||0).toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <Package className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400">אין חבילה פעילה</p>
              <Link to={createPageUrl("LaserDeals")}>
                <button className="mt-2 text-xs px-3 py-1.5 rounded-lg text-white" style={{ background: ROSE }}>
                  צור חבילה
                </button>
              </Link>
            </div>
          )}
        </div>

        {/* Treatment History */}
        <div className="md:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4" style={{ color: ROSE }} />
            <h2 className="font-semibold text-gray-800 text-sm">היסטוריית טיפולים</h2>
          </div>
          {treatments.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400">אין טיפולים עדיין</p>
            </div>
          ) : (
            <div className="space-y-2">
              {treatments.map(t => (
                <div key={t.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    t.status === "completed" ? "bg-green-400" :
                    t.status === "cancelled" ? "bg-red-400" : "bg-blue-400"
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{t.treatment_area || "טיפול"}</p>
                    <p className="text-xs text-gray-500">
                      {t.scheduled_date} • {t.therapist_name || "—"}
                      {t.notes ? ` • ${t.notes}` : ""}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {t.status === "completed" ? "הושלם" : t.status === "cancelled" ? "בוטל" : "מתוכנן"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
