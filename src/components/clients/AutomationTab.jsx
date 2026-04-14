import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Zap, Pencil, Trash2, Loader2, Clock, History, RefreshCw, CheckCircle, AlertCircle, Play, FlaskConical, X, Image } from "lucide-react";
import AutomationFormModal from "./AutomationFormModal";
import AutomationHistoryModal from "./AutomationHistoryModal";

const PLATFORM_COLORS = {
  instagram: "bg-pink-500/20 text-pink-400",
  facebook: "bg-blue-500/20 text-blue-400",
  twitter: "bg-sky-500/20 text-sky-400"
};

const DAYS_LABELS = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "ש'"];

const IL_TZ = "Asia/Jerusalem";

function nowInIsrael() {
  const now = new Date();
  const ilStr = now.toLocaleString("en-US", { timeZone: IL_TZ });
  return new Date(ilStr);
}

function getNextExecution(auto) {
  if (!auto.is_active || !auto.auto_generate) return null;
  const nowIL = nowInIsrael();
  const nowUTC = new Date();
  const days = auto.days_of_week?.length > 0 ? auto.days_of_week : [0, 1, 2, 3, 4, 5, 6];
  const times = auto.scheduled_times?.length > 0 ? auto.scheduled_times : (auto.default_time ? [auto.default_time] : ["09:00"]);

  let earliest = null;

  for (let d = 0; d < 14; d++) {
    const candidateIL = new Date(nowIL);
    candidateIL.setDate(candidateIL.getDate() + d);
    const dayOfWeek = candidateIL.getDay();
    if (!days.includes(dayOfWeek)) continue;

    for (const t of [...times].sort()) {
      const [h, m] = t.split(":").map(Number);
      const candidate = new Date(candidateIL);
      candidate.setHours(h, m, 0, 0);
      // Convert IL candidate to UTC
      const ilOffset = new Date(candidate.toLocaleString("en-US", { timeZone: IL_TZ }));
      const utcCandidate = new Date(candidate.getTime() + (candidate - ilOffset));
      if (utcCandidate > nowUTC) {
        if (!earliest || utcCandidate < earliest) earliest = utcCandidate;
      }
    }
  }
  return earliest;
}

function formatNextExecution(dt) {
  if (!dt) return null;
  const nowUTC = new Date();
  const diffMs = dt - nowUTC;
  const diffD = Math.floor(diffMs / 86400000);
  const timeStr = dt.toLocaleTimeString("he-IL", { timeZone: IL_TZ, hour: "2-digit", minute: "2-digit" });
  const dateStr = dt.toLocaleDateString("he-IL", { timeZone: IL_TZ, weekday: "short", day: "numeric", month: "numeric" });
  if (diffMs < 86400000 && diffD === 0) return `היום בשעה ${timeStr}`;
  if (diffD === 1) return `מחר בשעה ${timeStr}`;
  return `${dateStr} בשעה ${timeStr}`;
}

