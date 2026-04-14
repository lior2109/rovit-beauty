import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { MEDICAL_QUESTIONS, DECLARATIONS, TREATMENT_AREAS, FLAGGING_QUESTION_IDS, ROSE, ROSE_LIGHT } from "@/api/laserEntities";
import { CheckCircle, AlertTriangle, Shield } from "lucide-react";
import toast from "react-hot-toast";

const STEPS = ["פרטים אישיים","פרטי טיפול","שאלון רפואי","גילוי סיכונים","הצהרות","חתימה"];
const RISK_TEXT = `טיפול לייזר להסרת שיער עשוי לגרום ל:\n• אדמומיות / Redness\n• רגישות / Sensitivity\n• כוויות קלות / Mild burns\n• שינויי פיגמנטציה / Pigmentation changes\n• גירוי זמני / Temporary irritation\n\nהתוצאות עשויות להשתנות בהתאם ל:\n• סוג עור | סוג שיער | מצב הורמונלי | עמידה בהוראות`;

// ── Signature Pad ────────────────────────────────────────────────────────────
function SignaturePad({ onChange }) {
  const canvasRef = useRef(null);
  const drawing   = useRef(false);
  const lastPos   = useRef(null);

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const src  = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - rect.left) * (canvasRef.current.width / rect.width),
             y: (src.clientY - rect.top)  * (canvasRef.current.height / rect.height) };
  };
  const start = (e) => { drawing.current = true; lastPos.current = getPos(e); };
  const draw  = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext("2d");
    const pos = getPos(e);
    ctx.beginPath(); ctx.strokeStyle = "#1A1A2E"; ctx.lineWidth = 2.5;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y); ctx.stroke();
    lastPos.current = pos;
    onChange(canvasRef.current.toDataURL());
  };
  const stop = () => { drawing.current = false; };
  const clear = () => {
    canvasRef.current.getContext("2d").clearRect(0, 0, 500, 180);
    onChange(null);
  };

  return (
    <div className="relative">
      <canvas ref={canvasRef} width={500} height={180}
        className="w-full rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 cursor-crosshair touch-none"
        onMouseDown={start} onMouseMove={draw} onMouseUp={stop} onMouseLeave={stop}
        onTouchStart={start} onTouchMove={draw} onTouchEnd={stop} />
      <button type="button" onClick={clear}
        className="absolute top-2 left-2 text-xs text-gray-400 bg-white border border-gray-200 rounded-lg px-2 py-1 hover:bg-gray-50">
        נקה
      </button>
    </div>
  );
}

