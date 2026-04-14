import { useState } from "react";
import { ChevronRight, ChevronLeft, Instagram, Facebook, Twitter, Clock, Eye, X } from "lucide-react";

const PLATFORM_COLORS = {
  instagram: { dot: "bg-pink-500", badge: "bg-pink-500/20 text-pink-400 border border-pink-500/30", bar: "bg-gradient-to-r from-pink-500 to-orange-400" },
  facebook: { dot: "bg-blue-500", badge: "bg-blue-500/20 text-blue-400 border border-blue-500/30", bar: "bg-blue-500" },
  twitter: { dot: "bg-sky-400", badge: "bg-sky-500/20 text-sky-400 border border-sky-500/30", bar: "bg-sky-400" }
};

const STATUS_COLORS = {
  draft: "bg-gray-700 text-gray-300",
  pending_approval: "bg-amber-900/40 text-amber-400",
  approved: "bg-blue-900/40 text-blue-400",
  scheduled: "bg-violet-900/40 text-violet-300",
  published: "bg-emerald-900/40 text-emerald-400",
  failed: "bg-red-900/40 text-red-400"
};

const STATUS_LABELS = { draft: "טיוטה", pending_approval: "ממתין", approved: "מאושר", scheduled: "מתוזמן", published: "פורסם", failed: "נכשל" };
const DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

const PlatformIcon = ({ platform, size = 12 }) => {
  if (platform === "instagram") return <Instagram style={{ width: size, height: size }} />;
  if (platform === "facebook") return <Facebook style={{ width: size, height: size }} />;
  return <Twitter style={{ width: size, height: size }} />;
};

