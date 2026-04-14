import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { X, ChevronRight, Check, Loader2, Sparkles, Upload, Trash2, ArrowLeft } from "lucide-react";

// ─── Question definitions ───────────────────────────────────────────────────

const QUESTIONS = [
  {
    id: "welcome",
    type: "welcome",
  },
  {
    id: "name",
    type: "input",
    title: "מה שם העסק?",
    subtitle: "זה יופיע בכל הפוסטים שניצור",
    key: "name",
    placeholder: "שם העסק",
    required: true,
  },
  {
    id: "industry",
    type: "input",
    title: "באיזה תחום?",
    subtitle: "ייעזר ל-AI להבין את הסביבה שלכם",
    key: "industry",
    placeholder: 'קוסמטיקה, מסעדה, עורך דין, פיטנס...',
  },
  {
    id: "pitch",
    type: "textarea",
    title: "במשפט אחד — מה אתם עושים?",
    subtitle: "כאילו אתם מסבירים לחבר",
    key: "pitch",
    placeholder: "אנחנו עוזרים ל... / אנחנו מוכרים... / אנחנו נותנים שירות של...",
  },
  {
    id: "target_audience",
    type: "textarea",
    title: "מי הלקוח שלכם?",
    subtitle: "גיל, מגדר, מיקום, מה מעניין אותו",
    key: "target_audience",
    placeholder: "נשים 30-50 מהמרכז, אמהות שעובדות, מחפשות...",
  },
  {
    id: "unique_value",
    type: "textarea",
    title: "מה מייחד אתכם מהמתחרים?",
    subtitle: "למה לקוח יבחר בכם ספציפית?",
    qaKey: "unique_value",
    placeholder: "אנחנו היחידים ש... / אצלנו תמיד...",
  },
  {
    id: "content_goals",
    type: "chips_single",
    title: "מה המטרה של הסושיאל מדיה שלכם?",
    qaKey: "content_goals",
    options: [
      { value: "sales", label: "מכירות" },
      { value: "awareness", label: "מודעות למותג" },
      { value: "community", label: "בניית קהילה" },
      { value: "service", label: "שירות לקוחות" },
      { value: "all", label: "כל אלה" },
    ],
  },
  {
    id: "tone",
    type: "chips_single",
    title: "מה הטון שלכם?",
    subtitle: "איך אתם מדברים עם הקהל",
    key: "brand_voice",
    options: [
      { value: "professional", label: "מקצועי ורציני" },
      { value: "casual", label: "שיחתי וחברותי" },
      { value: "humorous", label: "הומוריסטי ומשעשע" },
      { value: "inspirational", label: "מעורר השראה" },
      { value: "direct", label: "ישיר ולעניין" },
    ],
  },
  {
    id: "platforms",
    type: "chips_multi",
    title: "באיזה רשתות אתם רוצים לפרסם?",
    key: "platforms",
    options: [
      { value: "instagram", label: "Instagram" },
      { value: "facebook", label: "Facebook" },
      { value: "telegram", label: "Telegram" },
    ],
  },
  {
    id: "contact",
    type: "contact",
    title: "פרטי יצירת קשר",
    subtitle: "יופיעו בפוסטים שמזמינים לפעולה",
    optional: true,
  },
  {
    id: "avoid",
    type: "textarea",
    title: "מה להימנע ממנו?",
    subtitle: "נושאים, מתחרים, סגנונות שאין לציין",
    qaKey: "what_to_avoid",
    placeholder: "לא לדבר על מחירים / לא להזכיר...",
    optional: true,
  },
  {
    id: "visual",
    type: "visual",
    title: "זהות ויזואלית",
    subtitle: "לוגו וצבעי מותג (לא חובה)",
    optional: true,
  },
  {
    id: "summary",
    type: "ai_summary",
    title: "מכינים את פרופיל המותג שלכם...",
  },
];

// ─── Component ───────────────────────────────────────────────────────────────

