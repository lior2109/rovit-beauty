import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { X, Save, Loader2, ChevronRight, ChevronLeft, Check, Zap, Calendar, Settings, ImageIcon, Video, CheckSquare, Square } from "lucide-react";

const PLATFORM_LABELS = { instagram: "Instagram", facebook: "Facebook", twitter: "Twitter/X", telegram: "Telegram" };
const TONE_OPTIONS = [
  { value: "professional", label: "מקצועי", desc: "רשמי ואמין" },
  { value: "casual", label: "שיחתי", desc: "חברותי ונגיש" },
  { value: "inspirational", label: "מעורר השראה", desc: "מניע ומעצים" },
  { value: "educational", label: "חינוכי", desc: "מלמד ומסביר" },
];
const LANG_OPTIONS = [
  { value: "hebrew", label: "עברית", flag: "🇮🇱" },
  { value: "english", label: "English", flag: "🇬🇧" },
  { value: "arabic", label: "العربية", flag: "🇸🇦" },
  { value: "russian", label: "Русский", flag: "🇷🇺" },
];
const DAYS_OF_WEEK = [
  { value: 0, label: "א'" },
  { value: 1, label: "ב'" },
  { value: 2, label: "ג'" },
  { value: 3, label: "ד'" },
  { value: 4, label: "ה'" },
  { value: 5, label: "ו'" },
  { value: 6, label: "ש'" },
];

const STEPS = [
  { id: 1, label: "פרטים בסיסיים", icon: Zap },
  { id: 2, label: "תזמון", icon: Calendar },
  { id: 3, label: "תוכן", icon: Settings },
];



