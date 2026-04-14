import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Wand2, Pencil, Trash2, Check, X, Calendar, Zap, RefreshCw, Eye, ThumbsDown, Loader2, ChevronRight, ChevronLeft, RotateCcw, AlertCircle } from "lucide-react";

const PAGE_SIZE = 10;

const PLATFORM_COLORS = {
  instagram: "bg-pink-500/20 text-pink-400",
  facebook: "bg-blue-500/20 text-blue-400",
  twitter: "bg-sky-500/20 text-sky-400"
};
const STATUS_COLORS = {
  draft: "bg-gray-700 text-gray-300", pending_approval: "bg-amber-900/40 text-amber-400",
  approved: "bg-blue-900/40 text-blue-400", scheduled: "bg-violet-900/40 text-violet-400",
  published: "bg-emerald-900/40 text-emerald-400", failed: "bg-red-900/40 text-red-400"
};
const STATUS_LABELS = { draft: "טיוטה", pending_approval: "ממתין", approved: "מאושר", scheduled: "מתוזמן", published: "פורסם", failed: "נכשל" };

function PostPreviewModal({ post, onClose }) {
  const platformColors = {
    instagram: "from-pink-500 to-orange-400",
    facebook: "from-blue-600 to-blue-400",
    twitter: "from-sky-500 to-sky-300"
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <span className={`text-xs font-bold px-3 py-1 rounded-full text-white bg-gradient-to-r ${platformColors[post.platform] || "from-gray-600 to-gray-500"}`}>
            {post.platform}
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4 space-y-3">
          {post.image_url && (
            <img src={post.image_url} alt="" className="w-full rounded-xl object-cover max-h-64" />
          )}
          <p className="text-sm text-white whitespace-pre-wrap leading-relaxed">{post.content_text}</p>
          {post.hashtags && (
            <p className="text-xs text-violet-400">{post.hashtags}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function EditPostModal({ post, clientId, onClose, onSave }) {
  const [form, setForm] = useState({
    content_text: post.content_text || "",
    hashtags: post.hashtags || "",
    image_url: post.image_url || "",
    status: post.status || "draft",
    scheduled_time: post.scheduled_time || "",
    automation_id: post.automation_id || ""
  });
  const [automations, setAutomations] = useState([]);

  useEffect(() => {
    base44.entities.Automation.filter({ client_id: clientId }, "name", 50).then(setAutomations);
  }, [clientId]);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await base44.entities.ContentPost.update(post.id, form);
    onSave();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#141b2b] border-b border-white/5 px-5 py-4 flex items-center justify-between">
          <h2 className="font-bold text-white flex items-center gap-2">
            <Pencil className="w-4 h-4 text-violet-400" /> עריכת פוסט
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">טקסט הפוסט</label>
            <textarea value={form.content_text} onChange={e => setForm(f => ({ ...f, content_text: e.target.value }))}
              rows={5} className="w-full bg-[#1e2738] border border-white/5 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600 resize-none" />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">האשטגים</label>
            <input value={form.hashtags} onChange={e => setForm(f => ({ ...f, hashtags: e.target.value }))}
              className="w-full bg-[#1e2738] border border-white/5 text-violet-400 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600" />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">קישור לתמונה</label>
            <input value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
              className="w-full bg-[#1e2738] border border-white/5 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600" />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">סטטוס</label>
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
              className="w-full bg-[#1e2738] border border-white/5 text-white rounded-lg px-3 py-2 text-sm focus:outline-none">
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          {/* Automation assignment */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">שייך לאוטומציה</label>
            <select value={form.automation_id} onChange={e => setForm(f => ({ ...f, automation_id: e.target.value }))}
              className="w-full bg-[#1e2738] border border-white/5 text-white rounded-lg px-3 py-2 text-sm focus:outline-none">
              <option value="">ללא אוטומציה</option>
              {automations.map(a => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            {form.automation_id && automations.find(a => a.id === form.automation_id) && (
              <p className="text-xs text-violet-400 mt-1 flex items-center gap-1">
                <Zap className="w-3 h-3" />
                הפוסט יפורסם לפי שעות האוטומציה: {automations.find(a => a.id === form.automation_id)?.scheduled_times?.join(", ")}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">תאריך</label>
              <input 
                type="date"
                value={form.scheduled_time ? form.scheduled_time.slice(0, 10) : ""}
                onChange={e => {
                  const date = e.target.value;
                  const time = form.scheduled_time ? form.scheduled_time.slice(11, 16) : "09:00";
                  setForm(f => ({ ...f, scheduled_time: date ? `${date}T${time}` : "" }));
                }}
                className="w-full bg-[#1e2738] border border-white/5 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">שעה</label>
              <input 
                type="time"
                value={form.scheduled_time ? form.scheduled_time.slice(11, 16) : ""}
                onChange={e => {
                  const time = e.target.value;
                  const date = form.scheduled_time ? form.scheduled_time.slice(0, 10) : new Date().toISOString().slice(0, 10);
                  setForm(f => ({ ...f, scheduled_time: time ? `${date}T${time}` : "" }));
                }}
                className="w-full bg-[#1e2738] border border-white/5 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>
          <button onClick={save} disabled={saving}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium transition-colors">
            {saving ? "שומר..." : <><Check className="w-4 h-4" /> שמור שינויים</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// Parse ai_prompt_used to extract source, post type, and provider
function parsePostMeta(post) {
  const raw = post.ai_prompt_used || "";
  const gen = post.generation_source || "";

  // Video jobs — "krea_job:xxx" or "runway:xxx"
  if (raw.startsWith("krea_job:")) {
    const type = post.instagram_post_type || post.facebook_post_type || "reel";
    return { source: "Demo", postType: type, provider: "Krea", isVideo: true };
  }
  if (raw.startsWith("runway:")) {
    const type = post.instagram_post_type || post.facebook_post_type || "reel";
    return { source: "Demo", postType: type, provider: "Runway", isVideo: true };
  }

  // Image/feed — "demo:platform:type:provider"
  if (raw.startsWith("demo:")) {
    const parts = raw.split(":");
    const postType = parts[2] || post.instagram_post_type || post.facebook_post_type || "feed";
    const prov = parts[3] || "";
    const provider = prov === "ideogram" ? "Ideogram" : prov === "krea" ? "Krea" : prov === "core" ? "Core AI" : "";
    return { source: "Demo", postType, provider, isVideo: false };
  }

  // Sprint test — "sprint:platform:provider" or legacy "test:sprint:platform"
  if (raw.startsWith("sprint:")) {
    const parts = raw.split(":");
    const prov = parts[2] || "";
    const provider = prov === "ideogram" ? "Ideogram" : prov === "krea" ? "Krea" : prov === "gemini" ? "Gemini" : prov ? "Core AI" : "";
    return { source: "Sprint", postType: post.instagram_post_type || post.facebook_post_type || "feed", provider, isVideo: false };
  }
  if (raw.startsWith("test:sprint:")) {
    return { source: "Sprint", postType: post.instagram_post_type || post.facebook_post_type || "feed", provider: "", isVideo: false };
  }

  // Auto/cron generated
  if (gen === "auto" || gen === "automation") {
    return { source: "Auto", postType: post.instagram_post_type || post.facebook_post_type || "feed", provider: "", isVideo: false };
  }

  return { source: "", postType: post.instagram_post_type || post.facebook_post_type || "", provider: "", isVideo: !!post.video_url };
}

const SOURCE_STYLE = {
  "Demo":   "bg-violet-900/40 text-violet-300",
  "Sprint": "bg-amber-900/40 text-amber-300",
  "Auto":   "bg-blue-900/40 text-blue-300",
};
const TYPE_STYLE = {
  "feed":  "bg-gray-800 text-gray-400",
  "story": "bg-pink-900/40 text-pink-300",
  "reel":  "bg-orange-900/40 text-orange-300",
  "video": "bg-purple-900/40 text-purple-300",
};

export default function ClientPostsTab({ posts, onCreatePost, onReload }) {
  const [editingPost, setEditingPost] = useState(null);
  const [previewPost, setPreviewPost] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [approvingId, setApprovingId] = useState(null);
  const [approvingAll, setApprovingAll] = useState(false);
  const [page, setPage] = useState(1);

  const deletePost = async (id) => {
    if (!confirm("למחוק פוסט זה?")) return;
    await base44.entities.ContentPost.delete(id);
    onReload();
  };

  // Approve: call backend to auto-schedule based on automation rules
  const approvePost = async (post) => {
    setApprovingId(post.id);
    try {
      if (post.automation_id) {
        // Has an automation → schedule via backend (calculates next available slot)
        await base44.functions.invoke("approveAndSchedulePost", { post_id: post.id });
      } else {
        // No automation → just mark approved
        await base44.entities.ContentPost.update(post.id, { status: "approved" });
      }
      onReload();
    } finally {
      setApprovingId(null);
    }
  };

  const approveAll = async () => {
    const pending = posts.filter(p => p.status === "pending_approval");
    if (!confirm(`לאשר את כל ${pending.length} הפוסטים הממתינים?`)) return;
    setApprovingAll(true);
    try {
      for (const p of pending) await approvePost(p);
      onReload();
    } finally {
      setApprovingAll(false);
    }
  };

  const rejectPost = async (id) => {
    if (!confirm("לדחות ולמחוק פוסט זה?")) return;
    await base44.entities.ContentPost.delete(id);
    onReload();
  };

  const [retryingId, setRetryingId] = useState(null);
  const retryPost = async (post) => {
    setRetryingId(post.id);
    try {
      await base44.entities.ContentPost.update(post.id, {
        status: "scheduled",
        queue_status: "pending",
        retry_count: 0,
        last_error: null,
        next_retry_at: null
      });
      onReload();
    } finally {
      setRetryingId(null);
    }
  };

  const isExpired = (p) =>
    p.scheduled_time && new Date(p.scheduled_time) < new Date() && p.status !== "published";

  const isHistory = (p) => p.status === "published" || p.status === "failed" || isExpired(p) || p.status === "approved";

  const filtered = posts.filter(p => {
    if (filterStatus === "all") return !isHistory(p);
    if (filterStatus === "history") return isHistory(p);
    if (filterStatus === "scheduled") return p.status === "scheduled" && !isExpired(p);
    return p.status === filterStatus && !isHistory(p);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Filter + create button */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex gap-1 bg-[#141b2b] p-1 rounded-lg border border-white/5">
          {[{ key: "all", label: "פעילים" }, { key: "pending_approval", label: "ממתינים" }, { key: "scheduled", label: "מתוזמנים" }, { key: "history", label: "היסטוריה" }].map(f => (
            <button key={f.key} onClick={() => { setFilterStatus(f.key); setPage(1); }}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${filterStatus === f.key ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 mr-auto">
          <button onClick={onReload}
            className="flex items-center gap-1.5 bg-[#1e2738] hover:bg-[#242f45] text-gray-300 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border border-white/5">
            <RefreshCw className="w-3.5 h-3.5" /> רענון
          </button>
          {filterStatus === "pending_approval" && filtered.length > 1 && (
            <button onClick={approveAll} disabled={approvingAll}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors">
              {approvingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {approvingAll ? "מאשר..." : `אשר הכל (${filtered.length})`}
            </button>
          )}
          {posts.filter(p => p.status === "failed").length > 0 && (
            <button onClick={async () => {
              const failedPosts = posts.filter(p => p.status === "failed");
              if (!confirm(`למחוק ${failedPosts.length} פוסטים נכשלים?`)) return;
              await Promise.all(failedPosts.map(p => base44.entities.ContentPost.delete(p.id)));
              onReload();
            }}
              className="flex items-center gap-1.5 bg-red-900/60 hover:bg-red-700 text-red-300 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border border-red-800">
              <Trash2 className="w-3.5 h-3.5" /> מחק נכשלים ({posts.filter(p => p.status === "failed").length})
            </button>
          )}
          <button onClick={onCreatePost}
            className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors">
            <Wand2 className="w-3.5 h-3.5" /> צור פוסט
          </button>
        </div>
      </div>

      {/* Pagination - top */}
      {filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between bg-[#141b2b] border border-white/5 rounded-lg px-3 py-2">
          <span className="text-xs text-gray-500">{filtered.length} פוסטים | עמוד {currentPage} מתוך {totalPages}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
              <button key={n} onClick={() => setPage(n)}
                className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${currentPage === n ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white hover:bg-gray-800"}`}>
                {n}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-500 bg-[#141b2b] rounded-xl border border-white/5">
          <Wand2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p>אין פוסטים להצגה</p>
          <button onClick={onCreatePost} className="mt-3 text-violet-400 hover:text-violet-300 text-sm">
            צור פוסט ראשון →
          </button>
        </div>
      )}

      {/* Pending approval: grid layout for batch review */}
      {filterStatus === "pending_approval" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {paginated.map(post => (
            <div key={post.id} className="bg-[#141b2b] border border-white/5 rounded-xl overflow-hidden flex flex-col">
              {post.image_url && (
                <img src={post.image_url} alt="" className="w-full h-44 object-cover" />
              )}
              {!post.image_url && (
                <div className="w-full h-16 bg-[#1e2738] flex items-center justify-center">
                  <span className="text-gray-600 text-xs">ללא תמונה</span>
                </div>
              )}
              <div className="p-3 flex flex-col gap-2 flex-1">
                {(() => {
                  const meta = parsePostMeta(post);
                  return (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${PLATFORM_COLORS[post.platform] || "bg-gray-700 text-gray-300"}`}>{post.platform}</span>
                      {meta.postType && <span className={`text-xs px-1.5 py-0.5 rounded capitalize ${TYPE_STYLE[meta.postType] || "bg-gray-800 text-gray-400"}`}>{meta.postType}</span>}
                      {meta.source && <span className={`text-xs px-1.5 py-0.5 rounded ${SOURCE_STYLE[meta.source] || "bg-gray-800 text-gray-400"}`}>{meta.source}</span>}
                      {meta.provider && <span className="text-[10px] text-gray-500 font-mono">{meta.provider}</span>}
                      {post.serial_number && <span className="text-xs font-mono bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded">#{post.serial_number}</span>}
                    </div>
                  );
                })()}
                <p className="text-sm text-gray-300 leading-relaxed flex-1">{post.content_text}</p>
                {post.hashtags && <p className="text-xs text-violet-400">{post.hashtags}</p>}
                <div className="flex gap-2 pt-1 border-t border-white/5">
                  <button onClick={() => approvePost(post)} disabled={approvingId === post.id}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-lg transition-colors text-xs font-bold">
                    {approvingId === post.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    {approvingId === post.id ? "מאשר..." : "אשר"}
                  </button>
                  <button onClick={() => setEditingPost(post)}
                    className="p-1.5 text-gray-500 hover:text-white hover:bg-gray-800 rounded-lg transition-colors">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => rejectPost(post.id)}
                    className="p-1.5 text-red-500 hover:text-red-300 hover:bg-red-900/20 rounded-lg transition-colors">
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => deletePost(post.id)}
                    className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-gray-800 rounded-lg transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* All other statuses: original list layout */
        paginated.map(post => (
          <div key={post.id} className="bg-[#141b2b] border border-white/5 rounded-xl p-4 flex gap-4">
            {post.image_url && (
              <div className="relative flex-shrink-0">
                <img src={post.image_url} alt="" className="w-20 h-20 rounded-lg object-cover" />
                <span className={`absolute -bottom-1 -right-1 text-[9px] font-bold px-1 py-0.5 rounded ${PLATFORM_COLORS[post.platform] || "bg-gray-700 text-gray-300"}`}>
                  {post.platform === "instagram" ? "IG" : post.platform === "facebook" ? "FB" : post.platform === "twitter" ? "TW" : post.platform?.slice(0,2).toUpperCase()}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              {(() => {
                const meta = parsePostMeta(post);
                return (
                  <>
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${PLATFORM_COLORS[post.platform] || "bg-gray-700 text-gray-300"}`}>{post.platform}</span>
                      {meta.postType && <span className={`text-xs px-1.5 py-0.5 rounded capitalize ${TYPE_STYLE[meta.postType] || "bg-gray-800 text-gray-400"}`}>{meta.postType}{meta.isVideo ? " 🎬" : ""}</span>}
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[post.status]}`}>{STATUS_LABELS[post.status]}</span>
                      {meta.source && <span className={`text-xs px-1.5 py-0.5 rounded ${SOURCE_STYLE[meta.source] || "bg-gray-800 text-gray-400"}`}>{meta.source}</span>}
                      {meta.provider && <span className="text-[10px] text-gray-500 font-mono">{meta.provider}</span>}
                      {post.serial_number && <span className="text-xs font-mono bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded">#{post.serial_number}</span>}
                    </div>
                    {post.status === "scheduled" && (
                      <div className="flex items-center gap-1 mb-1">
                        <Calendar className="w-3 h-3 text-violet-400" />
                        <span className="text-xs text-violet-300 font-medium">
                          {post.scheduled_time
                            ? `מתוזמן ל־${new Date(post.scheduled_time).toLocaleDateString("he-IL", { weekday: "short", day: "numeric", month: "numeric" })} ב־${new Date(post.scheduled_time).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}`
                            : "ממתין לתזמון — יפורסם בקרוב"}
                        </span>
                      </div>
                    )}
                    {post.published_at && post.status === "published" && (
                      <div className="flex items-center gap-1 mb-1">
                        <Calendar className="w-3 h-3 text-gray-500" />
                        <span className="text-xs text-gray-500">
                          פורסם {new Date(post.published_at).toLocaleDateString("he-IL", { day: "numeric", month: "numeric" })} ב־{new Date(post.published_at).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    )}
                  </>
                );
              })()}
              <p className="text-sm text-gray-300 line-clamp-2">{post.content_text}</p>
              {post.hashtags && <p className="text-xs text-violet-400 mt-1 line-clamp-1">{post.hashtags}</p>}
              {post.status === "failed" && post.last_error && (
                <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  <span className="line-clamp-1">{post.last_error}</span>
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5 flex-shrink-0">
              <button onClick={() => setPreviewPost(post)} title="תצוגה מקדימה"
                className="p-1.5 text-gray-500 hover:text-emerald-400 hover:bg-emerald-900/20 rounded-lg transition-colors">
                <Eye className="w-3.5 h-3.5" />
              </button>
              {post.status === "failed" && (
                <button onClick={() => retryPost(post)} title="נסה שוב" disabled={retryingId === post.id}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-600/80 hover:bg-amber-500 disabled:opacity-60 text-white rounded-lg transition-colors text-xs font-bold">
                  {retryingId === post.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  {retryingId === post.id ? "..." : "נסה שוב"}
                </button>
              )}
              {post.status === "draft" && (
                <button onClick={async () => {
                  try {
                    await base44.functions.invoke("publishToLate", { post_id: post.id, publish_now: true });
                    onReload();
                  } catch (error) {
                    alert(`שגיאה בפרסום: ${error.response?.data?.error || error.message}`);
                  }
                }} title="פרסום" className="p-1.5 text-gray-500 hover:text-emerald-400 hover:bg-emerald-900/20 rounded-lg transition-colors">
                  <Zap className="w-3.5 h-3.5" />
                </button>
              )}
              <button onClick={() => setEditingPost(post)} className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => deletePost(post.id)} className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded-lg transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))
      )}

      {previewPost && <PostPreviewModal post={previewPost} onClose={() => setPreviewPost(null)} />}
      {editingPost && (
        <EditPostModal post={editingPost} clientId={editingPost.client_id} onClose={() => setEditingPost(null)} onSave={() => { setEditingPost(null); onReload(); }} />
      )}
    </div>
  );
}