import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { X, Save, Loader2, Upload, Image, Link as LinkIcon, Eye, EyeOff, Instagram, Facebook, Twitter, Hash, Sparkles } from "lucide-react";
import ProductImageStyler from "./ProductImageStyler";

const PLATFORM_LIMITS = {
  instagram: 2200,
  facebook: 63206,
  twitter: 280,
  tiktok: 2200,
};

const PLATFORM_CONFIGS = {
  instagram: { label: "Instagram", color: "pink", icon: "📸", types: ["feed", "story", "reel"] },
  facebook: { label: "Facebook", color: "blue", icon: "📘", types: ["feed", "story", "reel"] },
  twitter: { label: "Twitter/X", color: "sky", icon: "🐦", types: [] },
  tiktok: { label: "TikTok", color: "slate", icon: "🎵", types: [] },
};

const POST_TYPE_LABELS = { feed: "פוסט רגיל", story: "סטורי", reel: "ריל" };

const COLOR_MAP = {
  pink: {
    border: "border-pink-600", bg: "bg-pink-900/20", text: "text-pink-300",
    badge: "bg-pink-500/20 text-pink-400 border-pink-800/40"
  },
  blue: {
    border: "border-blue-600", bg: "bg-blue-900/20", text: "text-blue-300",
    badge: "bg-blue-500/20 text-blue-400 border-blue-800/40"
  },
  sky: {
    border: "border-sky-600", bg: "bg-sky-900/20", text: "text-sky-300",
    badge: "bg-sky-500/20 text-sky-400 border-sky-800/40"
  },
  slate: {
    border: "border-slate-600", bg: "bg-slate-900/20", text: "text-slate-300",
    badge: "bg-slate-700 text-slate-300 border-slate-600"
  },
};

function CharCounter({ value, limit }) {
  const len = value.length;
  const pct = len / limit;
  const color = pct > 1 ? "text-red-400" : pct > 0.85 ? "text-amber-400" : "text-gray-500";
  return (
    <span className={`text-xs tabular-nums ${color}`}>
      {len}/{limit}
    </span>
  );
}

function PostPreview({ platform, postType, contentText, hashtags, imageUrl, clientName }) {
  const cfg = PLATFORM_CONFIGS[platform] || {};
  const colors = COLOR_MAP[cfg.color] || COLOR_MAP.blue;

  return (
    <div className="bg-gray-950 border border-gray-700 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-white/5">
        <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
          {clientName?.[0] || "?"}
        </div>
        <div>
          <p className="text-xs font-semibold text-white">{clientName || "שם הלקוח"}</p>
          <div className={`flex items-center gap-1 text-xs ${colors.text}`}>
            <span>{cfg.icon}</span>
            <span>{cfg.label}{postType && postType !== "feed" ? ` · ${POST_TYPE_LABELS[postType]}` : ""}</span>
          </div>
        </div>
      </div>
      {/* Image */}
      {imageUrl && (
        <img src={imageUrl} alt="preview" className="w-full max-h-52 object-cover" />
      )}
      {/* Text */}
      <div className="px-3 py-2.5 space-y-1">
        {contentText ? (
          <p className="text-sm text-white whitespace-pre-wrap leading-relaxed line-clamp-6">{contentText}</p>
        ) : (
          <p className="text-sm text-gray-600 italic">טקסט הפוסט יופיע כאן...</p>
        )}
        {hashtags && (
          <p className="text-xs text-violet-400">{hashtags}</p>
        )}
      </div>
    </div>
  );
}

