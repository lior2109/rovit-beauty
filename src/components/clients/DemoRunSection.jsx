import {
  Loader2, Send, Radio, ChevronRight, Image, CheckCircle, XCircle,
  Database, RefreshCw, Copy
} from "lucide-react";

export default function DemoRunSection({
  client,
  demoTestItems,
  demoResults,
  demoRunning,
  demoBusy,
  demoActive,
  hasAsyncPending,
  allSettled,
  demoStartTime,
  dbVerifying,
  dbVerify,
  uniquePlatforms,
  showSummaryModal,
  onRun,
  onVerifyDb,
  onCloseSummary,
  onGoToTab,
}) {
  return (
    <>
      {/* Demo Run — LIVE publish */}
      <div className="bg-gray-900 border border-violet-700/30 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-semibold text-white">ריצת דמה — פרסום מלא לכל החיבורים</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-violet-900/40 text-violet-400 border border-violet-700/30">LIVE</span>
          </div>
          <button
            onClick={onRun}
            disabled={demoBusy || uniquePlatforms.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {demoBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {demoRunning ? "מריץ..." : hasAsyncPending ? "מייצר סרטונים..." : "הפעל ריצת דמה"}
          </button>
        </div>

        <div className="p-4">
          <p className="text-xs text-gray-500 mb-4">
            מייצר תוכן (LLM + מדיה) ומפרסם בפועל לכל פלטפורמה. הפוסטים יופיעו בחשבונות הסושיאל.
            {uniquePlatforms.length === 0 && <span className="text-red-400"> ⚠ אין פלטפורמות מחוברות.</span>}
          </p>

          <div className="space-y-2">
            {demoTestItems.map((item, idx) => {
              const key            = `${item.platform}:${item.post_type}${item.media_type ? `:${item.media_type}` : ""}`;
              const result         = demoResults.find(r => r.key === key);
              const isActive       = demoActive === key;
              const isGenerating   = result?.status === "generating";
              const isSuccess      = result?.status === "success";
              const isFailed       = result?.status === "failed";
              const isPending      = !result && !isActive;
              const isVideoType    = item.post_type === "video" || item.post_type === "reel" || item.media_type === "video";

              return (
                <div key={key} className={`rounded-xl border transition-all ${
                  isActive      ? "border-violet-500/60 bg-violet-900/10" :
                  isGenerating  ? "border-amber-500/60 bg-amber-900/10" :
                  isSuccess     ? "border-emerald-700/30 bg-emerald-900/10" :
                  isFailed      ? "border-red-700/30 bg-red-900/10" :
                  "border-gray-800 bg-gray-800/30"
                }`}>
                  <div className="flex items-center gap-3 p-3">

                    {/* Status circle */}
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                      isActive      ? "bg-violet-600 text-white" :
                      isGenerating  ? "bg-amber-600 text-white" :
                      isSuccess     ? "bg-emerald-600 text-white" :
                      isFailed      ? "bg-red-600 text-white" :
                      "bg-gray-800 text-gray-500"
                    }`}>
                      {(isActive || isGenerating) ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> :
                       isSuccess ? <CheckCircle className="w-3.5 h-3.5" /> :
                       isFailed  ? <XCircle className="w-3.5 h-3.5" /> :
                       idx + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white">{item.label}</span>
                        {isSuccess && result.serial && <span className="text-xs text-gray-500">#{result.serial}</span>}
                      </div>

                      {/* Sub-status text */}
                      {isActive && (
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                          <ChevronRight className="w-3 h-3 text-violet-400" />
                          <span>{isVideoType ? "מתחיל יצירת סרטון..." : "מייצר תוכן + תמונה + מפרסם..."}</span>
                        </div>
                      )}
                      {isGenerating && (
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-amber-400">
                          <ChevronRight className="w-3 h-3 text-amber-400" />
                          <span>{result._note || "מייצר סרטון (עד 5 דקות)..."}</span>
                        </div>
                      )}
                      {isSuccess && (
                        <div className="mt-1 space-y-0.5">
                          {result.content_preview && (
                            <p className="text-xs text-gray-400 truncate">{result.content_preview}</p>
                          )}
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Image className="w-3 h-3" />
                            <span>{result.media_type === "video" ? `🎬 ${result.media_source}` : (result.media_source || "ללא מדיה")}</span>
                            {result.external_id && <><span>·</span><span>ID: {result.external_id.slice(0, 14)}</span></>}
                          </div>
                        </div>
                      )}
                      {isFailed && (
                        <div className="mt-1 space-y-1">
                          <div className="flex items-start justify-between gap-1">
                            <p className="text-xs text-red-400 flex-1">{result.error || "שגיאה לא ידועה"}</p>
                            <button
                              onClick={() => navigator.clipboard.writeText(
                                [result.error, ...(result.steps || [])].filter(Boolean).join("\n")
                              )}
                              className="flex-shrink-0 p-0.5 rounded hover:bg-gray-700 text-gray-500 hover:text-gray-300"
                              title="העתק שגיאה + לוג"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                          {result.steps?.length > 0 && (
                            <div className="bg-gray-900/60 rounded p-1.5 space-y-0.5 max-h-28 overflow-y-auto">
                              {result.steps.map((s, i) => (
                                <div key={i} className="group flex items-start gap-1">
                                  <p className="text-xs text-gray-500 font-mono flex-1">{s}</p>
                                  <button
                                    onClick={() => navigator.clipboard.writeText(s)}
                                    className="opacity-0 group-hover:opacity-100 flex-shrink-0 text-gray-600 hover:text-gray-300 transition-opacity"
                                    title="Copy"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex-shrink-0 text-right">
                      {isPending    && <span className="text-xs text-gray-600">ממתין</span>}
                      {isGenerating && <span className="text-xs text-amber-400 font-medium">מייצר...</span>}
                      {isSuccess    && <span className="text-xs text-emerald-400 font-medium">פורסם ✓</span>}
                      {isFailed     && <span className="text-xs text-red-400 font-medium">נכשל ✗</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary — only after everything settled */}
          {!demoRunning && allSettled && (
            <div className={`mt-3 text-center text-sm font-semibold py-2.5 rounded-xl ${
              demoResults.every(r => r.status === "success")
                ? "text-emerald-400 bg-emerald-900/10 border border-emerald-700/30"
                : demoResults.some(r => r.status === "success")
                  ? "text-amber-400 bg-amber-900/10 border border-amber-700/30"
                  : "text-red-400 bg-red-900/10 border border-red-700/30"
            }`}>
              {demoResults.filter(r => r.status === "success").length}/{demoTestItems.length} בדיקות עברו בהצלחה
            </div>
          )}

          {/* Async in-progress notice */}
          {!demoRunning && hasAsyncPending && (
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-400 bg-amber-900/10 border border-amber-700/30 rounded-xl px-3 py-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
              <span>סרטונים בתהליך יצירה ברקע — התוצאות יתעדכנו אוטומטית עם הסיום</span>
            </div>
          )}

          {/* DB Verification panel — ground truth */}
          {demoStartTime && !demoRunning && allSettled && (
            <div className="mt-4 border border-gray-700/50 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-gray-800/60 border-b border-gray-700/50">
                <div className="flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-300">אימות DB — מצב אמיתי של הפוסטים</span>
                  <span className="text-xs text-gray-500">מה שנשמר בפועל, ללא תלות ב-UI</span>
                </div>
                <button
                  onClick={onVerifyDb}
                  disabled={dbVerifying}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-gray-200 rounded-lg text-xs transition-colors"
                >
                  {dbVerifying ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  {dbVerifying ? "בודק..." : "בדוק DB"}
                </button>
              </div>

              {dbVerify === null && !dbVerifying && (
                <div className="px-3 py-3 text-xs text-gray-500 text-center">לחץ "בדוק DB" לראות את הסטטוס האמיתי של הפוסטים שנוצרו</div>
              )}

              {dbVerify?.length === 0 && (
                <div className="px-3 py-3 text-xs text-red-400 text-center">לא נמצאו פוסטים מ-demo_run ב-30 הדקות האחרונות</div>
              )}

              {dbVerify?.length > 0 && (
                <div className="divide-y divide-white/5/50">
                  {dbVerify.map(p => {
                    const postType = p.instagram_post_type || p.facebook_post_type || "feed";
                    const label = `${p.platform} — ${postType}`;
                    const dbStatus = p.status;
                    const uiResult = demoResults.find(r => r.platform === p.platform &&
                      (r.post_type === postType || (r.post_type === "video" && p.platform === "tiktok")));
                    const uiStatus = uiResult?.status;
                    const mismatch = uiStatus && dbStatus === "published" && uiStatus === "failed";

                    return (
                      <div key={p.id} className={`flex items-center gap-3 px-3 py-2 text-xs ${mismatch ? "bg-amber-900/10" : ""}`}>
                        <span className="text-gray-400 w-36 flex-shrink-0 capitalize">{label}</span>
                        {/* DB status */}
                        <span className={`font-mono font-semibold flex-shrink-0 ${
                          dbStatus === "published" ? "text-emerald-400" :
                          dbStatus === "failed"    ? "text-red-400" :
                          dbStatus === "approved"  ? "text-blue-400" :
                          "text-gray-400"
                        }`}>DB: {dbStatus}</span>
                        {/* UI status */}
                        {uiStatus && (
                          <span className={`font-mono flex-shrink-0 ${
                            uiStatus === "success" ? "text-emerald-400/70" :
                            uiStatus === "failed"  ? "text-red-400/70" :
                            "text-gray-500"
                          }`}>UI: {uiStatus}</span>
                        )}
                        {/* Mismatch warning */}
                        {mismatch && (
                          <span className="text-amber-400 font-medium">⚠ פורסם בDB אבל UI מראה כשלון — False Negative</span>
                        )}
                        {/* External post ID = actually published */}
                        {p.external_post_id && (
                          <span className="text-gray-500 truncate">Zernio ID: {p.external_post_id.slice(0, 16)}</span>
                        )}
                        {/* Error */}
                        {p.last_error && (
                          <span className="text-red-400/80 truncate flex-1">{p.last_error.slice(0, 60)}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Summary Report Modal ────────────────────────────────────────────── */}
      {showSummaryModal && allSettled && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
             onClick={e => { if (e.target === e.currentTarget) onCloseSummary(); }}>
          <div className="bg-[#141b2b] border border-white/5 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">

            {/* Modal header */}
            <div className={`px-5 py-4 border-b border-white/5 flex items-center justify-between ${
              demoResults.every(r => r.status === "success") ? "bg-emerald-900/20" :
              demoResults.some(r => r.status === "success")  ? "bg-amber-900/20"   : "bg-red-900/20"
            }`}>
              <div>
                <h2 className="text-white font-bold text-base">דוח סיכום — ריצת דמה</h2>
                <p className="text-xs text-gray-400 mt-0.5">{client?.name}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-2xl font-black ${
                  demoResults.every(r => r.status === "success") ? "text-emerald-400" :
                  demoResults.some(r => r.status === "success")  ? "text-amber-400"   : "text-red-400"
                }`}>
                  {demoResults.filter(r => r.status === "success").length}/{demoResults.length}
                </span>
                <button onClick={onCloseSummary}
                  className="p-1.5 rounded-lg hover:bg-gray-700 text-gray-400 hover:text-white transition-colors">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Results list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {demoResults.map(r => {
                const diagLine = r.steps?.find(s => s.includes("Keys diagnostic"));
                const keysOk   = diagLine && !diagLine.includes("MISSING");
                return (
                  <div key={r.key} className={`rounded-xl border p-3 ${
                    r.status === "success" ? "border-emerald-700/40 bg-emerald-900/10" : "border-red-700/40 bg-red-900/10"
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {r.status === "success"
                          ? <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          : <XCircle    className="w-4 h-4 text-red-400    flex-shrink-0" />}
                        <span className="text-sm font-medium text-white">{r.label}</span>
                      </div>
                      <span className={`text-xs font-semibold ${r.status === "success" ? "text-emerald-400" : "text-red-400"}`}>
                        {r.status === "success" ? "פורסם ✓" : "נכשל ✗"}
                      </span>
                    </div>

                    {r.status === "success" && (
                      <div className="mt-1.5 space-y-0.5 pl-6">
                        {r.content_preview && (
                          <p className="text-xs text-gray-400 line-clamp-2">{r.content_preview}</p>
                        )}
                        <p className="text-xs text-gray-500">{r.media_source || "ללא מדיה"}{r.serial ? ` · #${r.serial}` : ""}</p>
                      </div>
                    )}

                    {r.status === "failed" && (
                      <div className="mt-1.5 space-y-1 pl-6">
                        <p className="text-xs text-red-400">{r.error}</p>
                        {diagLine && (
                          <p className={`text-[10px] font-mono ${keysOk ? "text-gray-500" : "text-amber-400"}`}>{diagLine}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer actions */}
            <div className="px-5 py-3 border-t border-gray-800 flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  const lines = [
                    `דוח ריצת דמה — ${client?.name}`,
                    `תאריך: ${new Date().toLocaleString("he-IL")}`,
                    `תוצאה: ${demoResults.filter(r => r.status === "success").length}/${demoResults.length} הצליחו`,
                    "",
                    ...demoResults.map(r => [
                      `${r.status === "success" ? "✓" : "✗"} ${r.label}`,
                      r.status === "success"
                        ? `  מדיה: ${r.media_source || "—"}`
                        : `  שגיאה: ${r.error}`,
                      ...(r.steps?.filter(s => s.includes("Keys diagnostic") || s.includes("v16")).map(s => `  ${s}`) || [])
                    ].join("\n")),
                  ].join("\n");
                  navigator.clipboard.writeText(lines);
                }}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors"
              >
                <Copy className="w-3.5 h-3.5" /> העתק דוח
              </button>
              <button
                onClick={onCloseSummary}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-sm font-medium transition-colors"
              >
                סגור
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