function PostPopover({ post, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${PLATFORM_COLORS[post.platform]?.badge}`}>
              <PlatformIcon platform={post.platform} size={11} />
              {post.platform === "twitter" ? "X / Twitter" : post.platform}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[post.status]}`}>{STATUS_LABELS[post.status]}</span>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
        </div>
        {post.image_url && (
          <img src={post.image_url} alt="" className="w-full max-h-48 object-cover" />
        )}
        <div className="p-4 space-y-3">
          {post.scheduled_time && (
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Clock className="w-3.5 h-3.5" />
              {new Date(post.scheduled_time).toLocaleDateString("he-IL", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              {" · "}
              {new Date(post.scheduled_time).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}
            </div>
          )}
          <p className="text-sm text-gray-200 leading-relaxed">{post.content_text}</p>
          {post.hashtags && <p className="text-xs text-violet-400">{post.hashtags}</p>}
          {post.serial_number && <p className="text-xs text-gray-600 font-mono">#{post.serial_number}</p>}
        </div>
      </div>
    </div>
  );
}

export default function ClientCalendarTab({ posts, automations = [] }) {
  const [current, setCurrent] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [viewMode, setViewMode] = useState("weekly");
  const [previewPost, setPreviewPost] = useState(null);
  const [filterPlatform, setFilterPlatform] = useState("all");

  const year = current.getFullYear();
  const month = current.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const getEffectiveScheduledTime = (post) => {
    if (post.scheduled_time) return post.scheduled_time;
    if (post.status === "approved" && post.automation_id) {
      const automation = automations.find(a => a.id === post.automation_id);
      if (automation) {
        const nextDate = getNextScheduledDate(automation);
        const time = automation.default_time || "09:00";
        return new Date(`${nextDate}T${time}`).toISOString();
      }
    }
    return null;
  };

  const getNextScheduledDate = (automation) => {
    const todayD = new Date(); todayD.setHours(0, 0, 0, 0);
    const days = automation.days_of_week || [];
    let nextDate = new Date(todayD);
    if (automation.frequency === "daily") nextDate.setDate(nextDate.getDate() + 1);
    else if (automation.frequency === "every2days") nextDate.setDate(nextDate.getDate() + 2);
    else {
      for (let i = 1; i <= 7; i++) {
        const c = new Date(todayD); c.setDate(c.getDate() + i);
        if (days.includes(c.getDay())) { nextDate = c; break; }
      }
    }
    return nextDate.toISOString().split('T')[0];
  };

  const filteredPosts = filterPlatform === "all" ? posts : posts.filter(p => p.platform === filterPlatform);

  const getPostsForDay = (day, yr = year, mo = month) => {
    const date = `${yr}-${String(mo + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return filteredPosts.filter(p => {
      const t = getEffectiveScheduledTime(p);
      return t && t.startsWith(date);
    });
  };

  const getWeekPosts = () => {
    const weekStart = new Date(current);
    weekStart.setDate(current.getDate() - current.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart); d.setDate(weekStart.getDate() + i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return { date: d, dateStr, posts: filteredPosts.filter(p => { const t = getEffectiveScheduledTime(p); return t && t.startsWith(dateStr); }) };
    });
  };

  const getDayPosts = () => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(current.getDate()).padStart(2, "0")}`;
    return filteredPosts.filter(p => { const t = getEffectiveScheduledTime(p); return t && t.startsWith(dateStr); });
  };

  const totalPostsThisMonth = Array.from({ length: daysInMonth }, (_, i) => getPostsForDay(i + 1)).flat().length;

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header bar: view mode + filters + stats */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* View mode */}
        <div className="flex gap-1 bg-[#141b2b] border border-white/5 rounded-xl p-1">
          {[{ key: "daily", label: "יומי" }, { key: "weekly", label: "שבועי" }, { key: "monthly", label: "חודשי" }].map(({ key, label }) => (
            <button key={key} onClick={() => setViewMode(key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${viewMode === key ? "bg-violet-600 text-white shadow-lg shadow-violet-900/40" : "text-gray-400 hover:text-white"}`}>
              {label}
            </button>
          ))}
        </div>

        {/* Platform filter */}
        <div className="flex gap-1 bg-[#141b2b] border border-white/5 rounded-xl p-1">
          {[{ key: "all", label: "הכל" }, { key: "instagram", label: "Instagram" }, { key: "facebook", label: "Facebook" }, { key: "twitter", label: "X" }].map(({ key, label }) => (
            <button key={key} onClick={() => setFilterPlatform(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filterPlatform === key ? "bg-gray-700 text-white" : "text-gray-500 hover:text-gray-300"}`}>
              {label}
            </button>
          ))}
        </div>

        {/* Month stats */}
        {viewMode === "monthly" && (
          <div className="mr-auto flex items-center gap-2 bg-[#141b2b] border border-white/5 rounded-xl px-4 py-2">
            <span className="text-xs text-gray-400">פוסטים החודש:</span>
            <span className="text-sm font-bold text-violet-400">{totalPostsThisMonth}</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between bg-[#141b2b] border border-white/5 rounded-xl px-5 py-3">
        <button onClick={viewMode === "daily" ? () => setCurrent(new Date(year, month, current.getDate() - 1)) : viewMode === "weekly" ? () => setCurrent(new Date(current.getTime() - 7 * 86400000)) : () => setCurrent(new Date(year, month - 1, 1))}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <h3 className="text-white font-bold text-base">
            {viewMode === "daily" && current.toLocaleDateString("he-IL", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            {viewMode === "weekly" && `שבוע ${MONTHS[current.getMonth()]} ${current.getFullYear()}`}
            {viewMode === "monthly" && `${MONTHS[month]} ${year}`}
          </h3>
        </div>
        <button onClick={viewMode === "daily" ? () => setCurrent(new Date(year, month, current.getDate() + 1)) : viewMode === "weekly" ? () => setCurrent(new Date(current.getTime() + 7 * 86400000)) : () => setCurrent(new Date(year, month + 1, 1))}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Daily view */}
      {viewMode === "daily" && (
        <div className="bg-[#141b2b] border border-white/5 rounded-xl p-5">
          {getDayPosts().length === 0 ? (
            <div className="text-center py-10 text-gray-600">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">אין פוסטים מתוזמנים ליום זה</p>
            </div>
          ) : (
            <div className="space-y-3">
              {getDayPosts().sort((a, b) => new Date(a.scheduled_time) - new Date(b.scheduled_time)).map(p => (
                <div key={p.id} className="flex items-start gap-4 bg-gray-800/60 border border-gray-700/50 rounded-xl p-4 hover:border-gray-600 transition-all cursor-pointer group" onClick={() => setPreviewPost(p)}>
                  {p.image_url && <img src={p.image_url} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${PLATFORM_COLORS[p.platform]?.badge}`}>
                        <PlatformIcon platform={p.platform} size={10} />
                        {p.platform === "twitter" ? "X" : p.platform}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[p.status]}`}>{STATUS_LABELS[p.status]}</span>
                      {p.scheduled_time && (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(p.scheduled_time).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-300 line-clamp-2 leading-relaxed">{p.content_text}</p>
                    {p.hashtags && <p className="text-xs text-violet-400 mt-1 truncate">{p.hashtags}</p>}
                  </div>
                  <Eye className="w-4 h-4 text-gray-600 group-hover:text-gray-400 transition-colors flex-shrink-0 mt-1" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Weekly view */}
      {viewMode === "weekly" && (
        <div className="grid grid-cols-7 gap-2">
          {getWeekPosts().map(({ date, dateStr, posts: dayPosts }) => {
            const isToday = today.toDateString() === date.toDateString();
            return (
              <div key={dateStr} className={`rounded-xl border min-h-80 flex flex-col overflow-hidden transition-all ${isToday ? "border-violet-500/50 bg-violet-900/10" : "border-gray-800 bg-gray-900"}`}>
                {/* Day header */}
                <div className={`px-2 py-2 text-center border-b ${isToday ? "border-violet-500/30 bg-violet-900/20" : "border-gray-800"}`}>
                  <p className="text-xs text-gray-500">{DAYS[date.getDay()]}</p>
                  <p className={`text-base font-bold ${isToday ? "text-violet-400" : "text-white"}`}>{date.getDate()}</p>
                  {dayPosts.length > 0 && (
                    <span className="inline-block mt-0.5 text-xs bg-gray-800 text-gray-400 rounded-full px-1.5 py-0.5">{dayPosts.length}</span>
                  )}
                </div>

                {/* Posts */}
                <div className="flex-1 p-1.5 space-y-1.5 overflow-y-auto">
                  {dayPosts.length === 0 ? (
                    <p className="text-xs text-gray-700 text-center pt-4">—</p>
                  ) : (
                    dayPosts.map(p => (
                      <div key={p.id} onClick={() => setPreviewPost(p)}
                        className="rounded-lg overflow-hidden cursor-pointer hover:ring-1 hover:ring-violet-500/40 transition-all group">
                        {p.image_url && <img src={p.image_url} alt="" className="w-full h-14 object-cover" />}
                        <div className={`p-1.5 ${p.image_url ? "bg-gray-800" : "bg-gray-800 border border-gray-700"}`}>
                          <div className="flex items-center gap-1 mb-0.5">
                            <div className={`w-1.5 h-1.5 rounded-full ${PLATFORM_COLORS[p.platform]?.dot}`} />
                            <span className="text-xs text-gray-500 capitalize truncate">{p.platform === "twitter" ? "X" : p.platform}</span>
                          </div>
                          {p.scheduled_time && (
                            <p className="text-xs text-gray-400 font-medium">
                              {new Date(p.scheduled_time).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}
                            </p>
                          )}
                          <p className="text-xs text-gray-400 line-clamp-2 mt-0.5 leading-snug">{p.content_text}</p>
                          <span className={`inline-block mt-1 text-xs px-1.5 py-0.5 rounded-full ${STATUS_COLORS[p.status]}`}>{STATUS_LABELS[p.status]}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Monthly view */}
      {viewMode === "monthly" && (
        <div className="bg-[#141b2b] border border-white/5 rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-white/5 bg-gray-800/40">
            {DAYS.map(d => (
              <div key={d} className="text-center text-xs text-gray-500 py-3 font-semibold">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-20 border-b border-l border-gray-800/40 bg-gray-900/50" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dayPosts = getPostsForDay(day);
              const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
              const isSelected = selectedDay === day;
              return (
                <div key={day} onClick={() => setSelectedDay(isSelected ? null : day)}
                  className={`min-h-20 border-b border-l border-gray-800/40 p-1.5 cursor-pointer transition-all hover:bg-gray-800/40
                    ${isSelected ? "bg-violet-900/20 border-l-violet-500/40" : ""}
                    ${isToday ? "bg-violet-950/30" : ""}`}>
                  <div className={`text-xs font-bold mb-1 w-6 h-6 flex items-center justify-center rounded-full ${isToday ? "bg-violet-600 text-white" : "text-gray-400"}`}>
                    {day}
                  </div>
                  <div className="space-y-0.5">
                    {dayPosts.slice(0, 3).map((p, idx) => (
                      <div key={idx} className={`w-full h-1.5 rounded-full ${PLATFORM_COLORS[p.platform]?.bar}`} />
                    ))}
                    {dayPosts.length > 3 && (
                      <span className="text-xs text-gray-600 font-medium">+{dayPosts.length - 3}</span>
                    )}
                  </div>
                  {dayPosts.length > 0 && (
                    <div className="mt-1 flex gap-0.5 flex-wrap">
                      {[...new Set(dayPosts.map(p => p.platform))].map(pl => (
                        <div key={pl} className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${PLATFORM_COLORS[pl]?.badge}`}>
                          <PlatformIcon platform={pl} size={8} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected day detail - monthly */}
      {viewMode === "monthly" && selectedDay && (
        <div className="bg-[#141b2b] border border-white/5 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-white/5 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">{selectedDay} {MONTHS[month]} {year}</h4>
            <span className="text-xs text-gray-500">{getPostsForDay(selectedDay).length} פוסטים</span>
          </div>
          {getPostsForDay(selectedDay).length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">אין פוסטים ליום זה</p>
          ) : (
            <div className="divide-y divide-white/5">
              {getPostsForDay(selectedDay).sort((a, b) => new Date(a.scheduled_time || 0) - new Date(b.scheduled_time || 0)).map(p => (
                <div key={p.id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-800/40 cursor-pointer transition-colors group" onClick={() => setPreviewPost(p)}>
                  {p.image_url && <img src={p.image_url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />}
                  <div className="w-14 flex-shrink-0">
                    <p className="text-sm font-bold text-white">
                      {p.scheduled_time ? new Date(p.scheduled_time).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }) : "--:--"}
                    </p>
                  </div>
                  <div>
                    <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full w-fit ${PLATFORM_COLORS[p.platform]?.badge}`}>
                      <PlatformIcon platform={p.platform} size={10} />
                      {p.platform === "twitter" ? "X" : p.platform}
                    </span>
                  </div>
                  <p className="flex-1 text-sm text-gray-300 truncate">{p.content_text}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${STATUS_COLORS[p.status]}`}>{STATUS_LABELS[p.status]}</span>
                  <Eye className="w-4 h-4 text-gray-600 group-hover:text-gray-400 flex-shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="flex gap-5 text-xs text-gray-500 pt-1">
        {Object.entries(PLATFORM_COLORS).map(([p, c]) => (
          <div key={p} className="flex items-center gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
            <span className="capitalize">{p === "twitter" ? "X / Twitter" : p}</span>
          </div>
        ))}
      </div>

      {/* Post preview popover */}
      {previewPost && <PostPopover post={previewPost} onClose={() => setPreviewPost(null)} />}
    </div>
  );
}