import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import {
  CheckCircle, XCircle, Loader2, RefreshCw,
  FlaskConical, Zap, Play,
  Database, Key, TrendingUp, AlertTriangle, Wifi,
  Radio, ChevronRight, Send, Image, Copy, Eye, X
} from "lucide-react";
import DemoRunSection from './DemoRunSection';

function StatusBadge({ ok, warn, label }) {
  if (ok)   return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-900/30 text-emerald-400 text-xs font-medium"><CheckCircle className="w-3 h-3" />{label || "תקין"}</span>;
  if (warn) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-900/30 text-amber-400 text-xs font-medium"><AlertTriangle className="w-3 h-3" />{label || "אזהרה"}</span>;
  return      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-900/30 text-red-400 text-xs font-medium"><XCircle className="w-3 h-3" />{label || "שגיאה"}</span>;
}

function Section({ title, icon: Icon, children }) {
  return (
    <div className="bg-[#141b2b] border border-white/5 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3 pb-3 border-b border-white/5/60">
        <Icon className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-semibold text-white">{title}</h3>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-xs text-gray-400">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

export default function ClientTestTab({ client, knowledge, posts, automations, onGoToTab }) {
  const [apiKeys, setApiKeys]               = useState({});
  const [loadingKeys, setLoadingKeys]       = useState(false);
  const [selectedImageModel, setSelectedImageModel] = useState("auto");
  const [selectedVideoModel, setSelectedVideoModel] = useState("auto");
  const [sprintRunning, setSprintRunning]   = useState(false);
  const [sprintResult, setSprintResult]     = useState(null);
  const [sprintPreview, setSprintPreview]   = useState(null); // { platform, image_url, content_text }
  const [videoTestPlatform, setVideoTestPlatform] = useState(null); // selected option
  const [videoTestRunning, setVideoTestRunning]   = useState(false);
  const [videoTestResult, setVideoTestResult]     = useState(null); // { status, videoUrl, error, elapsed }
  const [automationRuns, setAutomationRuns] = useState([]);
  const [demoRunning, setDemoRunning]       = useState(false);
  const [demoResults, setDemoResults]       = useState([]);
  const [demoActive, setDemoActive]         = useState(null);
  const [dbVerify, setDbVerify]             = useState(null);
  const [dbVerifying, setDbVerifying]       = useState(false);
  const [demoStartTime, setDemoStartTime]   = useState(null);
  const [zernioTesting, setZernioTesting]   = useState(false);
  const [zernioTest, setZernioTest]         = useState(null);   // { connected, error }
  const [liveKeyTest, setLiveKeyTest]       = useState(null);   // { ideogram, krea }
  const [liveKeyTesting, setLiveKeyTesting] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  const lateAccounts      = client?.late_accounts || [];
  const uniquePlatforms   = [...new Set(lateAccounts.map(a => a.platform).filter(Boolean))];
  const activeAutomations = automations?.filter(a => a.is_active) || [];
  const failedPosts       = posts?.filter(p => p.status === "failed") || [];
  const recentPosts       = [...(posts || [])].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)).slice(0, 5);

  const loadApiKeys = async () => {
    setLoadingKeys(true);
    try {
      const res = await base44.functions.invoke("checkApiKeysStatus", {});
      setApiKeys(res.data || {});
    } catch (_) { setApiKeys({}); }
    finally { setLoadingKeys(false); }
  };

  const loadRuns = async () => {
    try {
      const items = await base44.entities.AutomationRun.filter({ client_id: client.id }, "-run_at", 5);
      setAutomationRuns(items);
    } catch {
      // automation runs unavailable — continue without history
    }
  };

  const testZernioConnection = async () => {
    if (!client?.late_profile_id) {
      setZernioTest({ connected: false, error: "אין Zernio Profile ID בהגדרות הלקוח" });
      return;
    }
    setZernioTesting(true);
    setZernioTest(null);
    try {
      const res = await base44.functions.invoke("testLateConnection", {
        profile_id: client.late_profile_id,
      });
      setZernioTest(res.data);
    } catch (err) {
      setZernioTest({ connected: false, error: err.response?.data?.error || err.message });
    } finally {
      setZernioTesting(false);
    }
  };

  const testLiveKeys = async () => {
    setLiveKeyTesting(true);
    setLiveKeyTest(null);
    try {
      const res = await base44.functions.invoke("checkApiKeysStatus", { test_live: true });
      setLiveKeyTest(res.data?.live || {});
    } catch (err) {
      setLiveKeyTest({ error: err.message });
    } finally {
      setLiveKeyTesting(false);
    }
  };

  const runSprintTest = async () => {
    setSprintRunning(true);
    setSprintResult(null);
    try {
      const res = await base44.functions.invoke("testClientRun", {
        client_id:   client.id,
        image_model: selectedImageModel,
      });
      setSprintResult(res.data);
    } catch (err) {
      setSprintResult({ error: err.response?.data?.error || err.message, platforms: [], checks: {} });
    } finally {
      setSprintRunning(false);
    }
  };

  // Build test items: one per post-type per platform
  // media_type: "video" = generate video (for story-video variant)
  const demoTestItems = uniquePlatforms.flatMap(platform => {
    if (platform === "instagram") return [
      { platform, post_type: "feed",  label: "Instagram — פוסט" },
      { platform, post_type: "story", label: "Instagram — סטורי (תמונה)" },
      { platform, post_type: "story", media_type: "video", label: "Instagram — סטורי וידאו 🎬" },
      { platform, post_type: "reel",  label: "Instagram — ריל 🎬" },
    ];
    if (platform === "facebook") return [
      { platform, post_type: "feed",  label: "Facebook — פוסט" },
      { platform, post_type: "story", label: "Facebook — סטורי (תמונה)" },
      { platform, post_type: "story", media_type: "video", label: "Facebook — סטורי וידאו 🎬" },
      { platform, post_type: "reel",  label: "Facebook — ריל 🎬" },
    ];
    if (platform === "tiktok") return [
      { platform, post_type: "video", label: "TikTok — וידאו 🎬" },
    ];
    return [{ platform, post_type: "feed", label: `${platform} — פוסט` }];
  });

  // ── Async reel completion ───────────────────────────────────────────────
  // Polls checkVideoTask every 5s (max 15 min = 180 polls).
  // Veo 3.1 generates in ~3-5 min (can be longer when backlogged).
  // Runway generates in ~30-60s. Krea Kling ~2-3 min.
  const waitForVideoAndComplete = async (key, taskId, postId) => {
    const MAX_POLLS = 180; // 180 × 5s = 15 min

    for (let i = 0; i < MAX_POLLS; i++) {
      await new Promise(r => setTimeout(r, 5000));
      try {
        const poll = await base44.functions.invoke("checkVideoTask", { taskId });
        const d = poll.data;

        if (d.status === "SUCCEEDED") {
          if (!d.videoUrl) {
            setDemoResults(prev => prev.map(r =>
              r.key === key
                ? { ...r, status: "failed", error: d.error?.message || "סרטון הושלם אבל URL לא נמצא" }
                : r
            ));
            return;
          }

          setDemoResults(prev => prev.map(r =>
            r.key === key ? { ...r, _note: "מפרסם סרטון ל-Zernio..." } : r
          ));

          try {
            const comp = await base44.functions.invoke("completeDemoReel", {
              post_id: postId,
              video_url: d.videoUrl,
              zernio_key: apiKeys.zernio || apiKeys.late || "",
              krea_key: apiKeys.krea || "",
            });
            const cd = comp.data;
            setDemoResults(prev => prev.map(r =>
              r.key === key
                ? { ...r, status: cd.success ? "success" : "failed", media_source: "✓", media_type: "video", external_id: cd.external_id, error: cd.error }
                : r
            ));
          } catch (compErr) {
            setDemoResults(prev => prev.map(r =>
              r.key === key ? { ...r, status: "failed", error: compErr.response?.data?.error || compErr.message || "completeDemoReel נכשל" } : r
            ));
          }
          return;
        }

        if (d.status === "FAILED") {
          setDemoResults(prev => prev.map(r =>
            r.key === key ? { ...r, status: "failed", error: d.error?.message || "יצירת הסרטון נכשלה" } : r
          ));
          return;
        }

        // Still running — update progress note
        const progress = d.progress ? ` (${d.progress}%)` : ` (${Math.round(i * 5 / 60 * 10) / 10}m)`;
        setDemoResults(prev => prev.map(r =>
          r.key === key ? { ...r, _note: `מייצר סרטון...${progress}` } : r
        ));
      } catch (_) {
        // Network hiccup — keep polling
      }
    }

    setDemoResults(prev => prev.map(r =>
      r.key === key ? { ...r, status: "failed", error: "timeout — הסרטון לא הסתיים תוך 15 דקות" } : r
    ));
  };

  // ── DB verification — ground truth after run ──────────────────────────
  const verifyFromDb = async () => {
    setDbVerifying(true);
    setDbVerify(null);
    try {
      // Fetch posts created by demo_run for this client in the last 30 min
      const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const dbPosts = await base44.entities.ContentPost.filter({
        client_id: client.id,
        generation_source: "demo_run"
      }, "-created_date", 30);
      // Only posts from this run session (created after demoStartTime or last 30 min)
      const cutoff = demoStartTime ? new Date(demoStartTime - 5000).toISOString() : since;
      const recent = dbPosts.filter(p => (p.created_date || "") >= cutoff);
      setDbVerify(recent);
    } catch (err) {
      setDbVerify([]);
    } finally {
      setDbVerifying(false);
    }
  };

  // ── Main demo run ──────────────────────────────────────────────────────
  const runDemo = async () => {
    if (demoTestItems.length === 0) return;
    setDemoRunning(true);
    setDemoResults([]);
    setDemoActive(null);
    setDbVerify(null);
    setDemoStartTime(Date.now());
    setShowSummaryModal(false);

    for (const item of demoTestItems) {
      const key = `${item.platform}:${item.post_type}${item.media_type ? `:${item.media_type}` : ""}`;
      setDemoActive(key);
      setDemoResults(prev => [...prev, { ...item, key, status: "running" }]);

      try {
        const res = await base44.functions.invoke("demoRun", {
          client_id:   client.id,
          platform:    item.platform,
          post_type:   item.post_type,
          image_model: selectedImageModel,
          video_model: selectedVideoModel,
          ...(item.media_type ? { media_type: item.media_type } : {})
        });
        const data = res.data;

        if (data.success && data.status === "generating") {
          // Async reel/video — mark generating, poll in background (no await)
          setDemoResults(prev => prev.map(r =>
            r.key === key
              ? { ...r, status: "generating", task_id: data.task_id, post_id: data.post_id,
                  serial: data.serial, content_preview: data.content_preview, _note: "מייצר סרטון..." }
              : r
          ));
          waitForVideoAndComplete(key, data.task_id, data.post_id);
        } else {
          setDemoResults(prev => prev.map(r =>
            r.key === key
              ? { ...r, status: data.success ? "success" : "failed", ...data }
              : r
          ));
        }
      } catch (err) {
        const errMsg = err.response?.data?.error || err.message || "שגיאה לא ידועה";
        setDemoResults(prev => prev.map(r =>
          r.key === key ? { ...r, status: "failed", error: errMsg } : r
        ));
      }
    }

    setDemoActive(null);
    setDemoRunning(false);
  };

  useEffect(() => {
    loadApiKeys();
    loadRuns();
  }, [client?.id]);

  const issues = [];
  if (!client?.late_profile_id)       issues.push("אין Zernio Profile");
  if (lateAccounts.length === 0)      issues.push("אין חשבונות מחוברים");
  if ((knowledge?.length || 0) === 0) issues.push("בסיס ידע ריק");
  if (activeAutomations.length === 0) issues.push("אין אוטומציות פעילות");
  if (failedPosts.length > 0)         issues.push(`${failedPosts.length} פוסטים נכשלו`);
  const healthScore = Math.max(0, 100 - issues.length * 20);

  // ── Derived flags for button / summary ────────────────────────────────
  const hasAsyncPending  = demoResults.some(r => r.status === "generating");
  const demoBusy         = demoRunning || hasAsyncPending;
  // Summary only shows when ALL items finished (no "running" or "generating")
  const allSettled       = demoResults.length > 0 &&
    demoResults.every(r => r.status !== "running" && r.status !== "generating");

  // Open summary popup when all demo items settle (including async videos)
  // Must be after allSettled is declared to avoid TDZ
  useEffect(() => {
    if (!demoRunning && allSettled) {
      setShowSummaryModal(true);
    }
  }, [demoRunning, allSettled]);

  // Video options: only platforms actually connected
  const videoOptions = uniquePlatforms.flatMap(p => {
    if (p === "instagram") return [
      { label: "Instagram Reel",  platform: "instagram", post_type: "reel"  },
      { label: "Instagram Story (וידאו)", platform: "instagram", post_type: "story", media_type: "video" },
    ];
    if (p === "tiktok")   return [{ label: "TikTok",        platform: "tiktok",   post_type: "feed" }];
    if (p === "facebook") return [{ label: "Facebook Reel", platform: "facebook", post_type: "reel" }];
    return [];
  });

  const runVideoTest = async () => {
    if (!videoTestPlatform) return;
    setVideoTestRunning(true);
    setVideoTestResult(null);
    const start = Date.now();
    try {
      const res = await base44.functions.invoke("demoRun", {
        client_id: client.id,
        platform:  videoTestPlatform.platform,
        post_type: videoTestPlatform.post_type,
        ...(videoTestPlatform.media_type ? { media_type: videoTestPlatform.media_type } : {}),
      });
      const data = res.data;
      if (!data.success || data.status !== "generating") {
        setVideoTestResult({ status: "failed", error: data.error || "לא התחיל job", steps: data.steps || [] });
        setVideoTestRunning(false);
        return;
      }
      const taskId = data.task_id;
      setVideoTestResult({ status: "generating", elapsed: 0 });
      // Poll checkVideoTask — stop at SUCCEEDED or FAILED, don't publish
      for (let i = 0; i < 180; i++) {
        await new Promise(r => setTimeout(r, 5000));
        try {
          const poll = await base44.functions.invoke("checkVideoTask", { taskId });
          const d = poll.data;
          const elapsed = Math.round((Date.now() - start) / 1000);
          if (d.status === "SUCCEEDED") {
            setVideoTestResult({ status: "done", videoUrl: d.videoUrl, elapsed });
            setVideoTestRunning(false);
            return;
          }
          if (d.status === "FAILED") {
            setVideoTestResult({ status: "failed", error: d.error?.message || "נכשל", elapsed });
            setVideoTestRunning(false);
            return;
          }
          setVideoTestResult({ status: "generating", elapsed });
        } catch (_) {}
      }
      setVideoTestResult({ status: "failed", error: "timeout — לא הסתיים תוך 15 דקות" });
    } catch (err) {
      setVideoTestResult({ status: "failed", error: err.message });
    }
    setVideoTestRunning(false);
  };

  return (
    <div className="space-y-4 max-w-3xl">

      {/* Sprint Post Preview Modal */}
      {sprintPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setSprintPreview(null)}>
          <div className="bg-[#141b2b] border border-white/5 rounded-2xl p-5 max-w-sm w-full mx-4 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="text-white font-semibold capitalize">{sprintPreview.platform}</span>
              <button onClick={() => setSprintPreview(null)} className="text-gray-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            {sprintPreview.image_url && (
              <img src={sprintPreview.image_url} alt="post" className="w-full rounded-lg object-cover max-h-64" />
            )}
            {sprintPreview.content_text && (
              <p className="text-sm text-gray-300 whitespace-pre-wrap">{sprintPreview.content_text}</p>
            )}
          </div>
        </div>
      )}

      {/* Health Score */}
      <div className={`rounded-xl p-4 border ${
        healthScore >= 80 ? "bg-emerald-900/10 border-emerald-700/30" :
        healthScore >= 60 ? "bg-amber-900/10 border-amber-700/30" :
        "bg-red-900/10 border-red-700/30"
      }`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-white font-bold text-lg">דוח תקינות מערכת</h2>
            <p className="text-xs text-gray-400 mt-0.5">{client?.name}</p>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-black ${
              healthScore >= 80 ? "text-emerald-400" :
              healthScore >= 60 ? "text-amber-400" : "text-red-400"
            }`}>{healthScore}%</div>
            <div className="text-xs text-gray-500">ציון תקינות</div>
          </div>
        </div>
        {issues.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {issues.map(i => (
              <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-red-900/30 text-red-400 border border-red-800/30">⚠ {i}</span>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-emerald-400">✓ כל המערכות תקינות</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* API Keys */}
        <Section title="מפתחות API" icon={Key}>
          {loadingKeys ? (
            <div className="flex items-center gap-2 text-xs text-gray-500"><Loader2 className="w-3 h-3 animate-spin" /> בודק...</div>
          ) : (
            <>
              {[
                { label: "Zernio",        key: "zernio" },
                { label: "Ideogram",      key: "ideogram" },
                { label: "Krea AI",       key: "krea" },
                { label: "Runway",        key: "runway" },
                { label: "Gemini/Google", key: "gemini" },
              ].map(({ label, key }) => {
                const ok = !!apiKeys[key];
                return (
                  <div key={label}>
                    <Row label={label}>
                      <StatusBadge ok={ok} warn={!ok} label={ok ? "✓ מוגדר" : "חסר"} />
                    </Row>
                  </div>
                );
              })}
              <div className="pt-1 flex items-center gap-3 flex-wrap">
                <button onClick={loadApiKeys} className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> רענן
                </button>
                <button
                  onClick={testLiveKeys}
                  disabled={liveKeyTesting}
                  className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 disabled:opacity-50 transition-colors"
                >
                  {liveKeyTesting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wifi className="w-3 h-3" />}
                  {liveKeyTesting ? "בודק..." : "בדוק חיבור חי"}
                </button>
              </div>
              {liveKeyTest && !liveKeyTest.error && (
                <div className="pt-1 space-y-1">
                  {["ideogram", "krea", "runway"].map(k => {
                    const r = liveKeyTest[k];
                    if (!r) return null;
                    return (
                      <div key={k} className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 capitalize">{k}</span>
                        {r.ok
                          ? <span className="text-[10px] text-emerald-400">
                              ✓ מחובר{r.credits != null ? ` · ${r.credits} קרדיטים` : ""}
                            </span>
                          : <span className="text-[10px] text-red-400" title={r.error}>
                              ✗ {r.status === 401 ? "מפתח שגוי" : r.error?.slice(0, 40)}
                            </span>
                        }
                      </div>
                    );
                  })}
                </div>
              )}
              {liveKeyTest?.error && (
                <p className="text-[10px] text-red-400 pt-1">{liveKeyTest.error}</p>
              )}
            </>
          )}
        </Section>

        {/* Zernio Connection */}
        <Section title="חיבור Zernio" icon={Wifi}>
          <Row label="Profile ID">
            <StatusBadge ok={!!client?.late_profile_id} label={client?.late_profile_id ? client.late_profile_id.slice(0, 14) + "…" : "חסר"} />
          </Row>
          <Row label="חשבונות מחוברים">
            <StatusBadge ok={lateAccounts.length > 0} label={`${lateAccounts.length} חשבונות`} />
          </Row>
          {uniquePlatforms.length > 0 && (
            <Row label="פלטפורמות">
              <div className="flex gap-1 flex-wrap justify-end">
                {uniquePlatforms.map(p => (
                  <span key={p} className="text-xs px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 capitalize">{p}</span>
                ))}
              </div>
            </Row>
          )}
          <div className="pt-1 flex items-center gap-2">
            <button
              onClick={testZernioConnection}
              disabled={zernioTesting}
              className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 disabled:opacity-50 transition-colors"
            >
              {zernioTesting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wifi className="w-3 h-3" />}
              {zernioTesting ? "בודק..." : "בדוק חיבור חי"}
            </button>
            {zernioTest && (
              zernioTest.connected
                ? <span className="text-xs text-emerald-400">✓ מחובר</span>
                : <span className="text-xs text-red-400" title={zernioTest.error}>✗ {zernioTest.error?.slice(0, 40)}</span>
            )}
          </div>
        </Section>

        {/* Automations */}
        <Section title="אוטומציות" icon={Zap}>
          <Row label="פעילות">
            <StatusBadge ok={activeAutomations.length > 0} label={`${activeAutomations.length} פעילות`} />
          </Row>
          {activeAutomations.slice(0, 2).map(a => (
            <Row key={a.id} label={a.name}>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-400">{a.platforms?.join(", ")}</span>
                <StatusBadge ok={true} label="פעיל" />
              </div>
            </Row>
          ))}
          {automationRuns.length > 0 && (
            <Row label="ריצה אחרונה">
              <span className="text-xs text-gray-300">
                {new Date(automationRuns[0].run_at).toLocaleDateString("he-IL")} — {automationRuns[0].posts_created} פוסטים
              </span>
            </Row>
          )}
        </Section>

        {/* Content Health */}
        <Section title="תוכן ומדיה" icon={Database}>
          <Row label="פריטי ידע">
            <StatusBadge ok={(knowledge?.length || 0) > 0} label={`${knowledge?.length || 0} פריטים`} />
          </Row>
          <Row label="סה״כ פוסטים">
            <span className="text-xs text-gray-300">{posts?.length || 0}</span>
          </Row>
          <Row label="פוסטים שנכשלו">
            <StatusBadge ok={failedPosts.length === 0} warn={failedPosts.length > 0} label={failedPosts.length === 0 ? "אין" : `${failedPosts.length} נכשלו`} />
          </Row>
          {failedPosts.slice(0, 2).map(p => (
            <div key={p.id} className="text-xs text-red-400/80 bg-red-900/10 rounded px-2 py-1 mt-1">
              #{p.serial_number} {p.platform} — {p.last_error?.slice(0, 55)}
            </div>
          ))}
        </Section>
      </div>

      {/* Recent Posts */}
      {recentPosts.length > 0 && (
        <Section title="פוסטים אחרונים" icon={TrendingUp}>
          <div className="space-y-1">
            {recentPosts.map(p => {
              const statusColor = { published: "text-emerald-400", failed: "text-red-400", pending_approval: "text-amber-400", scheduled: "text-blue-400", draft: "text-gray-500" }[p.status] || "text-gray-400";
              const statusLabel = { published: "פורסם", failed: "נכשל", pending_approval: "ממתין", scheduled: "מתוזמן", draft: "טיוטה" }[p.status] || p.status;
              return (
                <div key={p.id} className="flex items-center gap-3 py-1.5 border-b border-white/5/50 last:border-0">
                  <span className="text-xs text-gray-600 font-mono w-14 flex-shrink-0">#{p.serial_number}</span>
                  <span className="text-xs text-gray-400 capitalize w-20 flex-shrink-0">{p.platform}</span>
                  <span className="text-xs text-gray-300 flex-1 truncate">{p.content_text?.slice(0, 55) || "(ללא טקסט)"}</span>
                  <span className={`text-xs flex-shrink-0 ${statusColor}`}>{statusLabel}</span>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {/* Model Selectors */}
      <div className="bg-[#141b2b] border border-white/5/50 rounded-xl p-3 space-y-3">
        {/* Image */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Image className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-xs text-gray-400 font-medium">מודל תמונות</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "auto",     label: "אוטומטי", key: null },
              { id: "dalle3",   label: "DALL-E 3", key: "openai" },
              { id: "ideogram", label: "Ideogram",  key: "ideogram" },
              { id: "venice",   label: "Venice",    key: "venice" },
              { id: "krea",     label: "Krea",      key: "krea" },
              { id: "core",     label: "Core AI",   key: null },
            ].map(({ id, label, key }) => {
              const hasKey = !key || apiKeys[key];
              const isSelected = selectedImageModel === id;
              return (
                <button key={id} onClick={() => setSelectedImageModel(id)} disabled={!hasKey}
                  title={key && !hasKey ? `נדרש מפתח ${key} בהגדרות` : ""}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${isSelected ? "bg-violet-600 border-violet-500 text-white" : hasKey ? "bg-gray-800 border-gray-700 text-gray-300 hover:border-gray-500" : "bg-gray-800/40 border-gray-800 text-gray-600 cursor-not-allowed"}`}>
                  {label}{key && !hasKey && <span className="ml-1 opacity-50">🔒</span>}
                </button>
              );
            })}
          </div>
        </div>
        {/* Video */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Play className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-xs text-gray-400 font-medium">מודל וידאו (ריל / TikTok)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "auto",   label: "אוטומטי",    key: null },
              { id: "veo3",   label: "Veo 3.1",     key: "krea" },
              { id: "kling",  label: "Kling 1.5",   key: "krea" },
              { id: "runway", label: "Runway Gen4", key: "runway" },
              { id: "venice", label: "Venice",      key: "venice" },
            ].map(({ id, label, key }) => {
              const hasKey = !key || apiKeys[key];
              const isSelected = selectedVideoModel === id;
              return (
                <button key={id} onClick={() => setSelectedVideoModel(id)} disabled={!hasKey}
                  title={key && !hasKey ? `נדרש מפתח ${key} בהגדרות` : ""}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${isSelected ? "bg-blue-600 border-blue-500 text-white" : hasKey ? "bg-gray-800 border-gray-700 text-gray-300 hover:border-gray-500" : "bg-gray-800/40 border-gray-800 text-gray-600 cursor-not-allowed"}`}>
                  {label}{key && !hasKey && <span className="ml-1 opacity-50">🔒</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sprint Test */}
      <div className="bg-gray-900 border border-amber-700/30 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Sprint Test — בדיקת ייצור ללא פרסום</h3>
          </div>
          <button
            onClick={runSprintTest}
            disabled={sprintRunning || uniquePlatforms.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {sprintRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {sprintRunning ? "מריץ..." : "הרץ Sprint Test"}
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-3">
          מייצר פוסט לכל פלטפורמה (LLM + תמונה) ושומר כ"ממתין לאישור". <strong className="text-amber-400">לא מפרסם</strong>.
          {uniquePlatforms.length === 0 && <span className="text-red-400"> ⚠ הוסף חשבונות Zernio תחילה.</span>}
        </p>

        {sprintResult && (
          <div className="space-y-3">
            {sprintResult.checks && Object.keys(sprintResult.checks).length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {[{ key: "zernio_key", label: "Zernio Key" }, { key: "zernio_profile", label: "Zernio Profile" }].map(({ key, label }) => (
                  <div key={key} className={`text-center p-2 rounded-lg text-xs ${sprintResult.checks[key] ? "bg-emerald-900/20 text-emerald-400" : "bg-red-900/20 text-red-400"}`}>
                    <div className="font-semibold">{sprintResult.checks[key] ? "✓" : "✗"}</div>
                    <div>{label}</div>
                  </div>
                ))}
                <div className="text-center p-2 rounded-lg text-xs bg-gray-800 text-gray-300">
                  <div className="font-semibold">{sprintResult.checks.accounts_configured || 0}</div>
                  <div>חשבונות</div>
                </div>
              </div>
            )}
            {sprintResult.platforms?.length > 0 && (
              <div className="space-y-1.5">
                {sprintResult.platforms.map(p => (
                  <div key={p.platform} className={`flex items-center gap-3 p-2.5 rounded-lg border ${p.success ? "bg-emerald-900/10 border-emerald-700/30" : "bg-red-900/10 border-red-700/30"}`}>
                    {p.success ? <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" /> : <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
                    <span className="text-sm font-medium text-white capitalize w-24">{p.platform}</span>
                    {p.success
                      ? <span className="text-xs text-gray-400 flex-1">#{p.serial} · {p.has_image ? <span className="text-emerald-400">{p.image_source}</span> : <span className="text-amber-400">ללא תמונה{p.image_source && p.image_source !== "none" ? ` (${p.image_source})` : ""}</span>}</span>
                      : <span className="text-xs text-red-400 flex-1">{p.error}</span>}
                    {p.success && (
                      <button onClick={() => setSprintPreview(p)} className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {sprintResult.summary && (
              <div className="flex items-center gap-2">
                <div className={`flex-1 text-center text-sm font-semibold py-2 rounded-lg ${sprintResult.platforms?.every(p => p.success) ? "text-emerald-400 bg-emerald-900/10" : "text-amber-400 bg-amber-900/10"}`}>
                  {sprintResult.summary}
                </div>
                {onGoToTab && sprintResult.platforms?.some(p => p.success) && (
                  <button
                    onClick={() => onGoToTab("posts")}
                    className="flex items-center gap-1.5 px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white rounded-lg text-sm transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    צפה בפוסטים
                  </button>
                )}
              </div>
            )}
            {sprintResult.error && (
              <div className="text-red-400 text-xs bg-red-900/10 rounded-lg p-3">{sprintResult.error}</div>
            )}
          </div>
        )}
      </div>

      {/* Video Test — generate only, no publish */}
      <div className="bg-gray-900 border border-blue-700/30 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Play className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Video Test — ייצור וידאו ללא פרסום</h3>
          </div>
        </div>
        <p className="text-xs text-gray-500 mb-3">מריץ ייצור וידאו עם Krea ומציג את התוצאה. <strong className="text-blue-400">לא מפרסם</strong>.</p>

        <div className="flex items-center gap-2 mb-3">
          <select
            value={videoTestPlatform ? JSON.stringify(videoTestPlatform) : ""}
            onChange={e => setVideoTestPlatform(e.target.value ? JSON.parse(e.target.value) : null)}
            className="flex-1 bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2"
          >
            <option value="">בחר פלטפורמה...</option>
            {videoOptions.map(o => (
              <option key={o.label} value={JSON.stringify(o)}>{o.label}</option>
            ))}
          </select>
          <button
            onClick={runVideoTest}
            disabled={videoTestRunning || !videoTestPlatform}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {videoTestRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {videoTestRunning ? "מריץ..." : "הרץ"}
          </button>
        </div>

        {videoTestResult && (
          <div className="mt-2">
            {videoTestResult.status === "generating" && (
              <div className="flex items-center gap-2 text-blue-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                מייצר וידאו... {videoTestResult.elapsed ? `(${videoTestResult.elapsed}s)` : ""}
              </div>
            )}
            {videoTestResult.status === "done" && videoTestResult.videoUrl && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-sm">
                  <CheckCircle className="w-4 h-4" />
                  וידאו מוכן ({videoTestResult.elapsed}s)
                </div>
                <video src={videoTestResult.videoUrl} controls className="w-full rounded-lg max-h-64" />
              </div>
            )}
            {videoTestResult.status === "failed" && (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-1">
                  <p className="text-red-400 text-xs flex-1">{videoTestResult.error}</p>
                  {(videoTestResult.steps?.length > 0 || videoTestResult.error) && (
                    <button
                      onClick={() => navigator.clipboard.writeText(
                        [videoTestResult.error, ...(videoTestResult.steps || [])].filter(Boolean).join("\n")
                      )}
                      className="flex-shrink-0 p-0.5 rounded hover:bg-gray-700 text-gray-500 hover:text-gray-300"
                      title="העתק שגיאה + לוג"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {videoTestResult.steps?.length > 0 && (
                  <div className="bg-gray-900/60 rounded p-1.5 space-y-0.5 max-h-40 overflow-y-auto">
                    {videoTestResult.steps.map((s, i) => (
                      <div key={i} className="group flex items-start gap-1">
                        <p className="text-xs text-gray-500 font-mono flex-1">{s}</p>
                        <button
                          onClick={() => navigator.clipboard.writeText(s)}
                          className="opacity-0 group-hover:opacity-100 flex-shrink-0 text-gray-600 hover:text-gray-300 transition-opacity"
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
        )}
      </div>

      <DemoRunSection
        client={client}
        demoTestItems={demoTestItems}
        demoResults={demoResults}
        demoRunning={demoRunning}
        demoBusy={demoBusy}
        demoActive={demoActive}
        hasAsyncPending={hasAsyncPending}
        allSettled={allSettled}
        demoStartTime={demoStartTime}
        dbVerifying={dbVerifying}
        dbVerify={dbVerify}
        uniquePlatforms={uniquePlatforms}
        showSummaryModal={showSummaryModal}
        onRun={runDemo}
        onVerifyDb={verifyFromDb}
        onCloseSummary={() => setShowSummaryModal(false)}
        onGoToTab={onGoToTab}
      />

    </div>
  );
}