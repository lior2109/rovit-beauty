import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { X, Zap, Clock, FileText, Hash } from "lucide-react";

const PLATFORM_COLORS = {
  instagram: "bg-pink-500/20 text-pink-400",
  facebook: "bg-blue-500/20 text-blue-400",
  twitter: "bg-sky-500/20 text-sky-400"
};

const STATUS_STYLES = {
  draft: "bg-gray-700 text-gray-300",
  pending_approval: "bg-amber-900/40 text-amber-400",
  approved: "bg-blue-900/40 text-blue-400",
  scheduled: "bg-violet-900/40 text-violet-400",
  published: "bg-emerald-900/40 text-emerald-400",
  failed: "bg-red-900/40 text-red-400",
};
const STATUS_LABELS = {
  draft: "טיוטה",
  pending_approval: "ממתין לאישור",
  approved: "מאושר",
  scheduled: "מתוזמן",
  published: "פורסם",
  failed: "נכשל",
};

const TRIGGER_LABELS = { scheduled: "⏰ מתוזמן", manual: "▶ ידני" };

export default function AutomationHistoryModal({ automation, onClose }) {
  const [runs, setRuns] = useState([]);
  const [posts, setPosts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const runsData = await base44.entities.AutomationRun.filter(
        { automation_id: automation.id },
        "-run_at",
        50
      );
      setRuns(runsData);

      // Fetch posts for all runs
      const allPostIds = runsData.flatMap(r => r.post_ids || []);
      if (allPostIds.length > 0) {
        const allPosts = await base44.entities.ContentPost.filter({ automation_id: automation.id }, "-created_date", 200);
        const postsMap = {};
        allPosts.forEach(p => { postsMap[p.id] = p; });
        setPosts(postsMap);
      }
      setLoading(false);
    };
    load();
  }, [automation.id]);

  const formatDate = (iso) => {
    if (!iso) return "";
    return new Date(iso).toLocaleString("he-IL", {
      timeZone: "Asia/Jerusalem",
      day: "numeric", month: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div>
            <h2 className="font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-400" />
              היסטוריית ריצות — {automation.name}
            </h2>
            {automation.serial_number && (
              <span className="text-xs font-mono text-gray-500">#{automation.serial_number}</span>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading && (
            <div className="flex items-center justify-center py-10">
              <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {!loading && runs.length === 0 && (
            <div className="text-center py-10 text-gray-500">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>אין היסטוריית ריצות עדיין</p>
            </div>
          )}

          {!loading && runs.map((run, idx) => (
            <div key={run.id || idx} className="bg-gray-800 border border-gray-700 rounded-xl p-4 space-y-3">
              {/* Run header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-violet-400 flex-shrink-0" />
                  <span className="text-sm text-white font-medium">{formatDate(run.run_at)}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-700 text-gray-400">
                    {TRIGGER_LABELS[run.trigger] || run.trigger}
                  </span>
                </div>
                <span className="text-xs text-gray-400">
                  {run.posts_created} פוסט{run.posts_created !== 1 ? "ים" : ""}
                </span>
              </div>

              {/* Platforms */}
              {run.platforms?.length > 0 && (
                <div className="flex gap-1.5 flex-wrap">
                  {run.platforms.map(p => (
                    <span key={p} className={`text-xs px-2 py-0.5 rounded-full capitalize ${PLATFORM_COLORS[p] || "bg-gray-700 text-gray-300"}`}>
                      {p}
                    </span>
                  ))}
                </div>
              )}

              {/* Posts */}
              {run.post_ids?.length > 0 && (
                <div className="space-y-2">
                  {run.post_ids.map((postId, pIdx) => {
                    const post = posts[postId];
                    const serial = run.serial_numbers?.[pIdx];
                    return (
                      <div key={postId} className="bg-gray-900 rounded-lg p-3 flex gap-3 items-start">
                        {post?.image_url && (
                          <img src={post.image_url} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {serial && (
                              <span className="text-xs font-mono bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded">
                                #{serial}
                              </span>
                            )}
                            {post && (
                              <span className={`text-xs px-1.5 py-0.5 rounded-full capitalize ${PLATFORM_COLORS[post.platform] || ""}`}>
                                {post.platform}
                                {(post.platform === "instagram" || post.platform === "facebook") && post.instagram_post_type && (
                                  <span className="mr-1 opacity-80">· {post.instagram_post_type === "story" ? "סטורי" : "פוסט"}</span>
                                )}
                              </span>
                            )}
                          </div>
                          {post ? (
                            <>
                              <p className="text-xs text-gray-400 line-clamp-2">{post.content_text}</p>
                              {post.status && (
                                <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[post.status] || "bg-gray-700 text-gray-400"}`}>
                                  {STATUS_LABELS[post.status] || post.status}
                                </span>
                              )}
                            </>
                          ) : (
                            <p className="text-xs text-gray-600 italic">פוסט נמחק</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}