export default function ManualPostModal({ client, onClose, onSave }) {
  const accounts = client?.late_accounts || [];

  // Default to first available account
  const firstAccount = accounts[0];
  const [platform, setPlatform] = useState(firstAccount?.platform || "instagram");
  const [postType, setPostType] = useState("feed");
  const [contentText, setContentText] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageMode, setImageMode] = useState("upload"); // "upload" | "url"
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [status, setStatus] = useState("draft");
  const [scheduledTime, setScheduledTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showProductStyler, setShowProductStyler] = useState(false);

  const limit = PLATFORM_LIMITS[platform] || 2200;
  const cfg = PLATFORM_CONFIGS[platform] || {};
  const colors = COLOR_MAP[cfg.color] || COLOR_MAP.blue;
  const overLimit = contentText.length > limit;

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setImageUrl(file_url);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const serial = String(Math.floor(100000 + Math.random() * 900000));
    await base44.entities.ContentPost.create({
      client_id: client.id,
      platform,
      instagram_post_type: platform === "instagram" ? postType : undefined,
      facebook_post_type: platform === "facebook" ? postType : undefined,
      content_text: contentText,
      hashtags,
      image_url: imageUrl,
      status,
      scheduled_time: status === "scheduled" && scheduledTime ? new Date(scheduledTime).toISOString() : undefined,
      generation_source: "manual",
      serial_number: serial,
    });
    onSave();
  };

  const availablePlatforms = accounts.length > 0
    ? [...new Set(accounts.map(a => a.platform))]
    : ["instagram", "facebook", "twitter"];

  return (
    <>
    {showProductStyler && imageUrl && (
      <ProductImageStyler
        imageUrl={imageUrl}
        onApply={(styledUrl) => {
          setImageUrl(styledUrl);
          setShowProductStyler(false);
        }}
        onClose={() => setShowProductStyler(false)}
      />
    )}
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#141b2b] border-b border-white/5 px-5 py-4 flex items-center justify-between z-10">
          <h2 className="font-bold text-white">יצירת פוסט ידני</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPreview(p => !p)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border
                ${showPreview ? "bg-violet-900/40 border-violet-700/50 text-violet-300" : "border-gray-700 text-gray-400 hover:text-white"}`}
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPreview ? "הסתר" : "תצוגה מקדימה"}
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* No accounts warning */}
          {accounts.length === 0 && (
            <div className="bg-amber-900/20 border border-amber-700/30 rounded-lg p-3">
              <p className="text-xs text-amber-400">⚠️ אין חשבונות מחוברים ל-Late. עבור לטאב "חיבורים" להוסיף חשבונות.</p>
            </div>
          )}

          {/* Platform selector */}
          <div>
            <label className="text-xs text-gray-400 mb-2 block">פלטפורמה</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {availablePlatforms.map(p => {
                const c = PLATFORM_CONFIGS[p];
                const cl = COLOR_MAP[c?.color];
                const selected = platform === p;
                return (
                  <button
                    key={p}
                    onClick={() => { setPlatform(p); setPostType("feed"); }}
                    className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-medium transition-all
                      ${selected ? `${cl?.border} ${cl?.bg} ${cl?.text}` : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"}`}
                  >
                    <span className="text-xl">{c?.icon}</span>
                    {c?.label || p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Post type (for ig/fb) */}
          {cfg.types?.length > 0 && (
            <div>
              <label className="text-xs text-gray-400 mb-2 block">סוג פרסום</label>
              <div className="flex gap-2">
                {cfg.types.map(t => (
                  <button
                    key={t}
                    onClick={() => setPostType(t)}
                    className={`flex-1 py-2 rounded-lg border text-xs font-medium transition-all
                      ${postType === t ? `${colors.border} ${colors.bg} ${colors.text}` : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"}`}
                  >
                    {POST_TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
              {postType === "story" && (
                <p className="text-xs text-amber-400 mt-1.5">⚠️ סטורי מוצג כתמונה/וידאו. הטקסט לא מוצג ישירות.</p>
              )}
              {postType === "reel" && (
                <p className="text-xs text-amber-400 mt-1.5">⚠️ ריל דורש וידאו אנכי (9:16). הטקסט ישמש ככיתוב.</p>
              )}
            </div>
          )}

          {/* Content */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-gray-400">תוכן הפוסט</label>
              <CharCounter value={contentText} limit={limit} />
            </div>
            <textarea
              value={contentText}
              onChange={e => setContentText(e.target.value)}
              rows={5}
              placeholder={
                platform === "twitter" ? "מה קורה? (עד 280 תווים)" :
                platform === "instagram" ? "כתוב פוסט מושך לאינסטגרם..." :
                "כתוב את תוכן הפוסט כאן..."
              }
              className={`w-full bg-gray-800 border rounded-xl px-4 py-3 text-sm text-white focus:outline-none resize-none transition-colors
                ${overLimit ? "border-red-600 focus:border-red-500" : "border-gray-700 focus:border-violet-500"}`}
            />
            {overLimit && (
              <p className="text-xs text-red-400 mt-1">⚠️ חרגת ממגבלת התווים של {platform}</p>
            )}
          </div>

          {/* Hashtags */}
          {postType !== "story" && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <Hash className="w-3.5 h-3.5 text-gray-500" />
                <label className="text-xs text-gray-400">האשטגים</label>
              </div>
              <input
                value={hashtags}
                onChange={e => setHashtags(e.target.value)}
                placeholder="#hashtag1 #hashtag2 #hashtag3"
                className="w-full bg-gray-800 border border-gray-700 text-violet-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 placeholder-gray-700"
              />
            </div>
          )}

          {/* Image */}
          <div>
            <label className="text-xs text-gray-400 mb-2 block">תמונה</label>

            {/* Image mode toggle */}
            <div className="flex gap-1 bg-gray-800 p-1 rounded-lg mb-3 w-fit">
              <button
                onClick={() => setImageMode("upload")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${imageMode === "upload" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}
              >
                <Upload className="w-3.5 h-3.5" /> העלה
              </button>
              <button
                onClick={() => setImageMode("url")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${imageMode === "url" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}
              >
                <LinkIcon className="w-3.5 h-3.5" /> קישור
              </button>
            </div>

            {imageMode === "upload" && (
              <label className={`cursor-pointer flex items-center justify-center gap-2 border-2 border-dashed rounded-xl py-4 transition-colors
                ${imageUrl ? "border-violet-700/50 bg-violet-900/10" : "border-gray-700 hover:border-gray-600 bg-gray-800/50"}`}>
                {uploading ? (
                  <><Loader2 className="w-4 h-4 animate-spin text-violet-400" /><span className="text-sm text-violet-400">מעלה...</span></>
                ) : imageUrl ? (
                  <><Image className="w-4 h-4 text-emerald-400" /><span className="text-sm text-emerald-400">תמונה נבחרה ✓ — לחץ להחלפה</span></>
                ) : (
                  <><Upload className="w-4 h-4 text-gray-500" /><span className="text-sm text-gray-400">לחץ לבחירת תמונה</span></>
                )}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            )}

            {imageMode === "url" && (
              <div className="flex gap-2">
                <input
                  value={imageUrlInput}
                  onChange={e => setImageUrlInput(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                />
                <button
                  onClick={() => { setImageUrl(imageUrlInput); setImageUrlInput(""); }}
                  disabled={!imageUrlInput.trim()}
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  הוסף
                </button>
              </div>
            )}

            {imageUrl && (
              <div className="relative mt-2">
                <img src={imageUrl} alt="preview" className="w-full h-36 object-cover rounded-xl border border-gray-700" />
                <button
                  onClick={() => { setImageUrl(""); setImageUrlInput(""); }}
                  className="absolute top-2 left-2 bg-red-600/90 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
                {/* Product styler button */}
                <button
                  onClick={() => setShowProductStyler(true)}
                  className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-violet-600/90 hover:bg-violet-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors backdrop-blur-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  עצב מוצר עם AI
                </button>
              </div>
            )}
          </div>

          {/* Status + Schedule */}
          <div>
            <label className="text-xs text-gray-400 mb-2 block">פרסום</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setStatus("draft")}
                className={`p-3 rounded-xl border text-right transition-all ${status === "draft" ? "border-gray-500 bg-gray-800 text-white" : "border-gray-700 text-gray-500 hover:border-gray-600"}`}
              >
                <p className="text-sm font-medium">📝 טיוטה</p>
                <p className="text-xs text-gray-500 mt-0.5">שמור ועבד בהמשך</p>
              </button>
              <button
                onClick={() => setStatus("scheduled")}
                className={`p-3 rounded-xl border text-right transition-all ${status === "scheduled" ? "border-violet-600 bg-violet-900/20 text-violet-300" : "border-gray-700 text-gray-500 hover:border-gray-600"}`}
              >
                <p className="text-sm font-medium">⏰ מתוזמן</p>
                <p className="text-xs text-gray-500 mt-0.5">בחר תאריך ושעה</p>
              </button>
            </div>
            {status === "scheduled" && (
              <input
                type="datetime-local"
                value={scheduledTime}
                onChange={e => setScheduledTime(e.target.value)}
                className="w-full mt-2 bg-gray-800 border border-violet-700/50 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
              />
            )}
          </div>

          {/* Preview (inline if enabled) */}
          {showPreview && (
            <div>
              <p className="text-xs text-gray-500 mb-2">תצוגה מקדימה:</p>
              <PostPreview
                platform={platform}
                postType={postType}
                contentText={contentText}
                hashtags={hashtags}
                imageUrl={imageUrl}
                clientName={client?.name}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-800 px-5 py-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">
            ביטול
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !contentText.trim() || overLimit}
            className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-xl transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "שומר..." : "שמור פוסט"}
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