export default function AutomationFormModal({ clientId, automation, onClose, onSave, client }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: automation?.name || "",
    platforms: automation?.platforms || (client?.late_accounts?.length > 0 ? [client.late_accounts[0].platform] : []),
    days_of_week: automation?.days_of_week || [0, 2, 4],
    scheduled_times: automation?.scheduled_times?.length > 0 ? automation.scheduled_times : [automation?.default_time || "09:00"],
    tone: automation?.tone || "professional",
    language: automation?.language || "hebrew",
    instagram_post_type: automation?.instagram_post_type || "feed",
    facebook_post_type: automation?.facebook_post_type || "feed",
    require_approval: automation?.require_approval ?? true,
    auto_generate: automation?.auto_generate ?? true,
    content_source: automation?.content_source || "knowledge",
    custom_instructions: automation?.custom_instructions || "",
    preferred_media_ids: automation?.preferred_media_ids || [],
  });
  const [saving, setSaving] = useState(false);
  const [availableMedia, setAvailableMedia] = useState([]);

  useEffect(() => {
    base44.entities.ClientMedia.filter({ client_id: clientId })
      .then(m => setAvailableMedia(m.filter(item => !item.is_archived)))
      .catch(() => {});
  }, [clientId]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const togglePlatform = (p) => {
    setForm(f => ({
      ...f,
      platforms: f.platforms.includes(p)
        ? (f.platforms.length > 1 ? f.platforms.filter(x => x !== p) : f.platforms)
        : [...f.platforms, p]
    }));
  };

  const toggleDay = (d) => {
    setForm(f => {
      const newDays = f.days_of_week.includes(d)
        ? (f.days_of_week.length > 1 ? f.days_of_week.filter(x => x !== d) : f.days_of_week)
        : [...f.days_of_week, d].sort();
      return { ...f, days_of_week: newDays };
    });
  };

  const canProceed = () => {
    if (step === 1) return form.name.trim() && form.platforms.length > 0;
    if (step === 2) return form.days_of_week.length > 0 && form.scheduled_times.length > 0;
    return true;
  };



  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);

    // Derive frequency from days_of_week × scheduled_times count
    let frequency = "3perweek";
    const postsPerWeek = form.days_of_week.length * form.scheduled_times.length;
    if (postsPerWeek >= 6) frequency = "daily";
    else if (postsPerWeek >= 4) frequency = "every2days";
    else if (postsPerWeek >= 3) frequency = "3perweek";
    else frequency = "weekly";

    const payload = {
      ...form,
      frequency,
      default_time: form.scheduled_times[0],
      posts_per_run: 1,
      preferred_media_ids: form.preferred_media_ids,
      facebook_post_type: form.facebook_post_type,
    };

    try {
      if (automation?.id) {
        await base44.entities.Automation.update(automation.id, payload);
      } else {
        const serial = String(Math.floor(100000 + Math.random() * 900000));
        await base44.entities.Automation.create({
          ...payload,
          client_id: clientId,
          is_active: true,
          serial_number: serial,
          base44_schedule_ids: []
        });
      }
      onSave();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gray-900 border-b border-white/5 px-5 py-4 flex items-center justify-between z-10">
          <h2 className="font-bold text-white">{automation ? "עריכת אוטומציה" : "אוטומציה חדשה"}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 px-5 pt-5 pb-4">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <div key={s.id} className="flex items-center gap-2">
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all
                  ${isActive ? "bg-violet-600 text-white" : isDone ? "bg-violet-900/40 text-violet-400" : "bg-gray-800 text-gray-500"}`}>
                  {isDone ? <Check className="w-3 h-3" /> : <Icon className="w-3 h-3" />}
                  {s.label}
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`w-6 h-px ${isDone ? "bg-violet-700" : "bg-gray-700"}`} />
                )}
              </div>
            );
          })}
        </div>

        <div className="px-5 pb-5 space-y-5">

          {/* ── STEP 1: Basic details ── */}
          {step === 1 && (
            <>
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">שם האוטומציה</label>
                <input
                  value={form.name}
                  onChange={e => set("name", e.target.value)}
                  placeholder="למשל: פוסטים שבועיים לאינסטגרם"
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-gray-400 mb-2 block">פלטפורמות לפרסום</label>
                {(!client?.late_accounts || client.late_accounts.length === 0) && (
                  <div className="bg-amber-900/20 border border-amber-700/30 rounded-lg p-3 mb-3">
                    <span className="text-xs text-amber-400">⚠️ אין חשבונות מחוברים ל-Late. עבור לטאב "חיבורים" כדי להוסיף חשבונות.</span>
                  </div>
                )}
                <div className="space-y-2">
                    {client?.late_accounts?.length > 0 ? client.late_accounts.map(account => {
                      const selected = form.platforms.includes(account.platform);
                      return (
                        <label key={`${account.platform}-${account.account_id}`}
                          className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer
                            ${selected ? "border-violet-600 bg-violet-900/20" : "border-gray-700 hover:border-gray-600"}`}>
                          <input type="checkbox" checked={selected} onChange={() => togglePlatform(account.platform)} className="w-4 h-4 rounded accent-violet-600" />
                          <div className="flex-1">
                            <p className={`text-sm font-medium capitalize ${selected ? "text-violet-300" : "text-gray-300"}`}>
                              {account.platform === "twitter" ? "Twitter/X" : PLATFORM_LABELS[account.platform] || account.platform}
                            </p>
                            <p className="text-xs text-gray-500">{account.label || account.account_id}</p>
                          </div>
                        </label>
                      );
                    }) : (
                      <p className="text-xs text-gray-600 bg-gray-800 rounded-lg p-3">אין פלטפורמות Late מחוברות. עבור לטאב "חיבורים" להוספת חשבונות.</p>
                    )}
                  </div>
              </div>
            </>
          )}

          {/* ── STEP 2: Schedule ── */}
          {step === 2 && (
            <>
              <div>
                <label className="text-xs text-gray-400 mb-2 block">
                  ימי פרסום בשבוע
                  <span className="text-violet-400 mr-2 font-medium">{form.days_of_week.length} ימים נבחרו</span>
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAYS_OF_WEEK.map(d => (
                    <button key={d.value} onClick={() => toggleDay(d.value)}
                      className={`py-2.5 rounded-xl border text-xs font-bold transition-all
                        ${form.days_of_week.includes(d.value)
                          ? "border-violet-600 bg-violet-900/30 text-violet-300 shadow-sm shadow-violet-900"
                          : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"}`}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-400 mb-2 block">שעות פרסום</label>
                <div className="space-y-2">
                  {form.scheduled_times.map((time, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="time"
                        value={time}
                        onChange={e => {
                          const newTimes = [...form.scheduled_times];
                          newTimes[idx] = e.target.value;
                          set("scheduled_times", newTimes);
                        }}
                        className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-3 text-lg font-mono focus:outline-none focus:border-violet-500 transition-colors text-center"
                      />
                      {form.scheduled_times.length > 1 && (
                        <button
                          onClick={() => set("scheduled_times", form.scheduled_times.filter((_, i) => i !== idx))}
                          className="px-3 py-2.5 bg-red-900/20 border border-red-700/30 text-red-400 rounded-lg hover:bg-red-900/40 transition-colors">
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => set("scheduled_times", [...form.scheduled_times, "12:00"])}
                    className="w-full py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 text-sm font-medium transition-all">
                    + הוסף עוד שעה
                  </button>
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  בכל שעה שתוסיף — יצור פוסט נפרד בימים שנבחרו
                </p>
              </div>

              {/* Summary + next-run preview */}
              {form.days_of_week.length > 0 && form.scheduled_times.length > 0 && (() => {
                const DAY_NAMES = ["ראשון","שני","שלישי","רביעי","חמישי","שישי","שבת"];
                let nextRun = null;
                const now = new Date();
                for (let offset = 0; offset <= 14 && !nextRun; offset++) {
                  const d = new Date(now);
                  d.setDate(now.getDate() + offset);
                  if (!form.days_of_week.includes(d.getDay())) continue;
                  for (const t of [...form.scheduled_times].sort()) {
                    const [h, m] = t.split(":").map(Number);
                    const c = new Date(d); c.setHours(h, m, 0, 0);
                    if (c > now) { nextRun = `יום ${DAY_NAMES[d.getDay()]} ב-${t}`; break; }
                  }
                }
                return (
                  <div className="bg-violet-900/20 border border-violet-800/40 rounded-xl p-3 space-y-1">
                    <p className="text-xs text-violet-300 font-medium">📅 סיכום תזמון:</p>
                    <p className="text-xs text-gray-400">
                      {form.days_of_week.map(d => DAYS_OF_WEEK.find(x => x.value === d)?.label).join(" | ")}
                    </p>
                    <p className="text-xs text-gray-400">שעות: {form.scheduled_times.join(" | ")}</p>
                    <p className="text-xs text-violet-400 font-medium">
                      סה"כ: {form.days_of_week.length * form.scheduled_times.length} פוסטים בשבוע לכל פלטפורמה
                    </p>
                    {nextRun && (
                      <p className="text-xs text-emerald-400 font-bold mt-1">⚡ הפוסט הבא: {nextRun}</p>
                    )}
                  </div>
                );
              })()}
            </>
          )}

          {/* ── STEP 3: Content settings ── */}
          {step === 3 && (
            <>
                      {form.platforms.includes("instagram") && (
                <div>
                  <label className="text-xs text-gray-400 mb-2 block">סוג פרסום באינסטגרם</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => set("instagram_post_type", "feed")}
                      className={`p-3 rounded-xl border text-right transition-all
                        ${form.instagram_post_type === "feed" ? "border-violet-600 bg-violet-900/20" : "border-gray-700 hover:border-gray-600"}`}>
                      <p className={`text-sm font-medium ${form.instagram_post_type === "feed" ? "text-violet-300" : "text-gray-300"}`}>📸 פוסט רגיל (Feed)</p>
                      <p className="text-xs text-gray-500 mt-0.5">מופיע בפיד הראשי</p>
                    </button>
                    <button onClick={() => set("instagram_post_type", "story")}
                      className={`p-3 rounded-xl border text-right transition-all
                        ${form.instagram_post_type === "story" ? "border-violet-600 bg-violet-900/20" : "border-gray-700 hover:border-gray-600"}`}>
                      <p className={`text-sm font-medium ${form.instagram_post_type === "story" ? "text-violet-300" : "text-gray-300"}`}>⏱️ סטורי (Story)</p>
                      <p className="text-xs text-gray-500 mt-0.5">נעלם אחרי 24 שעות</p>
                    </button>
                  </div>
                </div>
              )}

              {form.platforms.includes("facebook") && (
                <div>
                  <label className="text-xs text-gray-400 mb-2 block">סוג פרסום בפייסבוק</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button onClick={() => set("facebook_post_type", "feed")}
                      className={`p-3 rounded-xl border text-right transition-all
                        ${form.facebook_post_type === "feed" ? "border-violet-600 bg-violet-900/20" : "border-gray-700 hover:border-gray-600"}`}>
                      <p className={`text-sm font-medium ${form.facebook_post_type === "feed" ? "text-violet-300" : "text-gray-300"}`}>📸 פוסט</p>
                      <p className="text-xs text-gray-500 mt-0.5">פיד רגיל</p>
                    </button>
                    <button onClick={() => set("facebook_post_type", "story")}
                      className={`p-3 rounded-xl border text-right transition-all
                        ${form.facebook_post_type === "story" ? "border-violet-600 bg-violet-900/20" : "border-gray-700 hover:border-gray-600"}`}>
                      <p className={`text-sm font-medium ${form.facebook_post_type === "story" ? "text-violet-300" : "text-gray-300"}`}>⏱️ סטורי</p>
                      <p className="text-xs text-gray-500 mt-0.5">24 שעות</p>
                    </button>
                    <button onClick={() => set("facebook_post_type", "reel")}
                      className={`p-3 rounded-xl border text-right transition-all
                        ${form.facebook_post_type === "reel" ? "border-violet-600 bg-violet-900/20" : "border-gray-700 hover:border-gray-600"}`}>
                      <p className={`text-sm font-medium ${form.facebook_post_type === "reel" ? "text-violet-300" : "text-gray-300"}`}>🎬 ריל</p>
                      <p className="text-xs text-gray-500 mt-0.5">וידאו קצר</p>
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs text-gray-400 mb-2 block">טון הכתיבה</label>
                <div className="grid grid-cols-2 gap-2">
                  {TONE_OPTIONS.map(t => (
                    <button key={t.value} onClick={() => set("tone", t.value)}
                      className={`p-3 rounded-xl border text-right transition-all
                        ${form.tone === t.value ? "border-violet-600 bg-violet-900/20" : "border-gray-700 hover:border-gray-600"}`}>
                      <p className={`text-sm font-medium ${form.tone === t.value ? "text-violet-300" : "text-gray-300"}`}>{t.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{t.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-400 mb-2 block">שפת הפרסום</label>
                <div className="grid grid-cols-2 gap-2">
                  {LANG_OPTIONS.map(l => (
                    <button key={l.value} onClick={() => set("language", l.value)}
                      className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-all flex items-center gap-2
                        ${form.language === l.value ? "border-violet-600 bg-violet-900/20 text-violet-300" : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"}`}>
                      <span>{l.flag}</span> {l.label}
                      {form.language === l.value && <Check className="w-3.5 h-3.5 mr-auto" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Approval toggle */}
              <button onClick={() => set("require_approval", !form.require_approval)}
                className={`w-full flex items-center justify-between rounded-xl p-4 border transition-all
                  ${form.require_approval ? "border-amber-700/50 bg-amber-900/10" : "border-gray-700 bg-gray-800/50"}`}>
                <div className="text-right">
                  <p className={`text-sm font-medium ${form.require_approval ? "text-amber-300" : "text-gray-300"}`}>
                    {form.require_approval ? "✋ דורש אישור לפני פרסום" : "⚡ פרסום אוטומטי ללא אישור"}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {form.require_approval ? "הפוסטים יחכו לאישורך לפני יציאה לאוויר" : "הפוסטים יפורסמו מיד ללא בדיקה"}
                  </p>
                </div>
                <div className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mr-3 ${form.require_approval ? "bg-amber-500" : "bg-gray-600"}`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all shadow ${form.require_approval ? "right-0.5" : "left-0.5"}`} />
                </div>
              </button>

              {/* Auto generate toggle */}
              <button onClick={() => set("auto_generate", !form.auto_generate)}
                className={`w-full flex items-center justify-between rounded-xl p-4 border transition-all
                  ${form.auto_generate ? "border-violet-700/50 bg-violet-900/10" : "border-gray-700 bg-gray-800/50"}`}>
                <div className="text-right">
                  <p className={`text-sm font-medium ${form.auto_generate ? "text-violet-300" : "text-gray-300"}`}>
                    {form.auto_generate ? "🤖 יצירת תוכן אוטומטית פעילה" : "🤖 יצירת תוכן אוטומטית"}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {form.auto_generate ? "ה-AI יצור פוסטים לפי התזמון שהגדרת" : "תיצור פוסטים בעצמך וישויכו לאוטומציה"}
                  </p>
                </div>
                <div className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mr-3 ${form.auto_generate ? "bg-violet-600" : "bg-gray-600"}`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all shadow ${form.auto_generate ? "right-0.5" : "left-0.5"}`} />
                </div>
              </button>

              {form.auto_generate && (
                <div className="border border-violet-800/40 rounded-xl p-4 bg-violet-900/10 space-y-3">
                  <label className="text-xs text-gray-400 block">מקור מידע ליצירת תוכן</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => set("content_source", "knowledge")}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-all
                        ${form.content_source === "knowledge" ? "border-violet-600 bg-violet-900/20 text-violet-300" : "border-gray-700 text-gray-500 hover:border-gray-600"}`}>
                      📚 בסיס הידע של הלקוח
                    </button>
                    <button onClick={() => set("content_source", "ai_only")}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-all
                        ${form.content_source === "ai_only" ? "border-violet-600 bg-violet-900/20 text-violet-300" : "border-gray-700 text-gray-500 hover:border-gray-600"}`}>
                      🤖 AI חופשי בלבד
                    </button>
                  </div>
                  <div className="bg-violet-900/20 rounded-lg p-2.5">
                    <p className="text-xs text-violet-300">
                      📌 הפוסטים יצירו בכל שעה שהגדרת — {form.scheduled_times.length} שעות × {form.days_of_week.length} ימים = {form.scheduled_times.length * form.days_of_week.length} פוסטים בשבוע לכל פלטפורמה
                    </p>
                  </div>
                </div>
              )}

              {/* Preferred media */}
              {availableMedia.length > 0 && (
                <div>
                  <label className="text-xs text-gray-400 mb-1.5 block flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" /> מדיה מועדפת לפוסטים
                    <span className="text-gray-600">(אופציונלי — משמשת פעם אחת בלבד)</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                    {availableMedia.map(m => {
                      const isUsed = m.used_in_posts?.length > 0;
                      const isSelected = form.preferred_media_ids.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (isUsed) return;
                            set("preferred_media_ids", isSelected
                              ? form.preferred_media_ids.filter(id => id !== m.id)
                              : [...form.preferred_media_ids, m.id]
                            );
                          }}
                          disabled={isUsed}
                          className={`relative rounded-lg overflow-hidden border-2 aspect-square transition-all ${
                            isUsed ? "opacity-30 cursor-not-allowed border-gray-700" :
                            isSelected ? "border-violet-500 shadow-sm shadow-violet-900" : "border-gray-700 hover:border-gray-500"
                          }`}
                        >
                          {m.type === "video" ? (
                            <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                              <Video className="w-5 h-5 text-gray-500" />
                            </div>
                          ) : (
                            <img src={m.url} alt="" className="w-full h-full object-cover" />
                          )}
                          {isSelected && (
                            <div className="absolute top-1 right-1 w-5 h-5 bg-violet-600 rounded-full flex items-center justify-center">
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          )}
                          {isUsed && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <span className="text-xs text-gray-400">בשימוש</span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {form.preferred_media_ids.length > 0 && (
                    <p className="text-xs text-violet-400 mt-1.5">
                      {form.preferred_media_ids.length} פריטי מדיה נבחרו — ישמשו בתיעדוף לפני יצירת AI
                    </p>
                  )}
                </div>
              )}

              {/* Custom instructions */}
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">
                  הוראות מותאמות אישית לAI
                  <span className="text-gray-600 mr-1">(אופציונלי)</span>
                </label>
                <textarea
                  value={form.custom_instructions}
                  onChange={e => set("custom_instructions", e.target.value)}
                  placeholder="למשל: תמיד כלול CTA בסוף הפוסט, השתמש בהשטאגים רלוונטיים, התמקד בנושאי בריאות ואיכות חיים..."
                  rows={3}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition-colors resize-none placeholder-gray-600"
                />
                <p className="text-xs text-gray-600 mt-1">הוראות אלה יועברו ל-AI בכל פעם שייצור פוסט עבור אוטומציה זו.</p>
              </div>
            </>
          )}

          {/* Navigation */}
          <div className="flex items-center gap-3 pt-2">
            {step > 1 && (
              <button onClick={() => setStep(s => s - 1)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 text-sm font-medium transition-all">
                <ChevronRight className="w-4 h-4" /> הקודם
              </button>
            )}
            {step < 3 ? (
              <button onClick={() => setStep(s => s + 1)} disabled={!canProceed()}
                className="flex-1 flex items-center justify-center gap-1.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white py-2.5 rounded-xl font-medium text-sm transition-all">
                הבא <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={save} disabled={saving || !form.name.trim()}
                className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 rounded-xl font-medium transition-colors">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? "שומר..." : automation ? "שמור שינויים" : "צור אוטומציה"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}