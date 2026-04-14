import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import {
  Upload, Sparkles, Trash2, Loader2, ImageIcon, X, Download,
  Video, Eye, Archive, RotateCcw, Clapperboard, Image as ImageIcon2,
  FolderOpen, Link2, Copy, Check, ExternalLink,
} from "lucide-react";
import VideoCreator from "@/components/posts/VideoCreator";

function VideoThumbnail({ url }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [errored, setErrored] = useState(false);
  return (
    <div className="w-full h-full relative bg-gray-800"
      onMouseEnter={() => { if (ref.current && !errored) ref.current.play().then(() => setPlaying(true)).catch(() => {}); }}
      onMouseLeave={() => { if (ref.current) { ref.current.pause(); ref.current.currentTime = 0; setPlaying(false); } }}
    >
      {errored ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-gray-900">
          <Video className="w-5 h-5 text-gray-600" />
          <p className="text-xs text-gray-600">לא זמין</p>
        </div>
      ) : (
        <video ref={ref} src={url} className="w-full h-full object-cover" muted loop playsInline
          preload="metadata" onLoadedMetadata={e => { e.target.currentTime = 0.5; }} onError={() => setErrored(true)} />
      )}
      {!playing && !errored && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <svg className="w-4 h-4 text-white fill-white ml-0.5" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>
      )}
    </div>
  );
}

function genSerial() { return `M-${Date.now().toString().slice(-6)}`; }

const SAFE_PROMPT_SUFFIX = `
CRITICAL RULES — no exceptions:
- ABSOLUTELY NO stores, shops, storefronts, shop interiors, retail shelves, display cases, counters, cash registers, or any commercial space. AI has never visited this business — a fake store looks deceptive and unprofessional.
- NO people inside stores or at counters. NO mannequins, NO store staff behind counters.
- ONLY allowed: product close-up on clean/neutral background, hands holding product, flat lay on table, lifestyle shot outdoors or at home, abstract color/texture background, graphic elements.
- ONE subject only — no collage, no grid, no before/after panels.
- NO text, NO words, NO letters, NO Hebrew, NO Arabic anywhere. Pure visual only.
- Bottom quarter of image must be clean/empty for text overlay.`;

async function permanentizeVideo(url) {
  if (!url || url.includes("base44") || url.startsWith("blob:")) return url;
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return url;
    const blob = await res.blob();
    const file = new File([blob], "video.mp4", { type: blob.type || "video/mp4" });
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    return file_url;
  } catch { return url; }
}

const STUDIO_TABS = [
  { key: "gallery", label: "📁 גלריה",   icon: FolderOpen },
  { key: "image",   label: "📸 תמונה",   icon: ImageIcon2 },
  { key: "video",   label: "🎬 סרטון",   icon: Clapperboard },
];

const GALLERY_FILTERS = [
  { key: "all",      label: "הכל" },
  { key: "uploaded", label: "הועלה" },
  { key: "ai",       label: "AI" },
  { key: "video",    label: "סרטונים" },
  { key: "archive",  label: "🗂️ ארכיון" },
];

