import { useState, useRef, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useApiKeys } from "@/lib/useApiKeys";
import { selectVideoModel, availableVideoModels } from "@/lib/modelRouter";
import {
  Loader2, Video, Sparkles, Clapperboard, Lightbulb, Upload,
  Link as LinkIcon, AlertCircle, X, Zap, Film, Plus,
  ChevronLeft, ChevronRight, Check, Clock, Trash2, Play,
} from "lucide-react";
import { SlideshowTab } from "./VideoCreatorSlideshowTab";
import { LibraryTab } from "./VideoCreatorLibraryTab";

// ─── Permanentize video URL (re-upload to Base44 so URL never expires) ────────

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

// ─── Local video library (localStorage) ──────────────────────────────────────

function libraryKey(clientId) {
  return `cf_videos_${clientId || "global"}`;
}
function loadLibrary(clientId) {
  try { return JSON.parse(localStorage.getItem(libraryKey(clientId)) || "[]"); }
  catch { return []; }
}
function pushToLibrary(clientId, entry) {
  const list = loadLibrary(clientId);
  const updated = [entry, ...list].slice(0, 60);
  localStorage.setItem(libraryKey(clientId), JSON.stringify(updated));
}
function removeFromLibrary(clientId, id) {
  const list = loadLibrary(clientId).filter(v => v.id !== id);
  localStorage.setItem(libraryKey(clientId), JSON.stringify(list));
}

// ─── Slideshow builder (client-side, no API) ──────────────────────────────────

const TRANSITIONS = [
  { id: "fade",  label: "דהייה (Fade)" },
  { id: "zoom",  label: "זום Ken Burns" },
  { id: "wipe",  label: "החלפה רצה (Wipe)" },
];

const SLIDE_SIZES = {
  story:     { w: 720,  h: 1280, label: "9:16 סטורי" },
  square:    { w: 1080, h: 1080, label: "1:1 פיד" },
  landscape: { w: 1280, h: 720,  label: "16:9 וידאו" },
};

async function buildSlideshow({ slides, transition, slideDuration, w, h, onProgress }) {
  const FPS = 30;
  const transFrames = Math.round(FPS * 0.65);
  const slideFrames = Math.round(FPS * slideDuration);

  // Load all images
  const loadImg = url => new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = () => {
      const img2 = new Image();
      img2.onload = () => res(img2);
      img2.onerror = rej;
      img2.src = url;
    };
    img.src = url;
  });
  const images = await Promise.all(slides.map(s => loadImg(s.url)));

  const totalFrames =
    images.length * slideFrames + Math.max(0, images.length - 1) * transFrames;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 });
  const chunks = [];
  recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
  const done = new Promise(res => { recorder.onstop = () => res(new Blob(chunks, { type: "video/webm" })); });
  recorder.start(100);

  // Cover-fit helper
  function coverDraw(img, extraScale = 0, panY = 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * (1 + extraScale);
    const sw = img.naturalWidth * scale;
    const sh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - sw) / 2, (h - sh) / 2 + panY, sw, sh);
  }

  const tick = () => new Promise(r => requestAnimationFrame(r));
  let frame = 0;

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    const next = images[i + 1];

    // Slide body
    for (let f = 0; f < slideFrames; f++) {
      ctx.clearRect(0, 0, w, h);
      const t = f / slideFrames;
      if (transition === "zoom") {
        coverDraw(img, t * 0.1, -t * h * 0.025);
      } else {
        coverDraw(img);
      }
      await tick();
      onProgress(++frame / totalFrames);
    }

    // Transition to next
    if (next) {
      for (let f = 0; f < transFrames; f++) {
        const t = f / transFrames;
        ctx.clearRect(0, 0, w, h);

        if (transition === "wipe") {
          const offset = Math.round(t * w);
          // old image wipes out to left
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w - offset, h); ctx.clip();
          coverDraw(img); ctx.restore();
          // new image comes in from right
          ctx.save(); ctx.beginPath(); ctx.rect(w - offset, 0, offset, h); ctx.clip();
          coverDraw(next); ctx.restore();
        } else {
          // fade (also used for zoom transition between slides)
          coverDraw(transition === "zoom" ? img : img, transition === "zoom" ? 0.1 : 0);
          ctx.globalAlpha = t;
          coverDraw(next);
          ctx.globalAlpha = 1;
        }

        await tick();
        onProgress(++frame / totalFrames);
      }
    }
  }

  recorder.stop();
  return done;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PLATFORM_OPTIONS = [
  { key: "instagram_reels",  label: "Instagram Reels",  ratio: "768:1280" },
  { key: "tiktok",           label: "TikTok",           ratio: "768:1280" },
  { key: "youtube_shorts",   label: "YouTube Shorts",   ratio: "768:1280" },
  { key: "instagram_feed",   label: "Instagram Feed",   ratio: "768:1280" },
  { key: "youtube",          label: "YouTube",          ratio: "1280:768" },
];
const STYLE_OPTIONS = ["cinematic", "energetic", "minimalist", "fast-paced", "storytelling"];

