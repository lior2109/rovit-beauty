import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { X, Wand2, Loader2, RefreshCw, Check, Image, Search, Globe, Sparkles, ChevronDown, ChevronUp, Pencil, Type } from "lucide-react";
import VideoCreator from "@/components/posts/VideoCreator";
import ImageCaptionOverlay from "@/components/posts/ImageCaptionOverlay";
import AdDesignEditor from "@/components/posts/AdDesignEditor";
import { useApiKeys } from "@/lib/useApiKeys";
import { availableImageModels, selectImageModel } from "@/lib/modelRouter";

const PLATFORM_GUIDES = {
  instagram: "קצר ומושך, עם אמוג'י, 5-10 האשטגים. עד 2200 תווים, אבל אידיאלי 150-300.",
  facebook: "יכול להיות ארוך יותר, storytelling, פחות האשטגים. שיתוף ידע וסיפורים.",
  twitter: "עד 280 תווים, חד וקולע, 1-3 האשטגים, מעורר עניין.",
  tiktok: "קצר וקוצב, 15-60 שנייות, הומוריסטי או טרנדי, 3-5 האשטגים. אנרגטי וגדול."
};

const CREATIVE_ANGLES = {
  problem_solution: "בעיה → פתרון: הראה את הכאב שהמוצר/השירות פותר. סיום בהקלה וביתרון.",
  social_proof: "הוכחה חברתית: תוצאות של לקוחות, ביקורות, או מספרים קונקרטיים. בנה אמון וFOMO.",
  benefit_first: "תוצאה ישירה: מה הם יקבלו בדיוק? חיובי, מעורר כמיהה.",
  objection_buster: "הפרכת הנחות שגויות: 'חשבת שלא מתאים לך? הנה למה אתה טועה.'",
  urgency_offer: "הצעה בעלת תוקף מוגבל: הנחה, בונוס, או סיום קרוב. יוצר דחיפות."
};

const VISUAL_DIRECTION_PROMPTS = {
  problem_solution: "הראה דילמה ברורה. צד אחד - הבעיה (אפור, עצוב), צד שני - הפתרון (בריא, צבעוני)",
  social_proof: "אנשים אמיתיים, ייתכן דיוקן, אנרגיה חיובית, סימנים של הצלחה (חיוך, סימני ווי)",
  benefit_first: "אנרגטי, צבעוני, טרי. הראה את המצב הרצוי - החיים או עסק כשהם משגשגים",
  objection_buster: "אודחה חושך קל עם נקודת זהירות או סימן שאלה, אחר כך יוצא הפתרון בבריקות",
  urgency_offer: "בהירות וארגון ברור. הצע בתיבה או באדום. ספור לאחור או סימן זמן."
};

const TONE_LABELS = {
  professional: "מקצועי", casual: "שיחתי", inspirational: "מעורר השראה",
  humorous: "הומוריסטי", educational: "חינוכי"
};

const LANG_LABELS = {
  hebrew: "עברית", english: "English", arabic: "العربية", russian: "Русский"
};

const POST_TYPE_LABELS = { feed: "📷 פוסט", story: "⏱ סטורי", reel: "🎬 ריל" };
const STORY_MEDIA_TABS = [["image", "🖼️ תמונה"], ["video", "🎬 סרטון"]];
const ANGLE_LABELS = {
  problem_solution: "🔄 בעיה→פתרון", social_proof: "⭐ הוכחה חברתית",
  benefit_first: "🎯 תועלת ישירה", objection_buster: "💡 הפרכה", urgency_offer: "⚡ דחיפות"
};

// ─── PostCard ────────────────────────────────────────────────────────────────