export default function BrandWizard({ client, onClose, onSave }) {
  const [qIndex, setQIndex] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [direction, setDirection] = useState("forward");
  const [saving, setSaving] = useState(false);
  const [analyzingAI, setAnalyzingAI] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newColor, setNewColor] = useState("#6d28d9");

  const [form, setForm] = useState({
    name: "", industry: "", pitch: "", website_url: "",
    brand_voice: "", target_audience: "", platforms: [],
    logo_url: "", brand_colors: ["#6d28d9", "#4f46e5"],
    business_qa: {}, brand_profile_summary: "",
    contact_phone: "", contact_email: "", contact_name: "", contact_address: "",
    status: "active", timezone: "Asia/Jerusalem", preferred_language: "hebrew",
    ...client,
  });

  const textareaRef = useRef(null);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const setQA = (key, val) => setForm(f => ({ ...f, business_qa: { ...f.business_qa, [key]: val } }));

  const totalSteps = QUESTIONS.length;
  const q = QUESTIONS[qIndex];
  const progress = Math.round((qIndex / (totalSteps - 1)) * 100);

  // Auto-focus textarea/input
  useEffect(() => {
    if (textareaRef.current) {
      setTimeout(() => textareaRef.current?.focus(), 200);
    }
  }, [qIndex]);

  // Auto-generate AI summary when reaching that step
  useEffect(() => {
    if (q.id === "summary" && !form.brand_profile_summary && !analyzingAI) {
      analyzeWithAI();
    }
  }, [qIndex]);

  const getValue = (question) => {
    if (question.qaKey) return form.business_qa?.[question.qaKey] || "";
    if (question.key) return form[question.key] ?? "";
    return "";
  };

  const setValue = (question, val) => {
    if (question.qaKey) setQA(question.qaKey, val);
    else if (question.key) set(question.key, val);
  };

  const canAdvance = () => {
    if (q.required) return !!getValue(q).trim();
    return true;
  };

  const goNext = () => {
    if (animating) return;
    setDirection("forward");
    setAnimating(true);
    setTimeout(() => {
      setQIndex(i => Math.min(i + 1, totalSteps - 1));
      setAnimating(false);
    }, 180);
  };

  const goBack = () => {
    if (qIndex === 0 || animating) return;
    setDirection("back");
    setAnimating(true);
    setTimeout(() => {
      setQIndex(i => Math.max(i - 1, 0));
      setAnimating(false);
    }, 180);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = { ...form };
      if (client?.id) {
        await base44.entities.Client.update(client.id, data);
      } else {
        await base44.entities.Client.create({ ...data, serial_number: String(Math.floor(1000 + Math.random() * 9000)) });
      }
      onSave();
    } finally {
      setSaving(false);
    }
  };

  const analyzeWithAI = async () => {
    setAnalyzingAI(true);
    const qa = Object.entries(form.business_qa || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");
    const prompt = `אתה מומחה מיתוג ושיווק דיגיטלי. בנה פרופיל מותג מקצועי עבור "${form.name}" שישמש לייצור תוכן.

פרטי העסק:
- תחום: ${form.industry}
- תיאור: ${form.pitch || form.business_qa?.what_do_you_sell || ""}
- קהל יעד: ${form.target_audience}
- טון: ${form.brand_voice}
- צבעי מותג: ${(form.brand_colors || []).join(", ")}

שאלון:
${qa}

כתוב פרופיל מפורט הכולל:
1. תיאור העסק ומה הוא מציע
2. קהל יעד מדויק
3. USP — יתרון ייחודי
4. טון ווייס
5. נושאי תוכן מומלצים
6. מה להימנע
7. טיפים לסגנון ויזואלי

כתוב בעברית, מקצועי ומפורט.`;
    try {
      const res = await base44.integrations.Core.InvokeLLM({ prompt });
      set("brand_profile_summary", res);
    } catch (e) {
      set("brand_profile_summary", "שגיאה בניתוח — תוכל לכתוב ידנית");
    }
    setAnalyzingAI(false);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    set("logo_url", file_url);
    setUploading(false);
  };

  // ── Render question body ────────────────────────────────────────────────────

  const renderQuestion = () => {
    // Welcome
    if (q.type === "welcome") {
      return (
        <div className="text-center space-y-6 py-4">
          <div className="w-16 h-16 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8 text-violet-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">
              {client ? `עורכים את פרופיל ${client.name}` : "בוא נכיר את העסק שלך"}
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed max-w-sm mx-auto">
              נשאל כמה שאלות קצרות — ה-AI ינתח אותן ויבנה פרופיל מותג מלא שישמש לכל הפוסטים
            </p>
          </div>
          <div className="flex items-center justify-center gap-6 text-xs text-gray-500">
            <span>⏱ 3-5 דקות</span>
            <span>💡 {totalSteps - 2} שאלות</span>
            <span>🤖 ניתוח AI בסוף</span>
          </div>
        </div>
      );
    }

    // AI Summary
    if (q.type === "ai_summary") {
      return (
        <div className="space-y-4">
          {analyzingAI ? (
            <div className="flex flex-col items-center justify-center py-10 gap-4">
              <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />
              <p className="text-gray-400 text-sm">ה-AI מנתח את המידע ובונה את פרופיל המותג...</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">ניתן לערוך ידנית</p>
                <button
                  onClick={analyzeWithAI}
                  className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300"
                >
                  <Sparkles className="w-3 h-3" /> רענן
                </button>
              </div>
              <textarea
                value={form.brand_profile_summary}
                onChange={e => set("brand_profile_summary", e.target.value)}
                rows={12}
                className="w-full bg-gray-800/60 border border-gray-700 text-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-600 resize-none leading-relaxed"
              />
            </>
          )}
        </div>
      );
    }

    // Input
    if (q.type === "input") {
      return (
        <input
          ref={textareaRef}
          value={getValue(q)}
          onChange={e => setValue(q, e.target.value)}
          onKeyDown={e => e.key === "Enter" && canAdvance() && goNext()}
          placeholder={q.placeholder}
          className="w-full bg-gray-800/60 border border-gray-700 text-white rounded-xl px-4 py-3 text-base focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 placeholder-gray-600"
        />
      );
    }

    // Textarea
    if (q.type === "textarea") {
      return (
        <textarea
          ref={textareaRef}
          value={getValue(q)}
          onChange={e => setValue(q, e.target.value)}
          placeholder={q.placeholder}
          rows={4}
          className="w-full bg-gray-800/60 border border-gray-700 text-white rounded-xl px-4 py-3 text-base focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 placeholder-gray-600 resize-none leading-relaxed"
        />
      );
    }

    // Single-select chips
    if (q.type === "chips_single") {
      const current = getValue(q);
      return (
        <div className="flex flex-wrap gap-2">
          {q.options.map(opt => (
            <button
              key={opt.value}
              onClick={() => { setValue(q, opt.value); setTimeout(goNext, 250); }}
              className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-all
                ${current === opt.value
                  ? "border-violet-500 bg-violet-600/20 text-violet-300"
                  : "border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      );
    }

    // Multi-select chips
    if (q.type === "chips_multi") {
      const current = (form[q.key] || []);
      return (
        <div className="flex flex-wrap gap-2">
          {q.options.map(opt => (
            <button
              key={opt.value}
              onClick={() => {
                const next = current.includes(opt.value)
                  ? current.filter(v => v !== opt.value)
                  : [...current, opt.value];
                set(q.key, next);
              }}
              className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-all
                ${current.includes(opt.value)
                  ? "border-violet-500 bg-violet-600/20 text-violet-300"
                  : "border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      );
    }

    // Contact details
    if (q.type === "contact") {
      return (
        <div className="space-y-3">
          {[
            { key: "contact_name", placeholder: "שם איש קשר" },
            { key: "contact_phone", placeholder: "טלפון", type: "tel" },
            { key: "contact_email", placeholder: "אימייל", type: "email" },
            { key: "contact_address", placeholder: "כתובת פיזית" },
          ].map(f => (
            <input
              key={f.key}
              value={form[f.key] || ""}
              onChange={e => set(f.key, e.target.value)}
              type={f.type || "text"}
              placeholder={f.placeholder}
              className="w-full bg-gray-800/60 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 placeholder-gray-600"
            />
          ))}
        </div>
      );
    }

    // Visual identity
    if (q.type === "visual") {
      return (
        <div className="space-y-5">
          {/* Logo */}
          <div>
            <p className="text-xs text-gray-400 mb-2">לוגו</p>
            <div className="flex items-center gap-3">
              {form.logo_url ? (
                <div className="relative group">
                  <img src={form.logo_url} alt="logo" className="w-14 h-14 rounded-xl object-contain bg-gray-800 border border-gray-700" />
                  <button
                    onClick={() => set("logo_url", "")}
                    className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ) : (
                <div className="w-14 h-14 rounded-xl bg-gray-800 border border-dashed border-gray-600 flex items-center justify-center text-gray-600 text-xs">לוגו</div>
              )}
              <label className="cursor-pointer flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white px-3 py-2 rounded-lg text-sm transition-colors">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? "מעלה..." : "העלה לוגו"}
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>

          {/* Colors */}
          <div>
            <p className="text-xs text-gray-400 mb-2">צבעי מותג</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {(form.brand_colors || []).map((c, i) => (
                <div key={i} className="flex items-center gap-1.5 bg-gray-800 rounded-lg px-2 py-1 group">
                  <div className="w-5 h-5 rounded" style={{ backgroundColor: c }} />
                  <span className="text-xs text-gray-400">{c}</span>
                  <button
                    onClick={() => set("brand_colors", form.brand_colors.filter((_, idx) => idx !== i))}
                    className="text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={newColor}
                onChange={e => setNewColor(e.target.value)}
                className="w-9 h-9 rounded-lg cursor-pointer bg-transparent border-0 p-0"
              />
              <input
                value={newColor}
                onChange={e => setNewColor(e.target.value)}
                className="w-24 bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-1.5 text-sm focus:outline-none"
              />
              <button
                onClick={() => { set("brand_colors", [...(form.brand_colors || []), newColor]); }}
                className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded-lg text-sm transition-colors"
              >
                הוסף
              </button>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  // ── Layout ──────────────────────────────────────────────────────────────────

  const isSummary = q.type === "ai_summary";
  const isWelcome = q.type === "welcome";
  const isLastQuestion = qIndex === totalSteps - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-lg flex flex-col shadow-2xl"
        style={{ maxHeight: "92vh" }}>

        {/* Top bar */}
        <div className="px-5 pt-5 pb-3 flex items-center justify-between flex-shrink-0">
          {/* Back */}
          <button
            onClick={goBack}
            disabled={qIndex === 0}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-300 disabled:opacity-0 transition-colors"
          >
            <ChevronRight className="w-4 h-4" /> חזרה
          </button>

          {/* Progress */}
          {!isWelcome && (
            <span className="text-xs text-gray-500">
              {qIndex} / {totalSteps - 2}
            </span>
          )}

          {/* Close */}
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress bar */}
        {!isWelcome && (
          <div className="px-5 mb-1 flex-shrink-0">
            <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Content */}
        <div
          className="flex-1 overflow-y-auto px-6 py-5"
          style={{
            opacity: animating ? 0 : 1,
            transform: animating
              ? (direction === "forward" ? "translateX(-12px)" : "translateX(12px)")
              : "translateX(0)",
            transition: "opacity 0.18s ease, transform 0.18s ease",
          }}
        >
          {/* Question header */}
          {!isWelcome && (
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-white mb-1">{q.title}</h3>
              {q.subtitle && <p className="text-sm text-gray-500">{q.subtitle}</p>}
              {q.optional && <span className="text-xs text-gray-600 mt-0.5 block">אופציונלי</span>}
            </div>
          )}

          {renderQuestion()}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 pt-3 border-t border-gray-800/60 flex items-center justify-between flex-shrink-0">
          {q.optional && !isLastQuestion ? (
            <button onClick={goNext} className="text-sm text-gray-500 hover:text-gray-400 transition-colors">
              דלג →
            </button>
          ) : <div />}

          <div className="flex items-center gap-3">
            {isLastQuestion ? (
              <button
                onClick={handleSave}
                disabled={saving || analyzingAI}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? "שומר..." : "שמור לקוח"}
              </button>
            ) : (
              <button
                onClick={isWelcome ? goNext : (canAdvance() ? goNext : undefined)}
                disabled={!isWelcome && !canAdvance() && q.required}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all
                  ${(isWelcome || canAdvance())
                    ? "bg-violet-600 hover:bg-violet-700 text-white"
                    : "bg-gray-800 text-gray-600 cursor-not-allowed"}`}
              >
                {isWelcome ? "בואו נתחיל" : "הבא"}
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