export default function MediaLibrary({ clientId, client }) {
  const [studioTab, setStudioTab]       = useState("gallery");
  const [galleryFilter, setGalleryFilter] = useState("all");
  const [media, setMedia]               = useState([]);
  const [knowledge, setKnowledge]       = useState([]);
  const [loading, setLoading]           = useState(true);
  const [uploading, setUploading]       = useState(false);
  const [savingVideo, setSavingVideo]   = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(null);

  // Image generation state
  const [customPrompt, setCustomPrompt] = useState("");
  const [promoText, setPromoText]       = useState(""); // text to overlay on image
  const [contentType, setContentType]   = useState("auto"); // auto|promotion|holiday|product|news
  const [generating, setGenerating]     = useState(false);
  const [refreshing, setRefreshing]     = useState(false);
  const [showLogoConfirm, setShowLogoConfirm] = useState(false);
  const [promptPreview, setPromptPreview] = useState(null);
  const [autoSuggested, setAutoSuggested] = useState([]); // pending review items
  const [portalLinkCopied, setPortalLinkCopied] = useState(false);

  const load = async () => {
    const [items, know] = await Promise.all([
      base44.entities.ClientMedia.filter({ client_id: clientId }, "-created_date", 200),
      base44.entities.BrandKnowledge.filter({ client_id: clientId }, "-created_date", 100),
    ]);
    setMedia(items);
    setKnowledge(know);
    setLoading(false);
  };
  useEffect(() => { load(); }, [clientId]);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);
    for (const file of files) {
      const isVideo = file.type.startsWith("video/");
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await base44.entities.ClientMedia.create({
        client_id: clientId, url: file_url,
        type: isVideo ? "video" : "image",
        source: "uploaded", title: file.name, serial_number: genSerial(),
      });
    }
    setUploading(false);
    load();
  };

  // ── Daily knowledge refresh ────────────────────────────────────────────────
  const handleRefreshKnowledge = async () => {
    setRefreshing(true);
    try {
      const res = await base44.functions.invoke("dailyKnowledgeRefresh", { client_id: clientId });
      const added = res?.data?.added || [];
      await load();
      if (added.length > 0) {
        setAutoSuggested(knowledge.filter(k => k.tags?.includes("auto_suggested")));
        alert(`✅ נוספו ${added.length} הצעות חדשות:\n${added.join("\n")}`);
      } else {
        alert("אין הצעות חדשות כרגע");
      }
    } catch (e) { alert("שגיאה: " + e.message); }
    finally { setRefreshing(false); }
  };

  // ── Canvas promo text overlay (price/message on image) ────────────────────
  const applyPromoOverlay = async (imageUrl, text) => {
    if (!imageUrl || !text?.trim()) return imageUrl;
    try {
      const loadImg = (src) => new Promise((resolve, reject) => {
        const img = new Image(); img.crossOrigin = "anonymous";
        img.onload = () => resolve(img); img.onerror = reject; img.src = src;
      });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const mainImg = await loadImg(imageUrl);
      canvas.width = mainImg.naturalWidth; canvas.height = mainImg.naturalHeight;
      ctx.drawImage(mainImg, 0, 0);
      // dark gradient band at bottom
      const bandH = Math.round(canvas.height * 0.24);
      const grad = ctx.createLinearGradient(0, canvas.height - bandH, 0, canvas.height);
      grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx.fillStyle = grad; ctx.fillRect(0, canvas.height - bandH, canvas.width, bandH);
      // promo text — RTL centered
      const fontSize = Math.round(canvas.width * 0.07);
      ctx.font = `bold ${fontSize}px Arial, sans-serif`;
      ctx.direction = "rtl"; ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF"; ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 10;
      ctx.fillText(text.trim(), canvas.width / 2, canvas.height - Math.round(bandH * 0.25));
      const blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", 0.93));
      const file = new File([blob], "promo.jpg", { type: "image/jpeg" });
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      return file_url;
    } catch { return imageUrl; }
  };

  // ── Canvas logo overlay ────────────────────────────────────────────────────
  const applyLogoOverlay = async (imageUrl) => {
    if (!client?.logo_url || !imageUrl) return imageUrl;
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
      const mainImg = await loadImg(imageUrl);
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
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      return file_url;
    } catch (err) {
      console.error('Logo overlay failed:', err);
      return imageUrl;
    }
  };

  // ── Image generation ───────────────────────────────────────────────────────
  const doGenerate = async (logoIncluded) => {
    setShowLogoConfirm(false);
    setGenerating(true);

    const brandColors = (client?.brand_colors || []).join(", ") || "vibrant";

    let fullPrompt;
    try {
      if (customPrompt.trim()) {
        // User wrote their own prompt — find matching knowledge (prices, deals) and combine
        const knowledgeText = knowledge
          .map(k => {
            const text = k.extracted_content || k.manual_text || "";
            return text ? `[${k.content_category || "general"}] ${text.slice(0, 300)}` : "";
          }).filter(Boolean).slice(0, 10).join("\n\n");

        let enriched = customPrompt.trim();
        if (knowledgeText) {
          try {
            const rec = await base44.integrations.Core.InvokeLLM({
              prompt: `You are an Israeli advertising art director.
The user wants to create an ad for: "${customPrompt.trim()}"

Search the knowledge base below for any RELEVANT details (price, discount, model specs, promotion, deal) that match what the user requested.

KNOWLEDGE BASE:
${knowledgeText}

Task: Write ONE image generation prompt that shows the requested item as a promotional ad.
- Include specific price/deal if found in knowledge base
- ONE product close-up, clean background
- No store, no text in image, no collage
- Leave bottom 25% empty for text overlay
- Brand colors: ${brandColors}
- Write in English, 2 sentences max

Return JSON: { "image_prompt": "...", "details_found": "מה נמצא במרכז הידע בעברית (מחיר/מבצע)" }`,
              response_json_schema: {
                type: "object",
                properties: {
                  image_prompt: { type: "string" },
                  details_found: { type: "string" }
                }
              }
            });
            if (rec?.image_prompt) {
              enriched = rec.image_prompt;
              if (rec?.details_found) setPromptPreview(`נמצא במרכז הידע: ${rec.details_found}\n\n${enriched}`);
            }
          } catch {
            // fallback to raw prompt
          }
        }
        fullPrompt = enriched + ` Brand colors: ${brandColors}.` + SAFE_PROMPT_SUFFIX;
      } else {
        // No custom prompt — ask LLM to pick the most relevant item from knowledge base
        const knowledgeText = knowledge
          .map(k => {
            const cat = k.content_category || "general";
            const text = k.extracted_content || k.manual_text || "";
            return text ? `[${cat}] ${text.slice(0, 300)}` : "";
          })
          .filter(Boolean).slice(0, 8).join("\n\n");

        const today = new Date().toLocaleDateString("he-IL", { day: "numeric", month: "long" });
        const rec = await base44.integrations.Core.InvokeLLM({
          prompt: `You are an Israeli advertising art director. Today is ${today}.
Pick the single most relevant item to advertise RIGHT NOW from the knowledge base below.

PRIORITY ORDER:
1. Active promotions / sales / discounts
2. Holiday-related content (if a Jewish/Israeli holiday is near)
3. Most visually compelling product/service

KNOWLEDGE BASE for "${client?.name}" (${client?.industry || "business"}):
${knowledgeText || "No knowledge — use brand info only"}

Brand: ${client?.name} | Colors: ${brandColors} | Audience: ${client?.target_audience || "general"}

RULES for image_prompt:
- ONE subject only — no collage, no grid, no multiple items, no split screen
- No store interior, no storefront, no shelves, no retail environment
- No text, no letters, no numbers in the image
- Leave bottom 25% empty for text overlay
- Describe: [specific product/subject] + [action/state] + [clean background] + [lighting]
- Write in English, 1-2 sentences max

Return JSON: { "image_prompt": "...", "item_chosen": "תיאור קצר בעברית של מה שנבחר" }`,
          response_json_schema: {
            type: "object",
            properties: {
              image_prompt: { type: "string" },
              item_chosen: { type: "string" }
            }
          }
        });
        const base = rec?.image_prompt || `Professional promotional visual for ${client?.name}, ${brandColors} color palette, clean background`;
        fullPrompt = base + ` Brand colors: ${brandColors}.` + SAFE_PROMPT_SUFFIX;
        // Update prompt preview so user sees what was chosen
        if (rec?.item_chosen) setPromptPreview(`נבחר: ${rec.item_chosen}\n\n${fullPrompt}`);
      }
    } catch {
      // Fallback if LLM fails
      fullPrompt = `Clean promotional product visual for ${client?.name || "brand"}, ${brandColors} colors, white background, professional photography.` + SAFE_PROMPT_SUFFIX;
    }

    // Generate image with retry + fallback to backend function
    const generateWithFallback = async (prompt) => {
      // Try built-in integration up to 2 times
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const result = await base44.integrations.Core.GenerateImage({ prompt });
          return result.url;
        } catch (err) {
          const is5xx = err?.message?.includes("502") || err?.message?.includes("503") || err?.message?.includes("500") || err?.message?.includes("Server error");
          if (attempt === 2 || !is5xx) {
            // Fallback to backend Ideogram function
            try {
              const res = await base44.functions.invoke("generateIdeogramImage", { prompt, client_id: clientId });
              if (res.data?.url) return res.data.url;
            } catch {}
            // Last resort: Gemini
            try {
              const res2 = await base44.functions.invoke("generateGeminiImage", { prompt, client_id: clientId });
              if (res2.data?.url) return res2.data.url;
            } catch {}
            throw err;
          }
          // Wait 1.5s before retry
          await new Promise(r => setTimeout(r, 1500));
        }
      }
    };

    try {
      const rawUrl = await generateWithFallback(fullPrompt);

      // Apply promo text overlay first (price/message), then logo on top
      let url = rawUrl;
      if (promoText.trim()) url = await applyPromoOverlay(url, promoText.trim());
      if (logoIncluded) url = await applyLogoOverlay(url);

      let tags = [];
      try {
        const t = await base44.integrations.Core.InvokeLLM({
          prompt: `5 relevant Hebrew social media tags for brand "${client?.name}". Comma-separated only.`,
          response_json_schema: { type: "object", properties: { tags: { type: "array", items: { type: "string" } } } }
        });
        tags = t.tags || [];
      } catch {}
      await base44.entities.ClientMedia.create({
        client_id: clientId, url, type: "image", source: "ai_generated",
        title: customPrompt.trim() ? customPrompt.slice(0, 60) : `תמונת AI - ${client?.name}`,
        ai_prompt: fullPrompt, tags: tags.length ? tags : undefined,
        serial_number: genSerial(),
      });
      setCustomPrompt("");
      setStudioTab("gallery");
      setGalleryFilter("ai");
    } finally {
      setGenerating(false);
      load();
    }
  };

  const buildPrompt = () => {
    if (customPrompt.trim()) {
      const extra = [
        client?.brand_colors?.length && `Brand colors: ${client.brand_colors.join(", ")}`,
        client?.industry && `Industry: ${client.industry}`,
      ].filter(Boolean).join(". ");
      return `${customPrompt.trim()}. ${extra}.` + SAFE_PROMPT_SUFFIX;
    }
    // Show what's in the knowledge base — prioritize promotions + holidays
    const promos = knowledge.filter(k => k.content_category === "promotion");
    const holiday = knowledge.filter(k => (k.content_category || "").includes("holiday") || (k.title || "").includes("חג") || (k.title || "").includes("מבצע"));
    const relevant = [...promos, ...holiday, ...knowledge].slice(0, 3);
    const preview = relevant.map(k => `[${k.content_category || "general"}] ${(k.extracted_content || k.manual_text || "").slice(0, 150)}`).join("\n");
    return `AI will pick the most relevant promotion/holiday from:\n${preview || "(no knowledge yet)"}\n\nThen generate: ONE product/service close-up, ${(client?.brand_colors || []).join(", ") || "vibrant"} colors.` + SAFE_PROMPT_SUFFIX;
  };

  const handleGenerateClick = () => {
    setPromptPreview(null);
    if (client?.logo_url) {
      setShowLogoConfirm(true);
    } else {
      doGenerate(false);
    }
  };

  // ── Archive ────────────────────────────────────────────────────────────────
  const isArchived = m => m.used_in_posts?.length > 0;
  const archiveToggle = async (item) => {
    await base44.entities.ClientMedia.update(item.id, {
      used_in_posts: isArchived(item) ? [] : [new Date().toISOString()],
    });
    setSelectedMedia(null);
    load();
  };
  const deleteMedia = async (id) => {
    await base44.entities.ClientMedia.delete(id);
    if (selectedMedia?.id === id) setSelectedMedia(null);
    load();
  };

  // ── Filter ─────────────────────────────────────────────────────────────────
  const filtered =
    galleryFilter === "all"      ? media.filter(m => !isArchived(m)) :
    galleryFilter === "uploaded" ? media.filter(m => m.source === "uploaded" && !isArchived(m)) :
    galleryFilter === "ai"       ? media.filter(m => m.source === "ai_generated" && !isArchived(m)) :
    galleryFilter === "video"    ? media.filter(m => m.type === "video" && !isArchived(m)) :
    galleryFilter === "archive"  ? media.filter(isArchived) :
    media.filter(m => !isArchived(m));

  const serialIndex = (item) => {
    const idx = media.findIndex(m => m.id === item.id);
    return idx >= 0 ? `#${(idx + 1).toString().padStart(3, "0")}` : "";
  };

  const tabCounts = {
    all:      media.filter(m => !isArchived(m)).length,
    uploaded: media.filter(m => m.source === "uploaded" && !isArchived(m)).length,
    ai:       media.filter(m => m.source === "ai_generated" && !isArchived(m)).length,
    video:    media.filter(m => m.type === "video" && !isArchived(m)).length,
    archive:  media.filter(isArchived).length,
  };

  return (
    <div className="space-y-0">

      {/* ── Studio Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 pb-4">
        {/* Main studio tabs */}
        <div className="flex bg-[#141b2b] border border-white/5 rounded-xl p-1 gap-1">
          {STUDIO_TABS.map(t => (
            <button key={t.key} onClick={() => setStudioTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                studioTab === t.key
                  ? "bg-violet-600 text-white shadow-sm"
                  : "text-gray-400 hover:text-white hover:bg-gray-800"
              }`}>
              {t.label}
            </button>
          ))}
        </div>
        {/* Upload button — always visible */}
        <label className="cursor-pointer flex items-center gap-2 bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-gray-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all flex-shrink-0">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? "מעלה..." : "העלה מדיה"}
          <input type="file" accept="image/*,video/*" multiple onChange={handleUpload} className="hidden" />
        </label>
      </div>

      {/* ══════════════ GALLERY TAB ══════════════ */}
      {studioTab === "gallery" && (
        <div className="space-y-4">

          {/* ── Client Portal Share Link ─────────────────────────────────── */}
          {client?.external_share_token && (() => {
            const portalLink = `${window.location.origin}/ExternalClientPortal?id=${clientId}&t=${client.external_share_token}&tab=media`;
            return (
              <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-xl p-4 space-y-2">
                <p className="text-xs text-emerald-300 font-medium flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" /> לינק ללקוח — העלאת תמונות וסרטונים
                </p>
                <div className="flex items-center gap-2">
                  <input readOnly value={portalLink}
                    className="flex-1 bg-[#141b2b] border border-white/5 text-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none" />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(portalLink);
                      setPortalLinkCopied(true);
                      setTimeout(() => setPortalLinkCopied(false), 2000);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium transition-colors whitespace-nowrap">
                    {portalLinkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {portalLinkCopied ? "הועתק!" : "העתק"}
                  </button>
                  <a href={portalLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs transition-colors">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="text-xs text-gray-500">שלח לינק זה ללקוח — הוא יוכל להעלות תמונות, סרטונים ולדווח על מבצעים.</p>
              </div>
            );
          })()}

          {/* Filter pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {GALLERY_FILTERS.map(f => (
              <button key={f.key} onClick={() => setGalleryFilter(f.key)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                  galleryFilter === f.key
                    ? "bg-violet-600 border-violet-500 text-white"
                    : "bg-gray-900 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600"
                }`}>
                {f.label}
                {tabCounts[f.key] > 0 && (
                  <span className={`ml-1 text-xs ${galleryFilter === f.key ? "text-violet-200" : "text-gray-600"}`}>
                    {tabCounts[f.key]}
                  </span>
                )}
              </button>
            ))}
          </div>

          {galleryFilter === "archive" && (
            <div className="flex items-center gap-2 bg-amber-900/15 border border-amber-800/30 rounded-xl px-4 py-2.5">
              <Archive className="w-4 h-4 text-amber-500 shrink-0" />
              <p className="text-xs text-amber-400">מדיה שכבר שימשה בפרסום. לא מוצגת בגלריה הראשית.</p>
            </div>
          )}

          {/* Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-7 h-7 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 bg-gray-900/50 rounded-2xl border border-gray-800 border-dashed">
              <ImageIcon className="w-10 h-10 mx-auto mb-3 text-gray-700" />
              <p className="text-sm text-gray-500 font-medium">
                {galleryFilter === "archive" ? "הארכיון ריק" : "אין מדיה כאן עדיין"}
              </p>
              {galleryFilter === "all" && (
                <p className="text-xs text-gray-600 mt-1">
                  העלה קבצים או עבור לטאב "📸 תמונה" / "🎬 סרטון" כדי ליצור
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {filtered.map(item => (
                <div key={item.id}
                  className="group relative aspect-square bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-violet-500 transition-all cursor-pointer"
                  onClick={() => setSelectedMedia(item)}>
                  {item.type === "video"
                    ? <VideoThumbnail url={item.url} />
                    : <img src={item.url} alt={item.title} className="w-full h-full object-cover" onError={e => e.target.style.display = "none"} />
                  }
                  {item.source === "ai_generated" && (
                    <div className="absolute top-1.5 right-1.5 bg-violet-600/90 rounded-full p-0.5">
                      <Sparkles className="w-2.5 h-2.5 text-white" />
                    </div>
                  )}
                  {item.type === "video" && (
                    <div className="absolute top-1.5 left-1.5 bg-gray-900/80 rounded-full p-0.5">
                      <Video className="w-2.5 h-2.5 text-white" />
                    </div>
                  )}
                  {isArchived(item) && (
                    <div className="absolute bottom-1.5 left-1.5 bg-amber-600/90 text-white text-xs px-1.5 py-0.5 rounded font-medium">
                      ארכיון
                    </div>
                  )}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                    <button onClick={e => { e.stopPropagation(); setSelectedMedia(item); }}
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs px-2.5 py-1.5 rounded-lg font-medium hover:bg-white/25 transition-colors pointer-events-auto">
                      <Eye className="w-3.5 h-3.5" /> תצוגה
                    </button>
                    <button onClick={e => { e.stopPropagation(); deleteMedia(item.id); }}
                      className="absolute bottom-1.5 left-1.5 p-1.5 bg-red-500/80 hover:bg-red-500 rounded-lg text-white pointer-events-auto transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute bottom-1.5 right-1.5 bg-black/60 text-gray-400 text-xs px-1.5 py-0.5 rounded font-mono">
                      {serialIndex(item)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════ IMAGE STUDIO TAB ══════════════ */}
      {studioTab === "image" && (
        <div className="space-y-5">
          <div className="bg-gradient-to-br from-violet-900/20 to-purple-900/10 border border-violet-800/30 rounded-2xl p-5 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-violet-600/20 border border-violet-600/30 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-sm">סטודיו פרסום AI</h3>
                  <p className="text-xs text-gray-500 mt-0.5">מבוסס מרכז ידע + ספר מותג</p>
                </div>
              </div>
              <button onClick={handleRefreshKnowledge} disabled={refreshing}
                className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 px-3 py-1.5 rounded-lg text-xs transition-colors disabled:opacity-50">
                {refreshing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                {refreshing ? "סורק..." : "רענן ידע"}
              </button>
            </div>

            {/* Auto-suggested pending items */}
            {autoSuggested.length > 0 && (
              <div className="bg-amber-900/20 border border-amber-700/40 rounded-xl p-3 space-y-2">
                <p className="text-xs text-amber-400 font-medium">💡 הצעות חדשות ממרכז הידע — בחר לשימוש:</p>
                <div className="space-y-1">
                  {autoSuggested.slice(0, 4).map(k => (
                    <button key={k.id} onClick={() => setCustomPrompt(k.title + " — " + (k.manual_text || "").slice(0, 80))}
                      className="w-full text-right text-xs text-amber-200 bg-amber-900/30 hover:bg-amber-900/50 border border-amber-700/30 rounded-lg px-3 py-1.5 transition-colors truncate">
                      {k.tags?.includes("holiday") ? "🎉" : "📰"} {k.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Content type selector */}
            <div className="space-y-1.5">
              <p className="text-xs text-gray-500 font-medium">סוג תוכן:</p>
              <div className="flex gap-1.5 flex-wrap">
                {[
                  { key: "auto",      label: "🤖 אוטומטי" },
                  { key: "promotion", label: "🏷️ מבצע" },
                  { key: "holiday",   label: "🎉 חג/אירוע" },
                  { key: "product",   label: "📦 מוצר" },
                  { key: "news",      label: "📰 חדשות" },
                ].map(t => (
                  <button key={t.key} onClick={() => setContentType(t.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                      contentType === t.key
                        ? "bg-violet-600 border-violet-500 text-white"
                        : "bg-gray-900 border-gray-700 text-gray-400 hover:text-white"
                    }`}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt input */}
            <div className="space-y-2">
              <textarea
                value={customPrompt}
                onChange={e => setCustomPrompt(e.target.value)}
                placeholder={
                  contentType === "promotion" ? "לדוגמה: אייפון 17 מבצע — AI יחפש מחיר/פרטים במרכז הידע" :
                  contentType === "holiday"   ? "לדוגמה: פסח — AI יבחר תוכן חג רלוונטי" :
                  contentType === "product"   ? "לדוגמה: שם המוצר — AI יחפש פרטים ומחיר" :
                  contentType === "news"      ? "לדוגמה: חדשות בתחום — AI יבחר מה רלוונטי היום" :
                  "ריק = AI בוחר מהמרכז ידע את הכי רלוונטי היום (מבצע/חג/חדשות)"
                }
                rows={2}
                className="w-full bg-gray-900/60 border border-gray-700 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 resize-none placeholder-gray-600"
              />
            </div>

            {/* Promo text overlay */}
            <div className="space-y-1.5">
              <p className="text-xs text-gray-500 font-medium">טקסט על התמונה <span className="text-gray-600">(אופציונלי — מחיר/מבצע)</span></p>
              <input
                value={promoText}
                onChange={e => setPromoText(e.target.value)}
                placeholder="לדוגמה: ₪2,990 בלבד! | 30% הנחה | חג שמח"
                className="w-full bg-gray-900/60 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 placeholder-gray-600"
              />
              {promoText && <p className="text-xs text-violet-400">✓ הטקסט יופיע בתחתית התמונה</p>}
            </div>

            {/* Logo confirm inline */}
            {showLogoConfirm && (
              <div className="bg-gray-900 border border-violet-700/50 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  {client?.logo_url && <img src={client.logo_url} alt="" className="w-8 h-8 rounded-lg object-contain bg-gray-800 border border-gray-700" />}
                  <p className="text-sm text-white font-medium">האם להוסיף לוגו בפינה ימין למטה?</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => doGenerate(true)}
                    className="py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors">
                    🏷️ כן, עם לוגו
                  </button>
                  <button onClick={() => doGenerate(false)}
                    className="py-2 rounded-xl bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm font-medium transition-colors">
                    ללא לוגו
                  </button>
                </div>
                <button onClick={() => setShowLogoConfirm(false)} className="w-full text-xs text-gray-600 hover:text-gray-400 transition-colors">ביטול</button>
              </div>
            )}

            {/* Prompt preview box */}
            {promptPreview && (
              <div className="bg-[#141b2b] border border-white/5 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-violet-400 font-medium">הפרומפט שישלח ל-AI:</p>
                  <button onClick={() => setPromptPreview(null)} className="text-gray-600 hover:text-gray-400"><X className="w-3.5 h-3.5" /></button>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap break-words">{promptPreview}</p>
              </div>
            )}

            {/* Generate button */}
            {!showLogoConfirm && (
              <div className="flex gap-2">
                <button onClick={() => setPromptPreview(promptPreview ? null : buildPrompt())}
                  className="flex items-center justify-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 px-3 py-3 rounded-xl text-sm transition-colors flex-shrink-0">
                  <Eye className="w-4 h-4" />
                </button>
                <button onClick={handleGenerateClick}
                  disabled={generating}
                  className="flex-1 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white py-3 rounded-xl text-sm font-semibold transition-colors">
                  {generating
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> יוצר תמונה...</>
                    : <><Sparkles className="w-4 h-4" /> צור תמונה</>
                  }
                </button>
              </div>
            )}
          </div>

          {/* Recent AI images preview */}
          {media.filter(m => m.source === "ai_generated" && m.type === "image").length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-500 font-medium">תמונות AI אחרונות:</p>
              <div className="grid grid-cols-4 gap-2">
                {media.filter(m => m.source === "ai_generated" && m.type === "image").slice(0, 8).map(item => (
                  <div key={item.id}
                    className="aspect-square bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-violet-500 cursor-pointer transition-all"
                    onClick={() => setSelectedMedia(item)}>
                    <img src={item.url} alt="" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════ VIDEO STUDIO TAB ══════════════ */}
      {studioTab === "video" && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-blue-900/20 to-cyan-900/10 border border-blue-800/30 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600/20 border border-blue-600/30 rounded-xl flex items-center justify-center">
                <Clapperboard className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-sm">סטודיו וידאו AI</h3>
                <p className="text-xs text-gray-500 mt-0.5">סרטונים, מצגות ואנימציות לסושיאל מדיה</p>
              </div>
            </div>
            {savingVideo && (
              <div className="flex items-center gap-2 bg-blue-900/20 border border-blue-700/30 rounded-xl px-4 py-2.5">
                <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                <p className="text-xs text-blue-400 font-medium">שומר סרטון לאחסון קבוע...</p>
              </div>
            )}
            <VideoCreator
              client={client}
              knowledge={knowledge}
              accentColor="blue"
              onVideoReady={async (videoUrl) => {
                setSavingVideo(true);
                const permanentUrl = await permanentizeVideo(videoUrl);
                await base44.entities.ClientMedia.create({
                  client_id: clientId, url: permanentUrl, type: "video",
                  source: "ai_generated",
                  title: `סרטון AI - ${client?.name}`,
                  ai_prompt: "ai-video", serial_number: genSerial(),
                });
                setSavingVideo(false);
                load();
                setStudioTab("gallery");
                setGalleryFilter("video");
              }}
            />
          </div>

          {/* Recent videos */}
          {media.filter(m => m.type === "video").length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-500 font-medium">סרטונים אחרונים:</p>
              <div className="grid grid-cols-3 gap-3">
                {media.filter(m => m.type === "video").slice(0, 6).map(item => (
                  <div key={item.id}
                    className="aspect-video bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-blue-500 cursor-pointer transition-all"
                    onClick={() => setSelectedMedia(item)}>
                    <VideoThumbnail url={item.url} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Lightbox ──────────────────────────────────────────────────────── */}
      {selectedMedia && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setSelectedMedia(null)}>
          <div className="relative max-w-3xl w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelectedMedia(null)}
              className="absolute -top-10 right-0 text-gray-400 hover:text-white">
              <X className="w-6 h-6" />
            </button>
            {selectedMedia.type === "video" ? (
              <video src={selectedMedia.url} controls autoPlay playsInline
                className="w-full rounded-2xl max-h-[70vh] object-contain bg-black"
                onError={e => {
                  e.target.style.display = "none";
                  const d = document.createElement("div");
                  d.className = "w-full rounded-2xl h-48 bg-gray-800 flex flex-col items-center justify-center gap-2 text-gray-400";
                  d.innerHTML = `<p style="font-size:14px">הסרטון פג תוקף — יש לייצר מחדש</p>`;
                  e.target.parentNode.insertBefore(d, e.target.nextSibling);
                }}
              />
            ) : (
              <img src={selectedMedia.url} alt={selectedMedia.title}
                className="w-full rounded-2xl max-h-[70vh] object-contain" />
            )}
            <div className="mt-4 flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-white text-sm font-semibold truncate">{selectedMedia.title}</p>
                  <span className="text-xs text-gray-600 font-mono shrink-0">{serialIndex(selectedMedia)}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    selectedMedia.source === "ai_generated" ? "bg-violet-900/40 text-violet-400 border border-violet-800/30" : "bg-gray-800 text-gray-400"
                  }`}>
                    {selectedMedia.source === "ai_generated" ? "✨ נוצר ע״י AI" : "📤 הועלה"}
                  </span>
                  {isArchived(selectedMedia) && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-900/30 text-amber-400">🗂️ ארכיון</span>
                  )}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => archiveToggle(selectedMedia)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                    isArchived(selectedMedia)
                      ? "bg-gray-700 hover:bg-gray-600 text-gray-300"
                      : "bg-amber-600/80 hover:bg-amber-600 text-white"
                  }`}>
                  {isArchived(selectedMedia) ? <><RotateCcw className="w-3.5 h-3.5" /> שחזר</> : <><Archive className="w-3.5 h-3.5" /> ארכיון</>}
                </button>
                <a href={selectedMedia.url} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-xl text-xs transition-colors">
                  <Download className="w-3.5 h-3.5" /> הורד
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}