function PostCard({ post, index, client, onUpdate, clientMedia = [], knowledge = [], setCaptionOverlayIndex }) {
  const [collapsed, setCollapsed] = useState(index > 2);
  const [imageMode, setImageMode] = useState("ai");
  const [webImageQuery, setWebImageQuery] = useState("");
  const [webImages, setWebImages] = useState([]);
  const [searchingImages, setSearchingImages] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [showLogoConfirm, setShowLogoConfirm] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selectedModelId, setSelectedModelId] = useState(null);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [storyMediaType, setStoryMediaType] = useState("image"); // "image" | "video" for story posts
  const [showAdEditor, setShowAdEditor] = useState(false);
  const apiKeys = useApiKeys();

  const isTikTok = post.platform === "tiktok";
  const postType = post.postType || "default";
  const isStory = postType === "story";
  const isReel = (post.platform === "instagram" && postType === "reel") ||
                 (post.platform === "facebook"  && postType === "reel");
  const isVideoPost = isTikTok || isReel || (isStory && storyMediaType === "video");

  const platformMeta = {
    instagram: { icon: "📸", label: "Instagram", ring: "border-pink-800/40",  badge: "border-pink-500/60 bg-pink-950/30 text-pink-300" },
    facebook:  { icon: "📘", label: "Facebook",  ring: "border-blue-800/40",  badge: "border-blue-500/60 bg-blue-950/30 text-blue-300" },
    twitter:   { icon: "🐦", label: "Twitter/X", ring: "border-sky-800/40",   badge: "border-sky-500/60 bg-sky-950/30 text-sky-300" },
    tiktok:    { icon: "🎵", label: "TikTok",    ring: "border-slate-700/40", badge: "border-slate-400/60 bg-slate-900/30 text-slate-300" },
  };
  const pm = platformMeta[post.platform] || { icon: "📱", label: post.platform, ring: "border-gray-700/40", badge: "border-gray-500/60 bg-gray-900/30 text-gray-300" };

  const generateAIImage = async (withLogo) => {
    setShowLogoConfirm(false);
    setGeneratingImage(true);
    const brandColors = client?.brand_colors?.length ? `Brand color palette: ${client.brand_colors.join(", ")}.` : "";
    const brandStyle = client?.industry ? `Industry: ${client.industry}.` : "";
    const p = `${post.image_prompt}. ${brandStyle} ${brandColors} Professional social media visual for "${client.name}", ${post.platform} format. ${NO_STORE_RULE}`;
    const res = await base44.integrations.Core.GenerateImage({
      prompt: p,
      existing_image_urls: (withLogo && client.logo_url) ? [client.logo_url] : undefined
    });
    onUpdate(index, { image_url: res.url });
    setGeneratingImage(false);
  };

  const NO_STORE_RULE = `STRICT: NO store interiors, storefronts, retail shelves, display cases, counters, or any commercial space — AI cannot accurately represent a real store and fake stores look deceptive. ONLY: product close-up on clean background, hands holding product, flat lay, outdoor/home lifestyle, abstract color background. ONE subject only. NO text, letters, or Hebrew anywhere. Bottom quarter empty for text overlay.`;

  const buildImagePrompt = () => {
    const brandColors = client?.brand_colors?.length ? `Brand colors: ${client.brand_colors.join(", ")}.` : "";
    const brandStyle = client?.industry ? `Industry: ${client.industry}.` : "";
    return `${post.image_prompt}. ${brandStyle} ${brandColors} Professional social media visual for brand "${client.name}", ${post.platform} format. ${NO_STORE_RULE}`;
  };

  const buildAdPrompt = () => {
    const priceMatch = (post.content_text || "").match(/₪?\d{2,5}/);
    const priceText = priceMatch ? priceMatch[0] : "";
    const brandColors = client?.brand_colors?.length ? `Brand colors: ${client.brand_colors.join(", ")}.` : "";
    return `Professional social media advertisement design for ${client.name || "brand"}.
${priceText ? `Prominent price badge showing: ${priceText}. Make it large and eye-catching.` : ""}
${post.image_prompt || "Clean product visual"}.
${brandColors}
Style: Modern ad layout, clean minimal background, bold typography, no store interior, no shelves.
Bottom 25% of image must be clear/empty for text overlay.
This is a real advertisement — make it look professional and polished.`;
  };

  const hasPriceOrPromo = /₪?\d{2,5}|מבצע|הנחה|sale|off|%/.test(post.content_text || "");

  const generateAdWithGemini = async () => {
    setGeneratingAI(true);
    setShowModelPicker(false);
    try {
      const res = await base44.functions.invoke("generateGeminiImage", {
        prompt: buildAdPrompt(),
      });
      const data = res.data ?? res;
      if (data?.error) throw new Error(data.error);
      if (data?.url) onUpdate(index, { image_url: data.url });
    } catch (err) {
      console.error("[Gemini Ad]", err);
    }
    setGeneratingAI(false);
  };

  const generateWithModel = async (overrideModelId = null) => {
    setGeneratingAI(true);
    setShowModelPicker(false);
    const models = availableImageModels(apiKeys);
    const model = overrideModelId
      ? models.find(m => m.id === overrideModelId)
      : (selectedModelId ? models.find(m => m.id === selectedModelId) : null)
        ?? selectImageModel(apiKeys, "fast");
    const fullPrompt = buildImagePrompt();
    try {
      if (model.id === "base44") {
        setGeneratingImage(true);
        setGeneratingAI(false);
        const brandColors = client?.brand_colors?.length ? `Brand color palette: ${client.brand_colors.join(", ")}.` : "";
        const brandStyle = client?.industry ? `Industry: ${client.industry}.` : "";
        const p = `${post.image_prompt}. ${brandStyle} ${brandColors} Professional social media visual for "${client.name}", ${post.platform} format. ${NO_STORE_RULE}`;
        const res = await base44.integrations.Core.GenerateImage({ prompt: p });
        onUpdate(index, { image_url: res.url });
        setGeneratingImage(false);
        setGeneratingAI(false);
        return res.url;
      }
      const params = {
        prompt: fullPrompt,
        ...(model.fnParam ? { [model.fnParam]: model.fnValue } : {}),
      };
      if (model.service === "krea" || model.service === "stability") {
        params.width = 1024;
        params.height = 1024;
      }
      const res = await base44.functions.invoke(model.fn, params);
      const data = res.data ?? res;
      if (data?.error) throw new Error(data.error);
      const url = data?.url;
      if (!url) throw new Error(`לא התקבלה תמונה מ-${model.label}`);
      onUpdate(index, { image_url: url });
      setGeneratingAI(false);
      return url;
    } catch (err) {
      console.error(`[${model?.label}] error:`, err);
    }
    setGeneratingAI(false);
    return null;
  };

  const searchWebImages = async () => {
    if (!webImageQuery) return;
    setSearchingImages(true);
    setSearchError("");
    try {
      const res = await base44.functions.invoke("searchStockImages", {
        query: webImageQuery,
        brand_name: client?.name || "",
        per_page: 9
      });
      if (res.error) throw new Error(res.error);
      setWebImages(res.images || []);
    } catch (err) {
      setSearchError("שגיאה בחיפוש תמונות. נסה שוב.");
    }
    setSearchingImages(false);
  };

  const isGenerating = generatingAI || generatingImage;

  const addLogoOverlay = async (imageUrlOverride = null) => {
    const imgUrl = imageUrlOverride || post.image_url;
    if (!client?.logo_url || !imgUrl) return;
    setGeneratingImage(true);
    try {
      const loadImg = (src) => new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const mainImg = await loadImg(imgUrl);
      canvas.width = mainImg.naturalWidth;
      canvas.height = mainImg.naturalHeight;
      ctx.drawImage(mainImg, 0, 0);
      const logoImg = await loadImg(client.logo_url);
      const logoSize = Math.min(canvas.width * 0.18, 160);
      const padding = Math.max(12, canvas.width * 0.025);
      ctx.globalAlpha = 0.88;
      ctx.drawImage(logoImg, canvas.width - logoSize - padding, canvas.height - logoSize - padding, logoSize, logoSize);
      ctx.globalAlpha = 1;
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.92));
      const file = new File([blob], 'branded.jpg', { type: 'image/jpeg' });
      const res = await base44.integrations.Core.UploadFile({ file });
      onUpdate(index, { image_url: res.url });
    } catch (err) {
      console.error('Logo overlay failed:', err);
    }
    setGeneratingImage(false);
  };

  return (
    <div className={`border rounded-2xl overflow-hidden bg-gray-800/40 ${pm.ring}`}>
      {/* Card header */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className="w-full flex items-center gap-2.5 px-4 py-3 text-right hover:bg-gray-700/20 transition-colors"
      >
        <span className={`text-xs px-2.5 py-1 rounded-full border font-medium flex-shrink-0 ${pm.badge}`}>
          {pm.icon} {pm.label}
        </span>
        {postType !== "default" && POST_TYPE_LABELS[postType] && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-700/70 text-gray-300 border border-gray-600/40 flex-shrink-0">
            {POST_TYPE_LABELS[postType]}
          </span>
        )}
        {post.angle && (
          <span className="text-xs text-gray-600 flex-shrink-0 hidden sm:block">{ANGLE_LABELS[post.angle] || post.angle}</span>
        )}
        <span className="text-xs text-gray-500 truncate flex-1 text-right">
          {post.content_text?.slice(0, 55) || (isVideoPost ? "סרטון" : "...")}
        </span>
        {collapsed
          ? <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0" />
          : <ChevronUp className="w-4 h-4 text-gray-500 flex-shrink-0" />
        }
      </button>

      {!collapsed && (
        <div className="border-t border-gray-700/40 p-4 space-y-4">
          {/* Story: toggle image vs video */}
          {isStory && (
            <div className="flex gap-1.5 bg-gray-900/60 p-1 rounded-xl">
              {STORY_MEDIA_TABS.map(([k, l]) => (
                <button key={k} onClick={() => setStoryMediaType(k)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    storyMediaType === k ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
                  }`}>{l}</button>
              ))}
            </div>
          )}
          {isVideoPost ? (
            <div className="space-y-2">
              {post.video_url && !post.video_url.startsWith("runway:") && (
                <div className="space-y-2">
                  <video
                    src={post.video_url}
                    controls
                    playsInline
                    className="w-full rounded-xl border border-gray-700 max-h-56 bg-black"
                    onError={e => e.target.style.display = "none"}
                  />
                  <div className="flex items-center gap-2 bg-green-900/20 border border-green-700/40 rounded-xl p-2.5">
                    <span className="text-xs text-green-300 flex-1">✓ סרטון מוכן לפרסום</span>
                    <button onClick={() => onUpdate(index, { video_url: "" })}
                      className="text-gray-500 hover:text-red-400 text-xs px-2 py-1 bg-gray-800 rounded-lg">✕ הסר</button>
                  </div>
                </div>
              )}
              <VideoCreator
                client={client}
                knowledge={knowledge}
                onVideoReady={(url) => onUpdate(index, { video_url: url, video_status: "ready" })}
                accentColor="violet"
                lockedPlatform={isTikTok ? "tiktok" : null}
              />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Text content */}
              <div>
                <label className="text-xs text-gray-400 font-medium mb-2 block">✍️ טקסט הפוסט</label>
                <textarea
                  value={post.content_text}
                  onChange={e => onUpdate(index, { content_text: e.target.value })}
                  rows={6}
                  className="w-full bg-gray-900/80 border border-gray-700 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 resize-none leading-relaxed"
                />
              </div>

              {post.hashtags !== undefined && (
                <div>
                  <label className="text-xs text-gray-400 font-medium mb-1.5 block"># האשטגים</label>
                  <input
                    value={post.hashtags}
                    onChange={e => onUpdate(index, { hashtags: e.target.value })}
                    className="w-full bg-gray-900/80 border border-gray-700 text-violet-400 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                  />
                </div>
              )}

              {/* Image section */}
              <div className="space-y-2.5">
                <label className="text-xs text-gray-400 font-medium block">🖼️ תמונה לפוסט</label>

                {post.image_url ? (
                  <div className="relative group rounded-xl overflow-hidden bg-[#141b2b] border border-white/5/60">
                    <img src={post.image_url} alt="post" className="w-full max-h-56 object-cover" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                      <button onClick={() => setShowAdEditor(true)}
                        className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3 py-1.5 text-xs font-medium transition-colors shadow-lg">
                        ✍ עצב מודעה
                      </button>
                      {setCaptionOverlayIndex && (
                        <button onClick={() => setCaptionOverlayIndex(index)}
                          className="flex items-center gap-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg px-3 py-1.5 text-xs font-medium transition-colors">
                          <Type className="w-3 h-3" /> כיתוב
                        </button>
                      )}
                      <button onClick={() => onUpdate(index, { image_url: "" })}
                        className="flex items-center gap-1 bg-red-600/80 hover:bg-red-600 text-white rounded-lg px-3 py-1.5 text-xs transition-colors">
                        <X className="w-3 h-3" /> הסר
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-900/40 border-2 border-dashed border-gray-700/60 rounded-xl h-24 flex items-center justify-center">
                    <p className="text-xs text-gray-600">בחר מקור תמונה למטה</p>
                  </div>
                )}

                {/* Source tabs */}
                <div className="flex gap-1 bg-gray-900/60 p-1 rounded-xl">
                  {[
                    { key: "ai", label: "✨ AI" },
                    { key: "media", label: "📁 מדיה" },
                    { key: "web", label: "🌐 רשת" },
                    { key: "url", label: "🔗 קישור" }
                  ].map(({ key, label }) => (
                    <button key={key} onClick={() => setImageMode(key)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        imageMode === key ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"
                      }`}>{label}</button>
                  ))}
                </div>

                {/* AI tab */}
                {imageMode === "ai" && (
                  <div className="space-y-2">
                    <textarea
                      value={post.image_prompt || ""}
                      onChange={e => onUpdate(index, { image_prompt: e.target.value })}
                      rows={2}
                      placeholder="תיאור התמונה..."
                      className="w-full bg-gray-900/80 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-violet-500 resize-none"
                    />
                    {showLogoConfirm ? (
                      <div className="bg-gray-900 border border-violet-700/60 rounded-xl p-3 space-y-2">
                        <p className="text-xs text-gray-300 font-medium">האם להוסיף לוגו בפינת התמונה?</p>
                        <div className="flex items-center gap-2">
                          {client.logo_url && <img src={client.logo_url} alt="logo" className="w-6 h-6 rounded object-contain bg-gray-700 border border-gray-600 flex-shrink-0" />}
                          <div className="flex gap-2 flex-1">
                            <button onClick={async () => { setShowLogoConfirm(false); const url = await generateWithModel(); if (url) await addLogoOverlay(url); }}
                              className="flex-1 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium">🏷️ כן, עם לוגו</button>
                            <button onClick={() => { setShowLogoConfirm(false); generateWithModel(); }}
                              className="flex-1 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs font-medium">ללא לוגו</button>
                          </div>
                        </div>
                      </div>
                    ) : (() => {
                      const models = availableImageModels(apiKeys);
                      const autoModel = selectImageModel(apiKeys, "fast");
                      const activeModel = selectedModelId ? models.find(m => m.id === selectedModelId) ?? autoModel : autoModel;
                      return (
                        <div className="space-y-1.5">
                          {hasPriceOrPromo && (
                            <button
                              onClick={generateAdWithGemini}
                              disabled={isGenerating}
                              className="w-full flex items-center gap-2 text-xs bg-emerald-900/40 hover:bg-emerald-900/70 border border-emerald-700/50 text-emerald-300 px-3 py-2 rounded-xl transition-colors justify-center disabled:opacity-50"
                            >
                              {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>✍</span>}
                              {isGenerating ? "יוצר מודעה..." : "✍ עיצוב מודעה עם מחיר (Gemini)"}
                            </button>
                          )}
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => client?.logo_url ? setShowLogoConfirm(true) : generateWithModel()}
                              disabled={isGenerating}
                              className="flex-1 flex items-center gap-2 text-xs bg-violet-900/40 hover:bg-violet-900/70 border border-violet-800/50 text-violet-300 px-3 py-2 rounded-xl transition-colors justify-center disabled:opacity-50"
                            >
                              {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                              {isGenerating ? "יוצר..." : "✨ צור תמונה"}
                            </button>
                            <button onClick={() => setShowModelPicker(p => !p)} disabled={isGenerating}
                              className="flex items-center gap-1 text-xs bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-400 px-2.5 py-2 rounded-xl transition-colors disabled:opacity-50">
                              <span className="text-[10px]">{activeModel.badge}</span>
                              <ChevronDown className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-[10px] text-gray-600 px-1">{activeModel.label} — {activeModel.description}</p>
                          {showModelPicker && (
                            <div className="bg-[#141b2b] border border-white/5 rounded-xl overflow-hidden">
                              {models.map(m => (
                                <button key={m.id}
                                  onClick={() => { setSelectedModelId(m.id); setShowModelPicker(false); generateWithModel(m.id); }}
                                  className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-gray-800 transition-colors ${activeModel.id === m.id ? "bg-violet-900/30 text-violet-300" : "text-gray-300"}`}>
                                  <span className="text-[10px] w-16 shrink-0">{m.badge}</span>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium truncate">{m.label}</div>
                                    <div className="text-gray-500 text-[10px] truncate">{m.description}</div>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Web search tab */}
                {imageMode === "web" && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input value={webImageQuery} onChange={e => { setWebImageQuery(e.target.value); setSearchError(""); }}
                        onKeyDown={e => e.key === "Enter" && searchWebImages()}
                        placeholder="חפש תמונה..."
                        className="flex-1 bg-gray-900/80 border border-gray-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none" />
                      <button onClick={searchWebImages} disabled={searchingImages}
                        className="bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white px-3 py-2 rounded-xl transition-colors">
                        {searchingImages ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    {searchError && <p className="text-xs text-red-400 bg-red-900/20 border border-red-700/30 rounded-xl p-2">{searchError}</p>}
                    {webImages.length > 0 && (
                      <div className="grid grid-cols-3 gap-1.5">
                        {webImages.map((img, i) => (
                          <button key={i} onClick={() => onUpdate(index, { image_url: img.url })}
                            className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${post.image_url === img.url ? "border-violet-500" : "border-transparent hover:border-gray-500"}`}>
                            <img src={img.thumb || img.url} alt={img.description} className="w-full h-full object-cover"
                              onError={e => e.target.parentElement.style.display = "none"} />
                            {img.photographer && (
                              <span className="absolute bottom-0 left-0 right-0 text-[9px] text-white bg-black/60 px-1 py-0.5 truncate">{img.photographer}</span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Media tab */}
                {imageMode === "media" && (
                  <div>
                    {clientMedia.length > 0 ? (
                      <div className="grid grid-cols-3 gap-1.5">
                        {clientMedia.map(media => (
                          <button key={media.id} onClick={() => onUpdate(index, { image_url: media.url })}
                            className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${post.image_url === media.url ? "border-violet-500" : "border-transparent hover:border-gray-500"}`}>
                            <img src={media.url} alt={media.title} className="w-full h-full object-cover" />
                            {media.source === "ai_generated" && (
                              <div className="absolute top-0.5 right-0.5 bg-violet-600 rounded-full p-0.5">
                                <Sparkles className="w-2 h-2 text-white" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 text-center py-4">אין תמונות זמינות בספריית המדיה</p>
                    )}
                  </div>
                )}

                {/* URL tab */}
                {imageMode === "url" && (
                  <div className="flex gap-2">
                    <input value={customImageUrl} onChange={e => setCustomImageUrl(e.target.value)}
                      placeholder="הדבק קישור לתמונה..."
                      className="flex-1 bg-gray-900/80 border border-gray-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none" />
                    <button onClick={() => { onUpdate(index, { image_url: customImageUrl }); setCustomImageUrl(""); }}
                      disabled={!customImageUrl}
                      className="bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white px-3 py-2 rounded-xl">
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Ad Design Editor modal */}
      {showAdEditor && (
        <AdDesignEditor
          imageUrl={post.image_url}
          initialHeadline={post.content_text?.split("\n")[0]?.slice(0, 60) || ""}
          initialPrice={post.content_text?.match(/₪\d[\d,.]*/)?.[0] || ""}
          brandColors={client?.brand_colors || []}
          logoUrl={client?.logo_url || null}
          onExport={(url) => {
            onUpdate(index, { image_url: url });
            setShowAdEditor(false);
          }}
          onClose={() => setShowAdEditor(false)}
        />
      )}
    </div>
  );
}

// ─── GeneratePostModal ───────────────────────────────────────────────────────

export default function GeneratePostModal({ client, knowledge, onClose, onSave }) {
  const [selectedPlatforms, setSelectedPlatforms] = useState(
    client?.platforms?.length > 0 ? [client.platforms[0]] : ["instagram"]
  );
  const [count, setCount] = useState(1);
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("professional");
  const [language, setLanguage] = useState(client?.preferred_language || "hebrew");
  const [selectedAngles, setSelectedAngles] = useState(["problem_solution"]);
  const [publishMode, setPublishMode] = useState("immediate");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [selectedAutomationId, setSelectedAutomationId] = useState("");
  const [automations, setAutomations] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [generatedPosts, setGeneratedPosts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [clientMedia, setClientMedia] = useState([]);
  // Multi-type: arrays instead of single string
  const [instagramPostTypes, setInstagramPostTypes] = useState(["feed"]);
  const [facebookPostTypes, setFacebookPostTypes] = useState(["feed"]);
  const [captionOverlayIndex, setCaptionOverlayIndex] = useState(null);
  const automationConfig = client?.automation_config;

  useEffect(() => {
    const loadClientMedia = async () => {
      try {
        const media = await base44.entities.ClientMedia.filter({ client_id: client.id }, "-created_date", 50);
        setClientMedia(media);
      } catch (e) {
        console.error("Failed to load client media:", e);
      }
    };
    if (client?.id) loadClientMedia();
  }, [client?.id]);

  useEffect(() => {
    const loadAutomations = async () => {
      try {
        const autos = await base44.entities.Automation.filter({ client_id: client.id }, "-created_date", 50);
        setAutomations(autos);
      } catch (e) {
        console.error("Failed to load automations:", e);
      }
    };
    if (client?.id) loadAutomations();
  }, [client?.id]);

  const togglePlatform = (p) => {
    setSelectedPlatforms(prev =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter(x => x !== p) : prev) : [...prev, p]
    );
  };

  const toggleType = (setter) => (key) => {
    setter(prev =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter(x => x !== key) : prev) : [...prev, key]
    );
  };

  const totalPostCount = () => {
    let types = 0;
    for (const p of selectedPlatforms) {
      if (p === "instagram") types += instagramPostTypes.length;
      else if (p === "facebook") types += facebookPostTypes.length;
      else types += 1;
    }
    return types * selectedAngles.length * count;
  };

  const generatePosts = async () => {
    setGenerating(true);
    setGeneratedPosts([]);

    const CATEGORY_NAMES = {
      promotion: "מבצעים והנחות", educational: "תוכן חינוכי", news: "חדשות",
      seasonal: "עונתי/חגים", tips: "טיפים", customer_story: "סיפורי לקוחות",
      brand_values: "ערכי מותג", press_release: "הודעות", field_report: "מהשטח",
      competitors: "מתחרים", campaigns: "קמפיינים", other: "כללי"
    };
    const grouped = {};
    knowledge.forEach(k => {
      const content = k.extracted_content || k.manual_text || "";
      if (!content) return;
      const cat = k.content_category || "other";
      if (!grouped[cat]) grouped[cat] = [];
      const sourceNote = k.source_url ? ` (מקור: ${k.source_url})` : "";
      const header = k.title ? `[${k.title}${sourceNote}]` : sourceNote ? `[${sourceNote}]` : "";
      const entry = header ? `${header}\n${content}` : content;
      grouped[cat].push(entry.slice(0, 1500));
    });
    const knowledgeContext = Object.entries(grouped)
      .map(([cat, items]) => `### ${CATEGORY_NAMES[cat] || cat}:\n${items.join("\n\n")}`)
      .join("\n\n");

    const brandProfile = client?.brand_profile_summary || "";

    // Build request list with postType per platform
    const allRequests = [];
    for (const platform of selectedPlatforms) {
      const platformTypes = platform === "instagram" ? instagramPostTypes
                          : platform === "facebook"  ? facebookPostTypes
                          : ["default"];
      for (const postType of platformTypes) {
        for (const angle of selectedAngles) {
          for (let i = 0; i < count; i++) {
            allRequests.push({ platform, angle, index: i, postType });
          }
        }
      }
    }

    const results = await Promise.all(allRequests.map(async ({ platform, angle, index, postType }) => {
      const isInstagramStory = platform === "instagram" && postType === "story";
      const isInstagramReel  = platform === "instagram" && postType === "reel";
      const isFacebookStory  = platform === "facebook"  && postType === "story";
      const isFacebookReel   = platform === "facebook"  && postType === "reel";
      const isVisualOnly = isInstagramStory || isFacebookStory;
      const angleDescription = CREATIVE_ANGLES[angle];
      const visualGuidance = VISUAL_DIRECTION_PROMPTS[angle];

      if (isVisualOnly) {
        const platformName = isInstagramStory ? "אינסטגרם" : "פייסבוק";
        const res = await base44.integrations.Core.InvokeLLM({
          prompt: `אתה מעצב גרפי מקצועי. צור תיאור תמונה לסטורי ${platformName} עבור "${client.name}".

⚠️ חשוב: בסס את התמונה על המידע האמיתי שמופיע כאן בלבד. אל תמציא מוצרים או שירותים שלא מוזכרים.

📚 מאגר הידע (בסס את התמונה על זה):
${knowledgeContext || "לא סופק מידע — השתמש בפרטי הלקוח בלבד"}

${brandProfile ? `🏷️ פרופיל מותג:\n${brandProfile}\n` : ""}🎯 לקוח: ${client.name} | תחום: ${client.industry || "לא צוין"} | קהל: ${client.target_audience || "לא צוין"}
${topic ? `נושא ספציפי: ${topic}` : ""}
הנחיה ויזואלית: ${visualGuidance}
צבעי מותג: ${(client?.brand_colors || []).join(", ") || "vibrant"}

החזר JSON עם image_prompt — תיאור תמונה ויזואלי באנגלית שמתאים למוצר/שירות הספציפי, ללא טקסט בתמונה.`,
          response_json_schema: {
            type: "object",
            properties: { image_prompt: { type: "string" } }
          }
        });
        return { content_text: "", hashtags: "", image_prompt: res.image_prompt || "", platform, angle, postType, image_url: "" };
      }

      if (isFacebookReel || isInstagramReel) {
        const platformLabel = isFacebookReel ? "פייסבוק" : "אינסטגרם";
        const res = await base44.integrations.Core.InvokeLLM({
          prompt: `צור כיתוב קצר לריל ${platformLabel} ופרומפט וידאו עבור "${client.name}".

⚠️ חשוב: בסס את התוכן על המידע האמיתי שמופיע כאן בלבד. אל תמציא עובדות שלא מוזכרות.

📚 מאגר הידע (זהו המקור):
${knowledgeContext || "לא סופק מידע — השתמש בפרטי הלקוח בלבד"}

${brandProfile ? `🏷️ פרופיל מותג:\n${brandProfile}\n` : ""}🎯 לקוח: ${client.name} | תחום: ${client.industry || "לא צוין"} | קהל: ${client.target_audience || "לא צוין"}
${topic ? `נושא: ${topic}` : ""}
שפה: ${LANG_LABELS[language]} | זווית: ${angleDescription}

החזר JSON עם content_text (כיתוב קצר לריל בשפה הנבחרת, עם פרט ספציפי מהידע), hashtags, video_prompt (תיאור קצר של מה קורה בוידאו — המוצר/שירות בפעולה, תנועה, יד אוחזת מוצר. אנגלית בלבד. פורמט אנכי 9:16. ללא טקסט על המסך).`,
          response_json_schema: {
            type: "object",
            properties: { content_text: { type: "string" }, hashtags: { type: "string" }, video_prompt: { type: "string" } }
          }
        });
        return { ...res, platform, angle, postType, image_url: "" };
      }

      const prompt = `אתה מנהל מדיה חברתית מקצועי. צור פוסט לרשת ${platform} עבור "${client.name}".

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📚 מאגר הידע — זהו המקור היחיד לתוכן
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${knowledgeContext || "(לא סופק מידע ממאגר הידע)"}

${brandProfile ? `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏷️ פרופיל מותג
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${brandProfile}

` : ""}${topic ? `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔴 נושא חובה — חייב להיות מרכז הפוסט
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
"${topic}"
הפוסט חייב לעסוק בנושא הזה ישירות. זה קריטי. השתמש בפרטי הלקוח/מוצר ממאגר הידע כדי לחזק את הנושא.

` : ""}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ כללי חובה — אסור לסטות
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. ${topic ? `הנושא "${topic}" הוא עדיפות עליונה — בנה את הפוסט סביבו. השתמש בפרטים ממאגר הידע כתמיכה` : "השתמש אך ורק בעובדות, מוצרים ומחירים שמופיעים במאגר הידע למעלה"}
2. אל תמציא טענות, נתונים או שירותים שלא מוזכרים בשום מקום
3. כלול לפחות פרט אחד ספציפי (שם מוצר, מחיר, טיפ, עובדה, מבצע)
4. שפה: ${LANG_LABELS[language]} בלבד
5. ${PLATFORM_GUIDES[platform]} — שמור על גבול האורך בקפדנות
6. כלול בסוף הפוסט פרטי יצירת קשר מהנתונים למטה
7. אסור לכתוב קלישאות: "מחויבים לאיכות", "כאן בשבילכם", "הצטרפו למשפחה", "שירות מעולה", "מוצרים מובחרים" — רק עובדות ספציפיות

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎯 פרטי הפוסט
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- לקוח: ${client.name} | תחום: ${client.industry || "לא צוין"}
- קהל יעד: ${client.target_audience || "לא צוין"}
- קול המותג: ${client.brand_voice || "לא צוין"}
- מתחרים: ${client.competitors || "לא צוין"}
- נושא: ${topic || "בחר מהמאגר"}
- טון: ${TONE_LABELS[tone]}
- פלטפורמה: ${platform} — ${PLATFORM_GUIDES[platform]}
- זווית: ${angleDescription}

📞 פרטי יצירת קשר — שלב בסוף הפוסט:
${[client.phone && `טלפון/ווצאפ: ${client.phone}`, client.address && `כתובת: ${client.address}`, client.website && `אתר: ${client.website}`, client.email && `אימייל: ${client.email}`].filter(Boolean).join(' | ') || "(חפש פרטי קשר במאגר הידע והשתמש בהם)"}

✍️ מבנה הפוסט:
• Hook ב-3 מילות פתיחה שעוצר סקרול
• פרט ספציפי מהמאגר (עובדה/מוצר/מחיר/מבצע)
• CTA ברור + פרטי יצירת קשר בסוף (טלפון/אתר/ווצאפ)

החזר JSON עם:
- content_text: טקסט הפוסט
- hashtags: 5-10 האשטגים (מחרוזת)
- image_prompt: תיאור תמונה באנגלית שמציג ויזואלית את המוצר/שירות/מבצע הספציפי מהמאגר — תמונה מרגשת ומושכת. ויזואלי בלבד, ללא טקסט. ${visualGuidance}. צבעי מותג: ${(client?.brand_colors || []).join(", ") || "vibrant"}.`;

      const res = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            content_text: { type: "string" },
            hashtags: { type: "string" },
            image_prompt: { type: "string" }
          }
        }
      });
      return { ...res, platform, angle, postType, image_url: "" };
    }));

    setGeneratedPosts(results);
    setGenerating(false);
  };

  const updatePost = (index, updates) => {
    setGeneratedPosts(prev => prev.map((p, i) => i === index ? { ...p, ...updates } : p));
  };

  const savePosts = async () => {
    setSaving(true);
    let postStatus = "published";
    let postScheduledTime = undefined;
    let postAutomationId = undefined;

    if (publishMode === "scheduled") {
      postStatus = "scheduled";
      if (scheduledDate && scheduledTime) {
        postScheduledTime = new Date(`${scheduledDate}T${scheduledTime}`).toISOString();
      }
    } else if (publishMode === "automation") {
      postStatus = "pending_approval";
      postAutomationId = selectedAutomationId;
    }

    const createdPosts = await Promise.all(generatedPosts.map(post => {
      const serial = String(Math.floor(100000 + Math.random() * 900000));
      const pt = post.postType === "default" ? "feed" : (post.postType || "feed");
      const isInstagramStory = post.platform === "instagram" && pt === "story";
      const isInstagramReel  = post.platform === "instagram" && pt === "reel";
      const isFbStory        = post.platform === "facebook"  && pt === "story";
      const isFbReel         = post.platform === "facebook"  && pt === "reel";
      const isTikTok         = post.platform === "tiktok";
      const isStoryVideo     = (isInstagramStory || isFbStory) && !!post.video_url;
      const isVisualOnly     = (isInstagramStory || isFbStory) && !isStoryVideo;
      const needsVideo       = isTikTok || isInstagramReel || isFbReel || isStoryVideo;
      return base44.entities.ContentPost.create({
        client_id: client.id,
        platform: post.platform,
        instagram_post_type: post.platform === "instagram" ? pt : undefined,
        facebook_post_type:  post.platform === "facebook"  ? pt : undefined,
        content_text:  isVisualOnly || isTikTok ? "" : post.content_text,
        hashtags:      isVisualOnly || needsVideo ? "" : post.hashtags,
        image_url:     (isVisualOnly || needsVideo) ? "" : (post.image_url || ""),
        video_url:     needsVideo ? (post.video_url || "") : undefined,
        status:        postStatus,
        queue_status:  postStatus === "scheduled" ? "scheduled" : "pending",
        priority:      "normal",
        retry_count:   0,
        generation_source: "ai_generated",
        ai_prompt_used:    topic,
        scheduled_time:    postScheduledTime,
        automation_id:     postAutomationId,
        serial_number:     serial
      });
    }));

    for (const post of createdPosts) {
      if (post.platform === "tiktok") {
        base44.functions.invoke("autoGenerateTikTokVideo", { post_id: post.id }).catch(err => {
          console.error(`Failed to start video generation for TikTok post ${post.id}:`, err);
        });
      } else if (publishMode === "immediate") {
        try {
          await base44.functions.invoke("publishToLate", { post_id: post.id, publish_now: true });
        } catch (err) {
          console.error(`Failed to publish post ${post.id} to Late:`, err);
        }
      }
    }

    onSave();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">

        {/* Sticky header */}
        <div className="sticky top-0 bg-[#141b2b]/95 backdrop-blur-sm border-b border-white/5 px-5 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-violet-600/20 border border-violet-600/30 rounded-lg flex items-center justify-center">
              <Wand2 className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm">יצירת פוסטים עם AI</h2>
              <p className="text-xs text-gray-500">{client?.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">

          {/* ─── Platforms ─────────────────────────────────────────────── */}
          <div>
            <label className="text-xs text-gray-400 font-medium mb-2.5 block">פלטפורמות</label>
            {(!client?.late_accounts || client.late_accounts.length === 0) && (
              <div className="bg-amber-900/20 border border-amber-700/30 rounded-xl p-3 mb-2">
                <p className="text-xs text-amber-400">⚠️ אין חשבונות מחוברים ל-Late. עבור לטאב "חיבורים".</p>
              </div>
            )}
            {client?.late_accounts && client.late_accounts.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {client.late_accounts.map(account => {
                  const selected = selectedPlatforms.includes(account.platform);
                  const icons = { instagram: "📸", facebook: "📘", twitter: "🐦", tiktok: "🎵" };
                  const colors = {
                    instagram: selected ? "border-pink-500 bg-pink-900/20 text-pink-300" : "border-gray-700 text-gray-400",
                    facebook:  selected ? "border-blue-500 bg-blue-900/20 text-blue-300"  : "border-gray-700 text-gray-400",
                    twitter:   selected ? "border-sky-500 bg-sky-900/20 text-sky-300"     : "border-gray-700 text-gray-400",
                    tiktok:    selected ? "border-slate-400 bg-slate-900/30 text-slate-200" : "border-gray-700 text-gray-400",
                  };
                  return (
                    <button key={`${account.platform}-${account.account_id}`}
                      onClick={() => togglePlatform(account.platform)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${colors[account.platform] || (selected ? "border-violet-500 bg-violet-900/20 text-violet-300" : "border-gray-700 text-gray-400")}`}>
                      <span>{icons[account.platform] || "📱"}</span>
                      <span className="capitalize">{account.platform === "twitter" ? "Twitter/X" : account.platform}</span>
                      {selected && <span className="text-xs">✓</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-600 bg-gray-800 rounded-xl p-3">אין פלטפורמות זמינות. צור חשבונות בטאב "חיבורים" קודם.</p>
            )}
          </div>

          {/* ─── Post type (multi-select) ───────────────────────────────── */}
          {(selectedPlatforms.includes("instagram") || selectedPlatforms.includes("facebook")) && (
            <div className="space-y-3">
              {selectedPlatforms.includes("instagram") && (
                <div>
                  <label className="text-xs text-gray-500 mb-1.5 block">📸 Instagram — ניתן לבחור כמה סוגים</label>
                  <div className="flex gap-1.5">
                    {[["feed","📷 פוסט"],["story","⏱ סטורי"],["reel","🎬 ריל"]].map(([k, l]) => {
                      const sel = instagramPostTypes.includes(k);
                      return (
                        <button key={k} onClick={() => toggleType(setInstagramPostTypes)(k)}
                          className={`flex-1 py-2 rounded-xl border text-xs font-medium transition-all ${
                            sel ? "border-pink-500 bg-pink-900/20 text-pink-300" : "border-gray-700 text-gray-500 hover:text-gray-300"
                          }`}>
                          {l}{sel ? " ✓" : ""}
                        </button>
                      );
                    })}
                  </div>
                  {instagramPostTypes.includes("reel") && (
                    <p className="text-xs text-amber-400 mt-1">ריל דורש וידאו אנכי 9:16</p>
                  )}
                </div>
              )}
              {selectedPlatforms.includes("facebook") && (
                <div>
                  <label className="text-xs text-gray-500 mb-1.5 block">📘 Facebook — ניתן לבחור כמה סוגים</label>
                  <div className="flex gap-1.5">
                    {[["feed","📝 פוסט"],["story","⏱ סטורי"],["reel","🎬 ריל"]].map(([k, l]) => {
                      const sel = facebookPostTypes.includes(k);
                      return (
                        <button key={k} onClick={() => toggleType(setFacebookPostTypes)(k)}
                          className={`flex-1 py-2 rounded-xl border text-xs font-medium transition-all ${
                            sel ? "border-blue-500 bg-blue-900/20 text-blue-300" : "border-gray-700 text-gray-500 hover:text-gray-300"
                          }`}>
                          {l}{sel ? " ✓" : ""}
                        </button>
                      );
                    })}
                  </div>
                  {facebookPostTypes.includes("reel") && (
                    <p className="text-xs text-amber-400 mt-1">ריל דורש וידאו אנכי 9:16</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ─── Topic + Tone + Language ────────────────────────────────── */}
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 font-medium mb-1.5 block">נושא / הנחיה <span className="text-gray-600">(אופציונלי)</span></label>
              <textarea value={topic} onChange={e => setTopic(e.target.value)}
                placeholder="לדוגמה: מבצע קיץ, מוצר חדש, מה רוצים שהלקוחות יידעו..."
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 resize-none h-16 placeholder-gray-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 font-medium mb-1.5 block">טון</label>
                <select value={tone} onChange={e => setTone(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-violet-500">
                  {Object.entries(TONE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 font-medium mb-1.5 block">שפה</label>
                <div className="flex gap-1.5 flex-wrap">
                  {Object.entries(LANG_LABELS).map(([v, l]) => (
                    <button key={v} onClick={() => setLanguage(v)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                        language === v ? "border-violet-500 bg-violet-900/20 text-violet-300" : "border-gray-700 text-gray-500 hover:text-gray-300"
                      }`}>{l}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ─── Creative Angles ─────────────────────────────────────────── */}
          <div>
            <label className="text-xs text-gray-400 font-medium mb-2 block">זוויות קריאייטיביות</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(CREATIVE_ANGLES).map(([key, description]) => {
                const icons = { problem_solution: "🔄", social_proof: "⭐", benefit_first: "🎯", objection_buster: "💡", urgency_offer: "⚡" };
                const labels = { problem_solution: "בעיה → פתרון", social_proof: "הוכחה חברתית", benefit_first: "תועלת ישירה", objection_buster: "הפרכת הנחות", urgency_offer: "מבצע / דחיפות" };
                const selected = selectedAngles.includes(key);
                return (
                  <button key={key} onClick={() => setSelectedAngles(prev =>
                    prev.includes(key) ? (prev.length > 1 ? prev.filter(x => x !== key) : prev) : [...prev, key]
                  )}
                    className={`text-right p-3 rounded-xl border text-sm transition-all ${
                      selected ? "border-violet-500 bg-violet-900/20" : "border-gray-700 hover:border-gray-600 bg-gray-800/30"
                    }`}>
                    <div className={`font-medium text-xs flex items-center gap-1.5 ${selected ? "text-violet-300" : "text-gray-300"}`}>
                      <span>{icons[key]}</span> {labels[key]}
                      {selected && <span className="ml-auto text-violet-400 text-xs">✓</span>}
                    </div>
                    <div className="text-xs text-gray-600 mt-0.5 leading-relaxed">{description.split(":")[1]?.trim() || description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ─── Publish mode ────────────────────────────────────────────── */}
          <div>
            <label className="text-xs text-gray-400 font-medium mb-2 block">אופן פרסום</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "immediate",  label: "מיידי",    desc: "פרסום עכשיו", icon: "⚡" },
                { key: "scheduled",  label: "מתוזמן",   desc: "בחר תאריך",   icon: "📅" },
                { key: "automation", label: "אוטומציה", desc: "לפי תזמון",   icon: "🤖" },
              ].map(opt => (
                <button key={opt.key} onClick={() => setPublishMode(opt.key)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    publishMode === opt.key ? "border-violet-500 bg-violet-900/20" : "border-gray-700 hover:border-gray-600 bg-gray-800/30"
                  }`}>
                  <div className="text-lg mb-1">{opt.icon}</div>
                  <p className={`text-xs font-semibold ${publishMode === opt.key ? "text-violet-300" : "text-gray-300"}`}>{opt.label}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
            {publishMode === "scheduled" && (
              <div className="grid grid-cols-2 gap-3 mt-3">
                <input type="date" value={scheduledDate} onChange={e => setScheduledDate(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-violet-500" />
                <input type="time" value={scheduledTime} onChange={e => setScheduledTime(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-violet-500" />
              </div>
            )}
            {publishMode === "automation" && (
              <div className="mt-3">
                {automations.length > 0 ? (
                  <select value={selectedAutomationId} onChange={e => setSelectedAutomationId(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-violet-500">
                    <option value="">-- בחר אוטומציה --</option>
                    {automations.map(auto => <option key={auto.id} value={auto.id}>{auto.name}</option>)}
                  </select>
                ) : (
                  <p className="text-xs text-gray-500 bg-gray-800 rounded-xl p-3">אין אוטומציות זמינות.</p>
                )}
              </div>
            )}
          </div>

          {/* ─── Context bar ─────────────────────────────────────────────── */}
          <div className="flex items-center justify-between bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-3">
            <div className="flex flex-wrap gap-2">
              {knowledge.length > 0 ? (
                <span className="flex items-center gap-1 bg-violet-900/30 border border-violet-800/40 text-violet-300 px-2.5 py-1 rounded-full text-xs">
                  📚 {knowledge.length} פריטי ידע
                </span>
              ) : (
                <span className="flex items-center gap-1 bg-amber-900/20 border border-amber-700/30 text-amber-400 px-2.5 py-1 rounded-full text-xs">
                  ⚠️ אין מאגר ידע
                </span>
              )}
              {client?.brand_profile_summary && (
                <span className="flex items-center gap-1 bg-emerald-900/20 border border-emerald-700/30 text-emerald-400 px-2.5 py-1 rounded-full text-xs">
                  🏷️ פרופיל מותג
                </span>
              )}
            </div>
          </div>

          {/* ─── Generate button ─────────────────────────────────────────── */}
          <button onClick={generatePosts} disabled={generating}
            className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-3.5 rounded-xl font-semibold transition-colors text-sm">
            {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
            {generating
              ? `יוצר ${totalPostCount()} פוסטים...`
              : `✨ צור ${totalPostCount()} פוסטים`
            }
          </button>

          {/* ─── Generated posts ─────────────────────────────────────────── */}
          {generatedPosts.length > 0 && (
            <div className="space-y-3 border-t border-gray-800 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Pencil className="w-4 h-4 text-violet-400" /> עריכה ({generatedPosts.length} פוסטים)
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">לחץ על כל פוסט לעריכה</p>
                </div>
                <button onClick={generatePosts} disabled={generating}
                  className="flex items-center gap-1 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-colors">
                  <RefreshCw className="w-3.5 h-3.5" /> צור מחדש
                </button>
              </div>
              {generatedPosts.map((post, i) => (
                <PostCard key={i} post={post} index={i} client={client} onUpdate={updatePost}
                  clientMedia={clientMedia} knowledge={knowledge}
                  setCaptionOverlayIndex={setCaptionOverlayIndex} />
              ))}
              <button onClick={savePosts} disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-semibold transition-colors">
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                {saving ? "שומר..." : `שמור ${generatedPosts.length} פוסטים`}
              </button>
            </div>
          )}
        </div>
      </div>

      {captionOverlayIndex !== null && generatedPosts[captionOverlayIndex]?.image_url && (
        <ImageCaptionOverlay
          imageUrl={generatedPosts[captionOverlayIndex].image_url}
          onApply={(newUrl, captionText) => {
            updatePost(captionOverlayIndex, { image_url: newUrl, overlay_text: captionText });
            setCaptionOverlayIndex(null);
          }}
          onClose={() => setCaptionOverlayIndex(null)}
        />
      )}
    </div>
  );
}