// ─── Component ────────────────────────────────────────────────────────────────

export default function VideoCreator({ client, knowledge = [], onVideoReady, accentColor = "blue", lockedPlatform = null }) {
  const [mainTab, setMainTab] = useState("ai"); // "ai" | "slideshow" | "library"

  // ── AI video state ──────────────────────────────────────────────────────────
  const [videoTab, setVideoTab] = useState("text");
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoSourceImage, setVideoSourceImage] = useState("");
  const [imageMode, setImageMode] = useState("upload");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [videoStyle, setVideoStyle] = useState("cinematic");
  const [videoPlatform, setVideoPlatform] = useState(lockedPlatform || "instagram_reels");
  const [recommendedIdea, setRecommendedIdea] = useState("");
  const [generatingVideo, setGeneratingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(null);
  const [loadingRec, setLoadingRec] = useState(false);
  const [textMode, setTextMode] = useState("manual");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [videoDuration, setVideoDuration] = useState(6);
  const [videoError, setVideoError] = useState("");
  const [retryFn, setRetryFn] = useState(null);
  const [selectedModelId, setSelectedModelId] = useState(null); // null = auto
  const pollRef = useRef(null);

  // Normalize progress: Runway → 0.0–1.0, Krea → 0–100 or 0.0–1.0
  const normalizeProgress = (p, service) => {
    if (p == null) return null;
    if (service === "krea" && p > 1) return p / 100; // Krea returns 0-100
    return p; // Runway already 0.0-1.0
  };

  // ETA by model
  const getETA = (model) => {
    if (!model) return "30–90 שניות";
    if (model.service === "krea") return "60–120 שניות";
    return "30–60 שניות"; // Runway
  };

  // ── Slideshow state ─────────────────────────────────────────────────────────
  const [slideImages, setSlideImages] = useState([]);      // [{id, url, label}]
  const [slideDuration, setSlideDuration] = useState(3);   // seconds per slide
  const [slideTransition, setSlideTransition] = useState("fade");
  const [slideSize, setSlideSize] = useState("story");
  const [buildingSlide, setBuildingSlide] = useState(false);
  const [slideProgress, setSlideProgress] = useState(0);
  const [uploadingSlide, setUploadingSlide] = useState(false);
  const [slideError, setSlideError] = useState("");

  // ── Library state ───────────────────────────────────────────────────────────
  const [savedVideos, setSavedVideos] = useState([]);

  useEffect(() => {
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, []);

  // Reload library whenever that tab is opened
  useEffect(() => {
    if (mainTab === "library") setSavedVideos(loadLibrary(client?.id));
  }, [mainTab, client?.id]);

  // ── Accent styles ───────────────────────────────────────────────────────────
  const a = accentColor === "violet"
    ? { bg: "bg-violet-600", hover: "hover:bg-violet-700", tab: "bg-violet-600",
        ring: "focus:border-violet-500", text: "text-violet-400",
        pane: "bg-violet-900/20 border-violet-700/30", border: "border-violet-700/40" }
    : { bg: "bg-blue-600", hover: "hover:bg-blue-700", tab: "bg-blue-600",
        ring: "focus:border-blue-500", text: "text-blue-400",
        pane: "bg-blue-900/20 border-blue-700/30", border: "border-blue-700/40" };

  const platformOptions = PLATFORM_OPTIONS;
  const styleOptions = STYLE_OPTIONS;

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const storedKeys = useApiKeys();
  const availableModels = availableVideoModels(storedKeys);
  const getModel = () => selectVideoModel(storedKeys, { videoTab, videoStyle, videoDuration, manualModelId: selectedModelId });

  async function saveToLibrary(url, type, label) {
    // Re-upload to Base44 so the URL never expires
    const permanentUrl = await permanentizeVideo(url);
    const entry = {
      id: Date.now().toString(),
      url: permanentUrl, type, label,
      createdAt: new Date().toISOString(),
      clientId: client?.id,
    };
    pushToLibrary(client?.id, entry);
    // Also persist to ClientMedia entity so it appears in the media library
    if (client?.id) {
      base44.entities.ClientMedia.create({
        client_id: client.id,
        url: permanentUrl,
        type: "video",
        source: "ai_generated",
        title: label || `סרטון AI`,
        serial_number: `V-${Date.now().toString().slice(-6)}`,
      }).catch(() => {});
    }
    return permanentUrl;
  }

  // ── One-click fast video: AI generates prompt → immediately starts video ────
  const handleOneClickVideo = async () => {
    if (!client?.id) { setVideoError("בחר לקוח קודם"); return; }
    const fastModel = availableModels.find(m => m.id === "krea/kling-1.5") || availableModels.find(m => m.service === "krea");
    if (!fastModel) { setVideoError("הוסף מפתח Krea בהגדרות → חיבורים"); return; }

    setVideoError("");
    setGeneratingVideo(true);
    setVideoProgress("pending");

    try {
      // Step 1: Generate AI prompt
      const recRes = await base44.functions.invoke("optimizeVideoPrompt", {
        clientInfo: {
          name: client.name, industry: client.industry, brand_voice: client.brand_voice,
          target_audience: client.target_audience, brand_colors: client.brand_colors || [],
          logo_url: client.logo_url, brand_profile_summary: client.brand_profile_summary,
        },
        knowledge: knowledge || [],
        videoGoal: "social_media_advertising",
        style: "energetic",
        platform: videoPlatform,
      });
      const aiPrompt = recRes.data?.recommendedPrompt;
      if (!aiPrompt) throw new Error("לא הצלחנו לייצר פרומפט");
      setVideoPrompt(aiPrompt);

      // Step 2: Immediately start video generation with Kling v1.5
      const genRes = await base44.functions.invoke("generateKreaVideo", {
        prompt: aiPrompt,
        duration: 10,
        ratio: "9:16",
        model: "kling-1.5",
      });
      if (genRes.data?.error) throw new Error(genRes.data.error);
      const taskId = genRes.data?.id || genRes.data?.job_id;
      if (!taskId) throw new Error("לא התקבל מזהה משימה");

      // Step 3: Poll for completion
      const capturedPrompt = aiPrompt;
      let oneClickErrors = 0;
      pollRef.current = setInterval(async () => {
        try {
          const check = await base44.functions.invoke("checkVideoTask", { taskId });
          oneClickErrors = 0;
          const { status: s, videoUrl, progress, error: ce } = check.data;
          const p = normalizeProgress(progress, "krea");
          if (p != null) setVideoProgress(p);
          if (s === "SUCCEEDED" && videoUrl) {
            clearInterval(pollRef.current); pollRef.current = null;
            setGeneratingVideo(false); setVideoProgress(null); setRetryFn(null);
            const permanentUrl = await saveToLibrary(videoUrl, "ai", capturedPrompt.slice(0, 60));
            onVideoReady(permanentUrl || videoUrl);
          } else if (s === "FAILED") {
            clearInterval(pollRef.current); pollRef.current = null;
            setGeneratingVideo(false); setVideoProgress(null);
            setVideoError(`הסרטון נכשל: ${ce?.message || "לא ידוע"}`);
            setRetryFn(() => () => { setVideoError(""); handleOneClickVideo(); });
          }
        } catch {
          oneClickErrors++;
          if (oneClickErrors >= 5) {
            clearInterval(pollRef.current); pollRef.current = null;
            setGeneratingVideo(false); setVideoProgress(null);
            setVideoError("שגיאת תקשורת עם שרת הווידאו — נסה שוב");
            setRetryFn(() => () => { setVideoError(""); handleOneClickVideo(); });
          }
        }
      }, 4000);
    } catch (err) {
      setGeneratingVideo(false);
      setVideoProgress(null);
      setVideoError(`שגיאה: ${err.message}`);
    }
  };

  // ── AI video generation ─────────────────────────────────────────────────────
  const loadRec = async () => {
    if (!client?.id) return;
    setLoadingRec(true);
    setVideoError("");
    try {
      const res = await base44.functions.invoke("optimizeVideoPrompt", {
        clientInfo: {
          name: client.name, industry: client.industry, brand_voice: client.brand_voice,
          target_audience: client.target_audience, brand_colors: client.brand_colors || [],
          logo_url: client.logo_url, brand_profile_summary: client.brand_profile_summary,
        },
        knowledge: knowledge || [],
        videoGoal: "social_media_advertising",
        style: videoStyle,
        platform: videoPlatform,
      });
      setRecommendedIdea(res.data.recommendedVideoIdea);
      setVideoPrompt(res.data.recommendedPrompt);
    } catch (err) {
      setVideoError("שגיאה בטעינת המלצות: " + err.message);
    } finally {
      setLoadingRec(false);
    }
  };

  const handleGenerate = async () => {
    setVideoError("");
    if (!videoPrompt.trim()) { setVideoError("אנא הזן פרומפט לסרטון"); return; }
    setGeneratingVideo(true);
    setVideoProgress("pending");

    const platformInfo = platformOptions.find(p => p.key === videoPlatform);
    const runwayRatio = platformInfo?.ratio || "1280:768";
    const kreaRatio = runwayRatio === "768:1280" ? "9:16" : "16:9";
    const model = getModel();

    if (!model) {
      setGeneratingVideo(false);
      setVideoProgress(null);
      setVideoError("לא נמצא מפתח API — הוסף מפתח Runway או Krea בהגדרות → חיבורים");
      return;
    }

    try {
      // ── Krea path ──
      if (model.service === "krea") {
        const res = await base44.functions.invoke("generateKreaVideo", {
          prompt: videoPrompt,
          duration: Math.min(videoDuration, model.maxDuration ?? 10),
          ratio: kreaRatio,
          model: model.kreaModel ?? "kling-v1-5",
          ...(videoSourceImage ? { source_image_url: videoSourceImage } : {}),
        });
        if (res.data?.error) throw new Error(res.data.error);
        const taskId = res.data?.id || res.data?.job_id;
        if (!taskId) throw new Error("לא התקבל מזהה משימה מ-Krea");

        const kreaPrompt = videoPrompt;
        const kreaImage = videoSourceImage;
        let consecutiveErrors = 0;
        pollRef.current = setInterval(async () => {
          try {
            const check = await base44.functions.invoke("checkVideoTask", { taskId });
            consecutiveErrors = 0;
            const { status: s, videoUrl, progress, error: ce } = check.data;
            const p = normalizeProgress(progress, "krea");
            if (p != null) setVideoProgress(p);
            if (s === "SUCCEEDED" && videoUrl) {
              clearInterval(pollRef.current); pollRef.current = null;
              setGeneratingVideo(false); setVideoProgress(null);
              setVideoPrompt(""); setVideoSourceImage(""); setRetryFn(null);
              const permanentUrl = await saveToLibrary(videoUrl, "ai", kreaPrompt.slice(0, 60));
              onVideoReady(permanentUrl || videoUrl);
            } else if (s === "FAILED") {
              clearInterval(pollRef.current); pollRef.current = null;
              setGeneratingVideo(false); setVideoProgress(null);
              const errMsg = ce?.message || "לא ידוע";
              setVideoError(`הסרטון נכשל: ${errMsg}${errMsg.includes("INSUFFICIENT") ? " — בדוק את יתרת ה-Krea" : ""}`);
              setRetryFn(() => () => { setVideoError(""); setVideoPrompt(kreaPrompt); setVideoSourceImage(kreaImage); });
            }
          } catch (pollErr) {
            clearInterval(pollRef.current); pollRef.current = null;
            setGeneratingVideo(false); setVideoProgress(null);
            setVideoError(`שגיאה: ${pollErr.message}`);
            setRetryFn(() => () => { setVideoError(""); setVideoPrompt(kreaPrompt); setVideoSourceImage(kreaImage); });
          }
        }, 5000);
        return;
      }

      // ── Runway path ──
      const res = await base44.functions.invoke("generateRunwayVideo", {
        prompt: videoPrompt,
        duration: videoDuration,
        ratio: runwayRatio,
        ...(videoSourceImage ? { promptImageUrl: videoSourceImage } : {}),
        ...(client?.logo_url ? { logoUrl: client.logo_url } : {}),
      });
      const { id, taskId: rawId, status, error } = res.data;
      const taskId = rawId || id;

      if (error || status === "failed") {
        setGeneratingVideo(false);
        setVideoError(`שגיאה: ${typeof error === "string" ? error : error?.message || "נכשל"}`);
        return;
      }
      if (!taskId) { setGeneratingVideo(false); setVideoError("לא קיבלנו מזהה משימה"); return; }

      const runwayPrompt = videoPrompt;
      const runwayImage = videoSourceImage;
      let runwayErrors = 0;
      pollRef.current = setInterval(async () => {
        try {
          const check = await base44.functions.invoke("checkVideoTask", { taskId });
          runwayErrors = 0;
          const { status: s, videoUrl, progress, error: ce } = check.data;
          const p = normalizeProgress(progress, "runway");
          if (p != null) setVideoProgress(p);
          if (s === "SUCCEEDED" && videoUrl) {
            clearInterval(pollRef.current); pollRef.current = null;
            setGeneratingVideo(false); setVideoProgress(null);
            setVideoPrompt(""); setVideoSourceImage(""); setRetryFn(null);
            const permanentUrl = await saveToLibrary(videoUrl, "ai", runwayPrompt.slice(0, 60));
            onVideoReady(permanentUrl || videoUrl);
          } else if (s === "FAILED") {
            clearInterval(pollRef.current); pollRef.current = null;
            setGeneratingVideo(false); setVideoProgress(null);
            setVideoError(`הסרטון נכשל: ${ce?.message || "לא ידוע"}`);
            setRetryFn(() => () => { setVideoError(""); setVideoPrompt(runwayPrompt); setVideoSourceImage(runwayImage); });
          }
        } catch (pollErr) {
          clearInterval(pollRef.current); pollRef.current = null;
          setGeneratingVideo(false); setVideoProgress(null);
          setVideoError(`שגיאה: ${pollErr.message}`);
          setRetryFn(() => () => { setVideoError(""); setVideoPrompt(runwayPrompt); setVideoSourceImage(runwayImage); });
        }
        }, 5000);

    } catch (err) {
      setGeneratingVideo(false);
      const msg = err.response?.data?.error?.message || err.response?.data?.error || err.message;
      setVideoError(`שגיאה: ${msg}`);
    }
  };

  // ── Slideshow ───────────────────────────────────────────────────────────────
  const addSlideFile = async (file) => {
    if (slideImages.length >= 8) { setSlideError("מקסימום 8 תמונות"); return; }
    setUploadingSlide(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setSlideImages(prev => [...prev, { id: Date.now().toString(), url: file_url, label: file.name }]);
    } catch (e) {
      setSlideError("שגיאה בהעלאת תמונה: " + e.message);
    } finally {
      setUploadingSlide(false);
    }
  };

  const moveSlide = (idx, dir) => {
    setSlideImages(prev => {
      const arr = [...prev];
      const t = idx + dir;
      if (t < 0 || t >= arr.length) return arr;
      [arr[idx], arr[t]] = [arr[t], arr[idx]];
      return arr;
    });
  };

  const handleBuildSlideshow = async () => {
    if (slideImages.length < 2) { setSlideError("יש להוסיף לפחות 2 תמונות"); return; }
    if (!window.MediaRecorder) { setSlideError("הדפדפן אינו תומך ביצירת וידאו (נדרש Chrome)"); return; }
    setBuildingSlide(true);
    setSlideProgress(0);
    setSlideError("");
    try {
      const { w, h } = SLIDE_SIZES[slideSize];
      const blob = await buildSlideshow({
        slides: slideImages,
        transition: slideTransition,
        slideDuration,
        w, h,
        onProgress: p => setSlideProgress(p),
      });
      const file = new File([blob], "slideshow.webm", { type: blob.type });
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const label = `מצגת — ${slideImages.length} תמונות`;
      saveToLibrary(file_url, "slideshow", label);
      onVideoReady(file_url);
    } catch (e) {
      setSlideError("שגיאה ביצירת מצגת: " + e.message);
    } finally {
      setBuildingSlide(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="bg-blue-900/10 border border-blue-800/30 rounded-xl p-4 space-y-3">

      {/* Header row */}
      <div className="flex items-center justify-between">
        <p className={`text-xs ${a.text} font-medium flex items-center gap-1.5`}>
          <Clapperboard className="w-3.5 h-3.5" /> סרטון AI
        </p>
        {mainTab === "ai" && (() => {
            const m = getModel();
            if (!m) return null;
            return (
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1 ${
                m.service === "krea"
                  ? "bg-cyan-900/40 border border-cyan-700/40 text-cyan-400"
                  : "bg-purple-900/40 border border-purple-700/40 text-purple-400"
              }`}>
                <Zap className="w-3 h-3" />{m.label}
              </span>
            );
          })()}
      </div>

      {/* Main tabs */}
      <div className="flex gap-1 bg-gray-900/60 p-1 rounded-lg">
        {[
          { key: "ai",        label: "✨ סרטון AI" },
          { key: "slideshow", label: "🖼️ מצגת" },
          { key: "library",   label: `📁 הסרטונים שלי${savedVideos.length > 0 ? ` (${savedVideos.length})` : ""}` },
        ].map(t => (
          <button key={t.key} onClick={() => setMainTab(t.key)}
            className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors truncate border ${
              mainTab === t.key ? `${a.tab} text-white border-transparent` : "text-gray-400 hover:text-white border-gray-600 hover:border-gray-400"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════════ AI VIDEO TAB ════════════════ */}
      {mainTab === "ai" && (
        <div className="space-y-3">

          {/* ⚡ ONE-CLICK FAST VIDEO */}
          {client?.id && availableModels.some(m => m.service === "krea") && !generatingVideo && (
            <button
              onClick={handleOneClickVideo}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-4 py-3 rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-900/30">
              <Zap className="w-4 h-4" />
              ⚡ וידאו מהיר — AI מייצר הכל אוטומטי (5 שניות)
            </button>
          )}

          {/* Divider */}
          {client?.id && availableModels.some(m => m.service === "krea") && (
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-gray-700/60" />
              <span className="text-xs text-gray-600">או בנה בעצמך</span>
              <div className="flex-1 h-px bg-gray-700/60" />
            </div>
          )}

          {/* Sub-tabs: prompt / from image */}
          <div className="flex gap-1 bg-gray-900/40 p-1 rounded-lg w-fit">
            {[
              { key: "text",  label: "✍️ פרומפט" },
              { key: "image", label: "🖼️ מתמונה" },
            ].map(t => (
              <button key={t.key} onClick={() => setVideoTab(t.key)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  videoTab === t.key ? `${a.tab} text-white` : "text-gray-400 hover:text-white"
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Platform — always visible */}
          <div className="space-y-2">
            {!lockedPlatform && (
              <select value={videoPlatform} onChange={e => setVideoPlatform(e.target.value)}
                className={`w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none ${a.ring}`}>
                {platformOptions.map(p => (
                  <option key={p.key} value={p.key}>{p.label}</option>
                ))}
              </select>
            )}
          </div>

          {/* ── AI prompt generate button (always visible in text tab) ── */}
          {videoTab === "text" && (
            <button onClick={async () => {
              setLoadingRec(true);
              try {
                const res = await base44.functions.invoke("optimizeVideoPrompt", {
                  clientInfo: {
                    name: client?.name, industry: client?.industry, brand_voice: client?.brand_voice,
                    target_audience: client?.target_audience, brand_colors: client?.brand_colors || [],
                    logo_url: client?.logo_url, brand_profile_summary: client?.brand_profile_summary,
                  },
                  knowledge: knowledge || [],
                  videoGoal: "social_media_advertising",
                  style: videoStyle, platform: videoPlatform,
                });
                setVideoPrompt(res.data.recommendedPrompt || "");
              } catch { setVideoError("לא הצליח לייצור פרומפט"); }
              finally { setLoadingRec(false); }
            }} disabled={loadingRec || !client?.id}
              className={`w-full flex items-center justify-center gap-1.5 ${a.bg} ${a.hover} disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors`}>
              {loadingRec ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {loadingRec ? "מייצר פרומפט..." : "✨ צור פרומפט AI"}
            </button>
          )}

          {/* ── Image tab ── */}
          {videoTab === "image" && (
            <div className={`${a.pane} border rounded-lg px-3 py-3 space-y-3`}>
              <p className="text-xs text-gray-400">תמונת מקור להנפשה (image-to-video):</p>
              {/* Mode toggle */}
              <div className="flex gap-1 bg-gray-900/60 p-1 rounded-lg w-fit">
                {[{ key: "upload", label: "📤 העלה" }, { key: "url", label: "🔗 לינק" }].map(m => (
                  <button key={m.key} onClick={() => setImageMode(m.key)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      imageMode === m.key ? `${a.bg} text-white` : "text-gray-400 hover:text-white"
                    }`}>
                    {m.label}
                  </button>
                ))}
              </div>

              {imageMode === "upload" && (
                <>
                  <label className={`flex items-center justify-center gap-2 border-2 border-dashed ${a.border} rounded-xl p-4 cursor-pointer hover:bg-gray-800/40 transition-colors`}>
                    <Upload className={`w-4 h-4 ${a.text}`} />
                    <span className="text-xs text-gray-400">{uploadedFile ? uploadedFile.name : "לחץ לבחירת תמונה"}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => setUploadedFile(e.target.files?.[0] || null)} />
                  </label>
                  {uploadedFile && !videoSourceImage && (
                    <button onClick={async () => {
                      setUploadingImage(true);
                      try {
                        const res = await base44.integrations.Core.UploadFile({ file: uploadedFile });
                        setVideoSourceImage(res.file_url); setUploadedFile(null);
                      } catch (e) { setVideoError("שגיאה: " + e.message); }
                      finally { setUploadingImage(false); }
                    }} disabled={uploadingImage}
                      className={`w-full flex items-center justify-center gap-1.5 ${a.bg} ${a.hover} disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors`}>
                      {uploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      {uploadingImage ? "מעלה..." : "העלה תמונה"}
                    </button>
                  )}
                </>
              )}

              {imageMode === "url" && (
                <div className="flex gap-2">
                  <input type="url" value={imageUrl} onChange={e => setImageUrl(e.target.value)}
                    placeholder="https://..." className={`flex-1 bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none ${a.ring}`} />
                  <button onClick={() => setVideoSourceImage(imageUrl)} disabled={!imageUrl.trim()}
                    className={`px-3 py-2 ${a.bg} ${a.hover} disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors`}>
                    בחר
                  </button>
                </div>
              )}

              {videoSourceImage && (
                <div className="relative">
                  <img src={videoSourceImage} alt="" className="w-full h-24 object-cover rounded-lg bg-gray-900" />
                  <button onClick={() => { setVideoSourceImage(""); setImageUrl(""); setUploadedFile(null); }}
                    className="absolute top-1 right-1 bg-red-600/90 hover:bg-red-600 text-white rounded-full p-1 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                  <span className="absolute bottom-1.5 right-1.5 text-xs bg-black/70 text-emerald-400 px-2 py-0.5 rounded font-medium">
                    ✓ תמונת מקור
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Duration slider */}
          {(() => {
            const model = getModel();
            if (!model) return null;
            const maxD = model.maxDuration ?? 10;
            const dur = Math.min(Math.max(videoDuration, 5), maxD);
            if (dur !== videoDuration) setVideoDuration(dur);
            return (
              <div className="flex items-center gap-3">
                <p className="text-xs text-gray-400 shrink-0">משך:</p>
                <input type="range" min="5" max={maxD} step="1" value={dur}
                  onChange={e => setVideoDuration(+e.target.value)} className="flex-1 accent-blue-600" />
                <span className="text-xs font-medium text-white bg-gray-800 px-2 py-1 rounded shrink-0">{dur}s</span>
              </div>
            );
          })()}

          {/* Prompt textarea */}
          <textarea
            value={videoPrompt}
            onChange={e => setVideoPrompt(e.target.value)}
            placeholder="תאר את הסרטון שתרצה לייצר..."
            rows={2}
            className={`w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none resize-none ${a.ring}`}
            disabled={generatingVideo || loadingRec}
          />

          {/* Generate button */}
          <button onClick={handleGenerate}
            disabled={generatingVideo || loadingRec || !videoPrompt.trim()}
            className={`w-full flex items-center justify-center gap-2 ${a.bg} ${a.hover} disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors`}>
            {generatingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
            {generatingVideo ? "יוצר סרטון..." : "צור סרטון"}
          </button>

          {/* Progress bar */}
          {generatingVideo && (
            <div className={`${a.pane} border rounded-lg p-3 space-y-2`}>
              <div className="flex items-center gap-3">
                <Loader2 className={`w-4 h-4 ${a.text} animate-spin shrink-0`} />
                <div className="flex-1">
                  <p className={`text-xs ${a.text} font-medium`}>
                    {videoProgress === "pending" && !videoPrompt ? "בונה פרומפט AI..." : `מייצר וידאו עם ${getModel()?.label || "AI"}...`}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{getETA(getModel())} · אל תסגור את החלון</p>
                </div>
              </div>
              <div className="space-y-1">
                <div className="w-full bg-gray-700 rounded-full h-1.5">
                  <div className={`${a.bg} h-1.5 rounded-full transition-all duration-500`}
                    style={{ width: typeof videoProgress === "number" ? `${Math.round(videoProgress * 100)}%` : "8%" }} />
                </div>
                <p className="text-xs text-gray-500">
                  {typeof videoProgress === "number" ? `${Math.round(videoProgress * 100)}%` : "מעבד..."}
                </p>
              </div>
            </div>
          )}

          {/* Error */}
          {videoError && (
            <div className="flex items-start gap-2 bg-red-900/20 border border-red-700/40 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-red-300 flex-1">{videoError}</p>
              <div className="flex items-center gap-1.5 shrink-0">
                {retryFn && (
                  <button onClick={() => { retryFn(); setRetryFn(null); }}
                    className={`text-xs px-2 py-1 ${a.bg} text-white rounded-md font-medium hover:opacity-90 transition-opacity`}>
                    נסה שוב
                  </button>
                )}
                <button onClick={() => { setVideoError(""); setRetryFn(null); }} className="text-gray-600 hover:text-gray-400">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════ SLIDESHOW TAB ════════════════ */}
      {mainTab === "slideshow" && (
        <SlideshowTab
          slideImages={slideImages} setSlideImages={setSlideImages}
          slideTransition={slideTransition} setSlideTransition={setSlideTransition}
          slideDuration={slideDuration} setSlideDuration={setSlideDuration}
          slideSize={slideSize} setSlideSize={setSlideSize}
          buildingSlide={buildingSlide}
          uploadingSlide={uploadingSlide}
          slideProgress={slideProgress}
          slideError={slideError} setSlideError={setSlideError}
          addSlideFile={addSlideFile}
          moveSlide={moveSlide}
          handleBuildSlideshow={handleBuildSlideshow}
          a={a}
        />
      )}

      {/* ════════════════ LIBRARY TAB ════════════════ */}
      {mainTab === "library" && (
        <LibraryTab
          savedVideos={savedVideos} setSavedVideos={setSavedVideos}
          onVideoReady={onVideoReady}
          removeFromLibrary={removeFromLibrary}
          loadLibrary={loadLibrary}
          client={client}
          a={a}
        />
      )}
    </div>
  );
}