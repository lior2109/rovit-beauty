import { useState, useEffect, useMemo, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Heart, MessageCircle, Share2, MousePointer, Eye, TrendingUp, Loader2, RefreshCw, AlertCircle, Bookmark, ExternalLink, Image, X, ChevronLeft, ChevronRight, Search, ArrowUpDown } from "lucide-react";

const PLATFORM_COLORS = { instagram: "from-pink-500 to-orange-400", facebook: "from-blue-600 to-blue-400", twitter: "from-sky-500 to-sky-300" };

function PostPreviewModal({ post, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-3 py-1 rounded-full text-white bg-gradient-to-r ${PLATFORM_COLORS[post.platform] || "from-gray-600 to-gray-500"}`}>
              {post.platform}
            </span>
            {post.serial_number && (
              <span className="text-xs font-mono text-violet-400">#{post.serial_number}</span>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4 space-y-3">
          {post.image_url && (
            <img src={post.image_url} alt="" className="w-full rounded-xl object-cover max-h-64" />
          )}
          <p className="text-sm text-white whitespace-pre-wrap leading-relaxed">{post.content_text}</p>
          {post.hashtags && <p className="text-xs text-violet-400">{post.hashtags}</p>}
          {post.published_at && (
            <p className="text-xs text-gray-500">{new Date(post.published_at).toLocaleDateString("he-IL")} {new Date(post.published_at).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</p>
          )}
        </div>
      </div>
    </div>
  );
}

const PLATFORM_LABELS = { instagram: "Instagram", facebook: "Facebook", twitter: "Twitter/X" };

export default function ClientAnalyticsTab({ posts, client }) {
  const [platformFilter, setPlatformFilter] = useState("all");
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [dateFilter, setDateFilter] = useState("7");
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");
  const [apiPosts, setApiPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [previewPost, setPreviewPost] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [sortBy, setSortBy] = useState("date"); // "date" | "impressions" | "likes" | "comments" | "saves" | "clicks"
  const [sortDir, setSortDir] = useState("desc");
  const [refreshTick, setRefreshTick] = useState(0);

  const PAGE_SIZE = 20;

  const published = posts.filter(p => p.status === "published");
  const accounts = client?.late_accounts || [];
  
  // Auto-refresh every 30 minutes
  useEffect(() => {
    const interval = setInterval(() => setRefreshTick(t => t + 1), 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Reset state when client changes
  useEffect(() => {
    setSelectedAccount(null);
    setApiPosts([]);
    setError(null);
    setCurrentPage(1);
    setSearchText("");
  }, [client?.id]);

  // Set default account after reset
  useEffect(() => {
    if (accounts.length > 0 && !selectedAccount) {
      setSelectedAccount(accounts[0]);
    }
  }, [accounts, selectedAccount]);

  const platformAccounts = platformFilter === "all" 
    ? accounts 
    : accounts.filter(a => a.platform === platformFilter);

  const fromDate = useMemo(() => {
    if (customFromDate) return customFromDate;
    const d = new Date();
    d.setDate(d.getDate() - parseInt(dateFilter));
    return d.toISOString().split("T")[0];
  }, [dateFilter, customFromDate]);

  const toDate = customToDate || new Date().toISOString().split("T")[0];

  const fetchAnalytics = async () => {
    if (!client?.id || !selectedAccount?.account_id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke("getAnalytics", {
        client_id: client.id,
        accountId: selectedAccount.account_id,
        fromDate,
        toDate
      });
      const posts = res.data?.results?.[0]?.posts || res.data?.posts || [];
      setApiPosts(posts);
      if (posts.length === 0) {
        setError("לא נמצאו נתונים לטווח התאריכים. בדוק:\n1. שהחשבון מחובר בהגדרות (Connections)\n2. שטווח התאריכים בעל נתונים (4-8 במרץ לדוגמה)\n3. לחץ רענן");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnalytics(); }, [selectedAccount?.account_id, dateFilter, customFromDate, customToDate, refreshTick]);

  // Aggregate totals
  const totals = useMemo(() => {
    const t = { impressions: 0, reach: 0, likes: 0, comments: 0, shares: 0, saves: 0, clicks: 0 };
    apiPosts.forEach(p => {
      const m = p.metrics || {};
      Object.keys(t).forEach(k => { t[k] += m[k] || 0; });
    });
    return t;
  }, [apiPosts]);

  const engRate = totals.reach > 0
    ? (((totals.likes + totals.comments + totals.shares) / totals.reach) * 100).toFixed(1)
    : "0";

  // Timeline: posts per day from API data
  const timelineData = useMemo(() => {
    const byDay = {};
    apiPosts.forEach(p => {
      const key = new Date(p.publishedAt).toLocaleDateString("he-IL", { day: "2-digit", month: "2-digit" });
      byDay[key] = (byDay[key] || 0) + 1;
    });
    return Object.entries(byDay).map(([date, count]) => ({ date, count }));
  }, [apiPosts]);

  // Filter + sort + paginate posts
  const filteredPosts = useMemo(() => {
    let list = apiPosts.map((post, i) => ({
      ...post,
      _localPost: published.find(p => p.external_post_id && p.external_post_id === post.postId) || null,
    }));

    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      list = list.filter(p =>
        p._localPost?.content_text?.toLowerCase().includes(q) ||
        p._localPost?.hashtags?.toLowerCase().includes(q) ||
        p._localPost?.serial_number?.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      let av, bv;
      if (sortBy === "date") {
        av = new Date(a.publishedAt).getTime();
        bv = new Date(b.publishedAt).getTime();
      } else {
        av = a.metrics?.[sortBy] || 0;
        bv = b.metrics?.[sortBy] || 0;
      }
      return sortDir === "desc" ? bv - av : av - bv;
    });

    return list;
  }, [apiPosts, published, searchText, sortBy, sortDir]);

  const totalPages = Math.ceil(filteredPosts.length / PAGE_SIZE);
  const pagedPosts = filteredPosts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir(d => d === "desc" ? "asc" : "desc");
    } else {
      setSortBy(field);
      setSortDir("desc");
    }
    setCurrentPage(1);
  };

  const statCards = [
    { label: "פוסטים", value: apiPosts.length, icon: TrendingUp, color: "text-violet-400", bg: "bg-violet-900/30" },
    { label: "חשיפות", value: totals.impressions.toLocaleString(), icon: Eye, color: "text-sky-400", bg: "bg-sky-900/30" },
    { label: "לייקים", value: totals.likes.toLocaleString(), icon: Heart, color: "text-pink-400", bg: "bg-pink-900/30" },
    { label: "תגובות", value: totals.comments.toLocaleString(), icon: MessageCircle, color: "text-blue-400", bg: "bg-blue-900/30" },
    { label: "שמירות", value: totals.saves.toLocaleString(), icon: Bookmark, color: "text-amber-400", bg: "bg-amber-900/30" },
    { label: "% אינטראקציה", value: `${engRate}%`, icon: Share2, color: "text-emerald-400", bg: "bg-emerald-900/30" },
  ];

  if (accounts.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500 space-y-2">
        <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-20" />
        <p>אין חשבונות מחוברים</p>
        <p className="text-xs">עבור לטאב Connections כדי לחבר חשבון Instagram או Facebook</p>
      </div>
    );
  }

  if (published.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500 space-y-2">
        <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-20" />
        <p>אין פוסטים מפורסמים עדיין</p>
        <p className="text-xs">אנליטיקס יופיע לאחר פרסום הפוסט הראשון</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Account selector */}
            <div className="flex items-center gap-1 bg-[#141b2b] border border-white/5 rounded-lg p-1">
              {accounts.map(acc => (
                <button key={acc.account_id} onClick={() => setSelectedAccount(acc)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap
                    ${selectedAccount?.account_id === acc.account_id ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}>
                  {acc.label || acc.account_id.substring(0, 8)}
                </button>
              ))}
            </div>
            
            {/* Date filter presets */}
            <div className="flex items-center gap-1 bg-[#141b2b] border border-white/5 rounded-lg p-1">
              {[{ v: "7", l: "7 ימים" }, { v: "30", l: "30 ימים" }, { v: "90", l: "90 ימים" }].map(d => (
                <button key={d.v} onClick={() => { setDateFilter(d.v); setCustomFromDate(""); setCustomToDate(""); }}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors
                    ${dateFilter === d.v && !customFromDate ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}>
                  {d.l}
                </button>
              ))}
            </div>
          </div>
          <button onClick={fetchAnalytics} disabled={loading}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-700">
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            רענן
          </button>
        </div>

        {/* Custom date range */}
        <div className="bg-[#141b2b] border border-white/5 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-xs text-gray-400">טווח תאריכים מותאם:</label>
            <input type="date" value={customFromDate} onChange={e => setCustomFromDate(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-white px-2 py-1 rounded text-xs" />
            <span className="text-gray-500">עד</span>
            <input type="date" value={customToDate} onChange={e => setCustomToDate(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-white px-2 py-1 rounded text-xs" />
            {(customFromDate || customToDate) && (
              <button onClick={() => { setCustomFromDate(""); setCustomToDate(""); setDateFilter("7"); }}
                className="text-xs text-gray-500 hover:text-gray-300">✕ ביטול</button>
            )}
          </div>
          <p className="text-xs text-gray-500">💡 עדה: בחר 4-8 במרץ כדי לראות את ה-15 הפוסטים</p>
        </div>

        {/* Active account info */}
        {selectedAccount && (
          <div className="bg-violet-900/20 border border-violet-700/40 rounded-lg p-3">
            <p className="text-xs text-violet-300 font-medium">
              💬 מציג נתונים עבור: <strong>{selectedAccount.label || selectedAccount.account_id}</strong> ({selectedAccount.platform})
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-amber-900/20 border border-amber-700/40 rounded-lg px-4 py-3 text-sm text-amber-400 space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
          {apiPosts.length === 0 && (
            <div className="text-xs text-amber-300 space-y-1">
              <p>🔍 טיפים:</p>
              <ul className="list-disc list-inside">
                <li>בדוק ב-<strong>Connections</strong> שהחשבון מחובר (african_affiliate?)</li>
                <li>בחר טווח תאריכים עם נתונים (4-8 במרץ לדוגמה)</li>
                <li>לחץ על "רענן" כדי לעדכן את הנתונים</li>
              </ul>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 gap-2 text-gray-400 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
          טוען נתוני אנליטיקס מ-Late...
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {statCards.map(s => (
              <div key={s.label} className="bg-[#141b2b] border border-white/5 rounded-xl p-4">
                <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
                <div className="text-xl font-bold text-white">{s.value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Timeline chart */}
          <div className="bg-[#141b2b] border border-white/5 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4">פוסטים לאורך זמן</h3>
            {timelineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={timelineData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#6b7280" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: "8px", color: "#fff", fontSize: "12px" }} />
                  <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} name="פוסטים" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-36 text-gray-600 text-sm">אין נתונים לתקופה זו</div>
            )}
          </div>

          {/* Posts table */}
          {apiPosts.length > 0 && (
            <div className="bg-[#141b2b] border border-white/5 rounded-xl">
              {/* Header + search + sort */}
              <div className="px-5 py-3.5 border-b border-white/5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h3 className="text-sm font-semibold text-white">
                    פירוט פוסטים ({filteredPosts.length}{filteredPosts.length !== apiPosts.length ? ` / ${apiPosts.length}` : ""})
                  </h3>
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={e => { setSearchText(e.target.value); setCurrentPage(1); }}
                      placeholder="חיפוש בטקסט / האשטג / #מספר..."
                      className="bg-gray-800 border border-gray-700 text-white text-xs rounded-lg pl-3 pr-8 py-1.5 w-56 focus:outline-none focus:border-violet-500"
                    />
                    {searchText && (
                      <button onClick={() => { setSearchText(""); setCurrentPage(1); }} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                {/* Sort buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-gray-500">מיין לפי:</span>
                  {[
                    { key: "date", label: "תאריך" },
                    { key: "impressions", label: "חשיפות" },
                    { key: "likes", label: "לייקים" },
                    { key: "comments", label: "תגובות" },
                    { key: "saves", label: "שמירות" },
                    { key: "clicks", label: "קליקים" },
                  ].map(s => (
                    <button key={s.key} onClick={() => handleSort(s.key)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors
                        ${sortBy === s.key ? "bg-violet-600 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}>
                      {s.label}
                      {sortBy === s.key && <ArrowUpDown className="w-3 h-3" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-white/5">
                {pagedPosts.length === 0 ? (
                  <div className="py-10 text-center text-gray-500 text-sm">לא נמצאו תוצאות</div>
                ) : pagedPosts.map((post, i) => {
                  const m = post.metrics || {};
                  const localPost = post._localPost;
                  return (
                    <div
                      key={post.postId || i}
                      className="px-5 py-3 flex items-center gap-3 hover:bg-gray-800/30 cursor-pointer transition-colors"
                      onClick={() => localPost && setPreviewPost(localPost)}
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-gray-800 border border-gray-700">
                        {localPost?.image_url ? (
                          <img src={localPost.image_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Image className="w-4 h-4 text-gray-600" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        {localPost?.serial_number && (
                          <p className="text-xs font-mono text-violet-400 font-medium">#{localPost.serial_number}</p>
                        )}
                        <p className="text-xs text-gray-500">{new Date(post.publishedAt).toLocaleDateString("he-IL")}</p>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0 text-xs text-gray-400">
                        <span className="flex items-center gap-1"><Eye className="w-3 h-3 text-sky-500" />{(m.impressions||0).toLocaleString()}</span>
                        <span className="flex items-center gap-1"><Heart className="w-3 h-3 text-pink-500" />{(m.likes||0).toLocaleString()}</span>
                        <span className="hidden sm:flex items-center gap-1"><MessageCircle className="w-3 h-3 text-blue-500" />{(m.comments||0).toLocaleString()}</span>
                        <span className="hidden sm:flex items-center gap-1"><Bookmark className="w-3 h-3 text-amber-500" />{(m.saves||0).toLocaleString()}</span>
                        <span className="hidden md:flex items-center gap-1"><MousePointer className="w-3 h-3 text-emerald-500" />{(m.clicks||0).toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-5 py-3 border-t border-gray-800 flex items-center justify-between gap-3">
                  <p className="text-xs text-gray-500">
                    עמוד {currentPage} מתוך {totalPages} · {filteredPosts.length} פוסטים
                  </p>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                      className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 transition-colors">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, j) => {
                      const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
                      const page = start + j;
                      return (
                        <button key={page} onClick={() => setCurrentPage(page)}
                          className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors
                            ${page === currentPage ? "bg-violet-600 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}>
                          {page}
                        </button>
                      );
                    })}
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                      className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 transition-colors">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {previewPost && <PostPreviewModal post={previewPost} onClose={() => setPreviewPost(null)} />}
    </div>
  );
}