function SprintTestModal({ result, onClose }) {
  const { checks, platforms, summary } = result;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <h2 className="font-bold text-white flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-violet-400" /> תוצאות Sprint Test
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          {/* Pre-flight checks */}
          <div className="bg-white/5 rounded-xl p-3 space-y-1.5">
            <p className="text-xs text-gray-500 font-medium mb-2">בדיקות מקדימות</p>
            <div className="flex items-center gap-2 text-sm">
              {(checks.zernio_key || checks.late_key)
                ? <CheckCircle className="w-4 h-4 text-emerald-400" />
                : <AlertCircle className="w-4 h-4 text-red-400" />}
              <span className={(checks.zernio_key || checks.late_key) ? "text-emerald-300" : "text-red-300"}>
                Zernio API Key {(checks.zernio_key || checks.late_key) ? "✓" : "✗ חסר"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              {(checks.zernio_profile || checks.late_profile)
                ? <CheckCircle className="w-4 h-4 text-emerald-400" />
                : <AlertCircle className="w-4 h-4 text-red-400" />}
              <span className={(checks.zernio_profile || checks.late_profile) ? "text-emerald-300" : "text-red-300"}>
                Zernio Profile {(checks.zernio_profile || checks.late_profile) ? "✓" : "✗ חסר — הגדר בלשונית החיבורים"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-300">{checks.accounts_configured} חשבונות מוגדרים</span>
            </div>
          </div>

          {/* Platform results */}
          <div className="space-y-2">
            <p className="text-xs text-gray-500 font-medium">תוצאות לפי פלטפורמה</p>
            {platforms.map(p => (
              <div key={p.platform} className={`flex items-start gap-3 p-3 rounded-xl border ${
                p.success
                  ? "bg-emerald-900/10 border-emerald-700/30"
                  : "bg-red-900/10 border-red-700/30"
              }`}>
                <div className="flex-shrink-0 mt-0.5">
                  {p.success
                    ? <CheckCircle className="w-4 h-4 text-emerald-400" />
                    : <AlertCircle className="w-4 h-4 text-red-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white capitalize">{p.platform}</span>
                    {p.success && <span className="text-xs text-gray-500">#{p.serial}</span>}
                  </div>
                  {p.success && (
                    <div className="flex items-center gap-1 mt-0.5">
                      <Image className="w-3 h-3 text-gray-500" />
                      <span className="text-xs text-gray-500">
                        {p.has_image ? `תמונה: ${p.image_source}` : "ללא תמונה"}
                      </span>
                    </div>
                  )}
                  {!p.success && (
                    <p className="text-xs text-red-400 mt-0.5">{p.error}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className={`px-4 py-2.5 rounded-xl text-sm font-medium text-center ${
            platforms.every(p => p.success)
              ? "bg-emerald-900/20 text-emerald-300 border border-emerald-700/30"
              : "bg-amber-900/20 text-amber-300 border border-amber-700/30"
          }`}>
            {summary}
          </div>

          {platforms.some(p => p.success) && (
            <p className="text-xs text-center text-gray-500">
              הפוסטים נוצרו ב"ממתינים לאישור" — עבור ללשונית הפוסטים לאשר או למחוק
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AutomationTab({ client, knowledge }) {
  const [automations, setAutomations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAutomation, setEditingAutomation] = useState(null);
  const [running, setRunning] = useState(null);
  const [runResult, setRunResult] = useState(null);
  const [historyAutomation, setHistoryAutomation] = useState(null);
  const [sprintTesting, setSprintTesting] = useState(false);
  const [sprintResult, setSprintResult] = useState(null);

  const load = async () => {
    const items = await base44.entities.Automation.filter({ client_id: client.id }, "-created_date", 50);
    setAutomations(items);
    setLoading(false);
  };

  useEffect(() => { load(); }, [client.id]);

  const deleteAutomation = async (id) => {
    if (!confirm("למחוק אוטומציה זו? כל הפוסטים הקשורים יהיו מחוקים.")) return;
    // Delete all posts linked to this automation sequentially to avoid rate limits
    const posts = await base44.entities.ContentPost.filter({ automation_id: id }, "-created_date", 1000);
    for (const post of posts) {
      await base44.entities.ContentPost.delete(post.id);
    }
    // Delete the automation itself
    await base44.entities.Automation.delete(id);
    load();
  };

  const toggleActive = async (automation) => {
    await base44.entities.Automation.update(automation.id, { is_active: !automation.is_active });
    load();
  };

  const runNow = async (automation) => {
    setRunning(automation.id);
    setRunResult(null);
    try {
      const res = await base44.functions.invoke("executeAutomation", {
        automation_id: automation.id
      });
      const count = res.data?.posts_created || 0;
      setRunResult({ success: true, message: `נוצרו ${count} פוסטים בהצלחה!`, id: automation.id });
    } catch (error) {
      setRunResult({ success: false, message: error.response?.data?.error || error.message, id: automation.id });
    } finally {
      setRunning(null);
    }
  };

  const runSprintTest = async () => {
    setSprintTesting(true);
    setSprintResult(null);
    try {
      const res = await base44.functions.invoke("testClientRun", { client_id: client.id });
      setSprintResult(res.data);
    } catch (error) {
      setSprintResult({ error: error.response?.data?.error || error.message, platforms: [], checks: {} });
    } finally {
      setSprintTesting(false);
    }
  };

  const handleSaved = () => {
    setShowForm(false);
    setEditingAutomation(null);
    load();
  };

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-4 max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-white font-semibold">אוטומציות פרסום</h3>
          <p className="text-xs text-gray-500 mt-0.5">כל שעה מוגדרת = פוסט נפרד ביום המתאים</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> רענון
          </button>
          <button
            onClick={runSprintTest}
            disabled={sprintTesting}
            className="flex items-center gap-1.5 bg-amber-600/80 hover:bg-amber-500 disabled:opacity-60 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            title="הרץ בדיקת ספרינט על כל הפלטפורמות"
          >
            {sprintTesting
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <FlaskConical className="w-4 h-4" />}
            {sprintTesting ? "בודק..." : "Sprint Test"}
          </button>
          <button
            onClick={() => { setEditingAutomation(null); setShowForm(true); }}
            className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> אוטומציה חדשה
          </button>
        </div>
      </div>


      {/* Empty state */}
      {automations.length === 0 && (
        <div className="text-center py-14 bg-[#141b2b] border border-white/5 border-dashed rounded-xl">
          <Zap className="w-10 h-10 mx-auto mb-3 text-gray-700" />
          <p className="text-gray-400 font-medium">אין אוטומציות עדיין</p>
          <p className="text-gray-600 text-sm mt-1 mb-4">צור אוטומציה כדי לנהל את זמני הפרסום</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> צור אוטומציה ראשונה
          </button>
        </div>
      )}

      {/* Automation cards */}
      {automations.map(auto => {
        const next = getNextExecution(auto);
        const nextLabel = formatNextExecution(next);
        return (
          <div key={auto.id} className={`bg-gray-900 border rounded-xl p-4 transition-all ${auto.is_active ? "border-gray-800" : "border-gray-800/50 opacity-60"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                {/* Active toggle */}
                <button
                  onClick={() => toggleActive(auto)}
                  className={`mt-0.5 flex-shrink-0 w-9 h-5 rounded-full transition-colors ${auto.is_active ? "bg-violet-600" : "bg-gray-700"}`}
                >
                  <span className={`block w-4 h-4 bg-white rounded-full transition-all shadow mx-auto ${auto.is_active ? "translate-x-2" : "-translate-x-2"}`} />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-white font-medium">{auto.name}</p>
                    {auto.serial_number && (
                      <span className="text-xs font-mono bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded">#{auto.serial_number}</span>
                    )}
                  </div>

                  {/* Platforms + flags */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {auto.platforms?.map(p => (
                      <span key={p} className={`text-xs px-2 py-0.5 rounded-full capitalize ${PLATFORM_COLORS[p] || "bg-gray-700 text-gray-300"}`}>{p}</span>
                    ))}
                    {auto.require_approval && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-900/30 text-amber-400">דורש אישור</span>
                    )}
                    {auto.auto_generate && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-violet-900/30 text-violet-400">🤖 אוטומטי</span>
                    )}
                  </div>

                  {/* Schedule summary */}
                  {auto.days_of_week?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {auto.days_of_week.sort().map(d => (
                        <span key={d} className="text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded">{DAYS_LABELS[d]}</span>
                      ))}
                      {auto.scheduled_times?.length > 0 && (
                        <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {auto.scheduled_times.join(" | ")}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Posts per week */}
                  {auto.auto_generate && auto.days_of_week?.length > 0 && auto.scheduled_times?.length > 0 && (
                    <p className="text-xs text-gray-600 mt-1">
                      {auto.days_of_week.length * auto.scheduled_times.length} פוסטים בשבוע לכל פלטפורמה
                    </p>
                  )}

                  {/* Next execution */}
                  {nextLabel && (
                    <p className="text-xs mt-2 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-violet-400" />
                      <span className="text-gray-400">ביצוע קרוב:</span>
                      <span className="text-violet-300 font-medium">{nextLabel}</span>
                    </p>
                  )}
                  {!auto.is_active && (
                    <p className="text-xs text-gray-600 mt-2">האוטומציה מושבתת</p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {auto.auto_generate && (
                  <button
                    onClick={() => runNow(auto)}
                    disabled={running === auto.id}
                    title="הפעל עכשיו"
                    className="flex items-center gap-1 px-2 py-1.5 bg-violet-900/30 hover:bg-violet-900/60 text-violet-400 hover:text-violet-300 rounded-lg transition-colors disabled:opacity-50 text-xs font-medium"
                  >
                    {running === auto.id
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      : <Play className="w-3.5 h-3.5" />}
                    הפעל
                  </button>
                )}
                <button
                  onClick={() => setHistoryAutomation(auto)}
                  title="היסטוריה"
                  className="p-1.5 text-gray-500 hover:text-violet-400 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <History className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => { setEditingAutomation(auto); setShowForm(true); }}
                  className="p-1.5 text-gray-500 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteAutomation(auto.id)}
                  className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Inline run result */}
            {runResult?.id === auto.id && (
              <div className={`mt-2 flex items-center gap-2 px-3 py-2 rounded-lg text-xs border ${
                runResult.success
                  ? "bg-emerald-900/20 border-emerald-700/30 text-emerald-300"
                  : "bg-red-900/20 border-red-700/30 text-red-300"
              }`}>
                {runResult.success ? <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />}
                <span>{runResult.message}</span>
                <button onClick={() => setRunResult(null)} className="mr-auto text-gray-600 hover:text-gray-400">✕</button>
              </div>
            )}
          </div>
        );
      })}

      {/* Modals */}
      {historyAutomation && (
        <AutomationHistoryModal
          automation={historyAutomation}
          onClose={() => setHistoryAutomation(null)}
        />
      )}

      {showForm && (
        <AutomationFormModal
          clientId={client.id}
          client={client}
          automation={editingAutomation}
          onClose={() => { setShowForm(false); setEditingAutomation(null); }}
          onSave={handleSaved}
        />
      )}

      {sprintResult && (
        <SprintTestModal result={sprintResult} onClose={() => setSprintResult(null)} />
      )}
    </div>
  );
}