// ── Yes/No Question ──────────────────────────────────────────────────────────
function QuestionCard({ q, answer, onChange }) {
  const isYes  = answer?.value === "yes";
  const isFlag = isYes && q.flag;
  return (
    <div className={`rounded-xl p-4 border mb-3 ${isFlag ? "border-amber-300 bg-amber-50" : "border-gray-100 bg-white"}`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-800">{q.he}</p>
          <p className="text-xs text-gray-400">{q.en}</p>
          {isFlag && (
            <div className="flex items-center gap-1 mt-1 text-xs text-amber-600">
              <AlertTriangle className="w-3 h-3" /> תשובה זו תסמן את הטופס לבדיקת הצוות
            </div>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          {["yes","no"].map(v => (
            <button key={v} type="button"
              onClick={() => onChange(q.id, { ...answer, value: v })}
              className={`w-14 py-1.5 rounded-lg text-sm font-semibold border transition-all ${
                answer?.value === v
                  ? v === "yes"
                    ? "text-white border-transparent" + (isFlag ? " bg-amber-500" : "")
                    : "bg-gray-700 text-white border-transparent"
                  : "border-gray-200 text-gray-500 bg-white hover:bg-gray-50"
              }`}
              style={answer?.value === v && v === "yes" && !isFlag ? { background: ROSE, borderColor: ROSE } : {}}>
              {v === "yes" ? "כן" : "לא"}
            </button>
          ))}
        </div>
      </div>
      {isYes && (
        <textarea value={answer?.notes || ""} onChange={e => onChange(q.id, { ...answer, notes: e.target.value })}
          placeholder="הערות (אופציונלי)..." rows={1}
          className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white resize-none focus:outline-none focus:border-rose-300" />
      )}
    </div>
  );
}

// ── Step Indicator ────────────────────────────────────────────────────────────
function StepBar({ step }) {
  return (
    <div className="flex items-center justify-center gap-1 mb-6">
      {STEPS.map((s, i) => (
        <div key={i} className="flex items-center gap-1">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
            i < step ? "text-white" : i === step ? "text-white ring-2 ring-offset-1" : "bg-gray-100 text-gray-400"
          }`}
          style={i <= step ? { background: ROSE, ringColor: ROSE } : {}}>
            {i < step ? "✓" : i + 1}
          </div>
          {i < STEPS.length - 1 && (
            <div className={`h-0.5 w-4 rounded ${i < step ? "" : "bg-gray-200"}`}
              style={i < step ? { background: ROSE } : {}} />
          )}
        </div>
      ))}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function LaserHealthFormWizard() {
  const location = useLocation();
  const formId   = new URLSearchParams(location.search).get("form_id");

  const [step, setStep]   = useState(0);
  const [client, setCl]   = useState({ full_name:"",id_number:"",phone:"",email:"",dob:"",address:"" });
  const [treat, setTreat] = useState({ treatment_area:"", machine_type:"", start_date: new Date().toISOString().split("T")[0] });
  const [answers, setAns] = useState({});   // { qId: { value, notes } }
  const [decl, setDecl]   = useState({});   // { declId: bool }
  const [sigName, setSigN]= useState("");
  const [sigData, setSigD]= useState(null);
  const [saving, setSaving] = useState(false);
  const [submitted, setDone] = useState(false);
  const [errors, setErrors]= useState({});

  const sections = [...new Set(MEDICAL_QUESTIONS.map(q => q.section))];

  const setAnswer = (id, val) => setAns(p => ({ ...p, [id]: val }));

  const validateStep = () => {
    const e = {};
    if (step === 0) {
      if (!client.full_name) e.full_name = "שדה חובה";
      if (!client.phone)     e.phone     = "שדה חובה";
      if (!client.email)     e.email     = "שדה חובה";
      if (!client.dob)       e.dob       = "שדה חובה";
    }
    if (step === 1 && !treat.treatment_area) e.treatment_area = "שדה חובה";
    if (step === 2) {
      MEDICAL_QUESTIONS.forEach(q => { if (!answers[q.id]?.value) e[q.id] = "חובה לענות"; });
    }
    if (step === 4) {
      DECLARATIONS.forEach(d => { if (!decl[d.id]) e[d.id] = "חובה לאשר"; });
    }
    if (step === 5) {
      if (!sigName) e.sigName = "חובה לאשר שם";
      if (!sigData) e.sigData = "חובה לחתום";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validateStep()) setStep(s => s + 1); else toast.error("יש למלא את כל השדות הנדרשים"); };
  const prev = () => setStep(s => s - 1);

  const submit = async () => {
    if (!validateStep()) return toast.error("יש לחתום ולאשר את כל ההצהרות");
    setSaving(true);
    try {
      const flaggedQs = MEDICAL_QUESTIONS.filter(q => q.flag && answers[q.id]?.value === "yes");
      const flagged   = flaggedQs.length > 0;
      const status    = flagged ? "flagged" : "signed";

      const payload = {
        ...client, ...treat, status,
        flagged_reasons: flaggedQs.map(q => q.he).join(", ") || null,
        declarations_confirmed: true,
        signature_name: sigName, signature_data: sigData,
        signed_at: new Date().toISOString(),
        ip_address: "logged-server-side",
        answers_json: JSON.stringify(answers),
        updated_date: new Date().toISOString(),
      };

      if (formId) {
        await base44.entities.HealthForm.update(formId, payload);
      } else {
        await base44.entities.HealthForm.create({ ...payload, created_date: new Date().toISOString() });
      }
      setDone(true);
    } catch (err) {
      toast.error("שגיאה בשמירת הטופס"); console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (submitted) return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-white flex items-center justify-center p-6" dir="rtl">
      <div className="text-center max-w-sm">
        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: ROSE_LIGHT }}>
          <CheckCircle className="w-10 h-10" style={{ color: ROSE }} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">הטופס הוגש בהצלחה</h1>
        <p className="text-gray-500 text-sm">תודה! הצוות שלנו יעבור על הטופס ויצור איתך קשר בקרוב.</p>
        <div className="mt-4 text-sm text-gray-400">
          <Shield className="w-4 h-4 inline-block ml-1" /> המידע שלך מאובטח ומוצפן
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3 shadow-sm">
        <div className="max-w-lg mx-auto">
          <h1 className="text-center font-bold text-gray-900" style={{ color: ROSE }}>
            רוית ביוטי — הצהרת בריאות
          </h1>
          <p className="text-center text-xs text-gray-400 mb-3">שלב {step + 1} מתוך {STEPS.length} — {STEPS[step]}</p>
          <StepBar step={step} />
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 pb-28">

        {/* ── Step 0: Client Details ─────────────────────────────────────────── */}
        {step === 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold text-gray-800">פרטים אישיים</h2>
            {[
              { k:"full_name", l:"שם מלא *",   t:"text",   req:true },
              { k:"id_number", l:"ת.ז.",        t:"text",   req:false},
              { k:"phone",     l:"טלפון *",     t:"tel",    req:true },
              { k:"email",     l:"אימייל *",    t:"email",  req:true },
              { k:"dob",       l:"תאריך לידה *",t:"date",   req:true },
              { k:"address",   l:"כתובת",       t:"text",   req:false},
            ].map(f => (
              <div key={f.k}>
                <label className="text-xs font-medium text-gray-600 block mb-1">{f.l}</label>
                <input type={f.t} value={client[f.k]} required={f.req}
                  onChange={e => { setCl(p => ({...p, [f.k]: e.target.value})); setErrors(p => ({...p,[f.k]:null})); }}
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none transition-colors ${
                    errors[f.k] ? "border-red-300 bg-red-50" : "border-gray-200 focus:border-rose-300"
                  }`} />
                {errors[f.k] && <p className="text-xs text-red-500 mt-0.5">{errors[f.k]}</p>}
              </div>
            ))}
          </div>
        )}

        {/* ── Step 1: Treatment Details ──────────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold text-gray-800">פרטי טיפול</h2>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">אזור טיפול *</label>
              <select value={treat.treatment_area}
                onChange={e => { setTreat(p=>({...p,treatment_area:e.target.value})); setErrors(p=>({...p,treatment_area:null})); }}
                className={`w-full border rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none ${errors.treatment_area?"border-red-300":"border-gray-200"}`}>
                <option value="">— בחר אזור —</option>
                {TREATMENT_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
              {errors.treatment_area && <p className="text-xs text-red-500 mt-0.5">{errors.treatment_area}</p>}
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">תאריך התחלה</label>
              <input type="date" value={treat.start_date} readOnly
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-gray-50 text-gray-500" />
            </div>
          </div>
        )}

        {/* ── Step 2: Medical Questionnaire ─────────────────────────────────── */}
        {step === 2 && (
          <div>
            <h2 className="text-base font-bold text-gray-800 mb-3">שאלון רפואי</h2>
            <p className="text-xs text-gray-500 mb-4">ענה על כל השאלות. תשובות עם ⚠ יסומנו לבדיקת הצוות.</p>
            {sections.map(sec => (
              <div key={sec} className="mb-5">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">{sec}</h3>
                {MEDICAL_QUESTIONS.filter(q => q.section === sec).map(q => (
                  <QuestionCard key={q.id} q={q} answer={answers[q.id]} onChange={setAnswer} />
                ))}
              </div>
            ))}
          </div>
        )}

        {/* ── Step 3: Risk Disclosure ────────────────────────────────────────── */}
        {step === 3 && (
          <div>
            <h2 className="text-base font-bold text-gray-800 mb-3">גילוי סיכונים</h2>
            <div className="rounded-xl border p-4 text-sm text-gray-700 leading-relaxed whitespace-pre-line"
              style={{ background: ROSE_LIGHT, borderColor: "#E8B4C0" }}>
              <Shield className="w-5 h-5 mb-2" style={{ color: ROSE }} />
              {RISK_TEXT}
            </div>
            <p className="text-xs text-gray-400 mt-3 text-center">קרא/י בעיון לפני המשך</p>
          </div>
        )}

        {/* ── Step 4: Declarations ──────────────────────────────────────────── */}
        {step === 4 && (
          <div>
            <h2 className="text-base font-bold text-gray-800 mb-3">הצהרות</h2>
            <div className="space-y-2">
              {DECLARATIONS.map(d => (
                <label key={d.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    decl[d.id] ? "border-green-300 bg-green-50" : errors[d.id] ? "border-red-300 bg-red-50" : "border-gray-200 bg-white"
                  }`}>
                  <input type="checkbox" checked={!!decl[d.id]}
                    onChange={e => { setDecl(p=>({...p,[d.id]:e.target.checked})); setErrors(p=>({...p,[d.id]:null})); }}
                    className="mt-0.5 flex-shrink-0 accent-rose-500" />
                  <div>
                    <p className="text-sm text-gray-800">{d.he}</p>
                    <p className="text-xs text-gray-400">{d.en}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 5: Signature ─────────────────────────────────────────────── */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-gray-800">חתימה דיגיטלית</h2>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">אשר/י שמך המלא *</label>
              <input value={sigName} onChange={e => { setSigN(e.target.value); setErrors(p=>({...p,sigName:null})); }}
                className={`w-full border rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none ${errors.sigName?"border-red-300":"border-gray-200 focus:border-rose-300"}`}
                placeholder="שם מלא" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-2">חתימה *</label>
              <SignaturePad onChange={setSigD} />
              {errors.sigData && <p className="text-xs text-red-500 mt-1">חובה לחתום</p>}
            </div>
            <div className="text-xs text-gray-400 bg-gray-50 rounded-lg p-3 space-y-0.5">
              <p>תאריך: {new Date().toLocaleDateString("he-IL")}</p>
              <p className="flex items-center gap-1"><Shield className="w-3 h-3" /> מאובטח ומוצפן — גרסה בלתי ניתנת לשינוי</p>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 shadow-lg">
        <div className="max-w-lg mx-auto flex gap-3">
          {step > 0 && (
            <button type="button" onClick={prev}
              className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-medium text-sm">
              חזרה
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={next}
              className="flex-1 py-3 rounded-xl text-white font-semibold text-sm"
              style={{ background: ROSE }}>
              המשך →
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={saving}
              className="flex-1 py-3 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              style={{ background: ROSE }}>
              {saving ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              {saving ? "שומר..." : "הגש וחתום על הטופס"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
