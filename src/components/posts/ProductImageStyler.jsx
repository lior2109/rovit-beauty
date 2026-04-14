import { useState, useEffect, useRef, useCallback } from "react";
import { X, Check, Loader2, AlertCircle, Sparkles, ZoomIn, ZoomOut, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";

// ─── Background presets ───────────────────────────────────────────────────────

const BG_PRESETS = [
  {
    id: "violet_gradient",
    label: "טכנולוגיה",
    emoji: "💜",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(0.5, "#4f46e5");
      g.addColorStop(1, "#7c3aed");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // Subtle circle glow
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.55);
      rg.addColorStop(0, "rgba(165,130,255,0.22)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "dark_luxury",
    label: "יוקרה",
    emoji: "🖤",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#0f0f0f");
      g.addColorStop(1, "#1c1c2e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.3, 0, W * 0.5, H * 0.3, W * 0.7);
      rg.addColorStop(0, "rgba(200,160,80,0.12)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "warm_cream",
    label: "נקי פרמיום",
    emoji: "🤍",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#faf7f2");
      g.addColorStop(1, "#f0e9dc");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, W * 0.6);
      rg.addColorStop(0, "rgba(255,255,255,0.6)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "neon_dark",
    label: "גיימינג",
    emoji: "🎮",
    render: (ctx, W, H) => {
      ctx.fillStyle = "#050510";
      ctx.fillRect(0, 0, W, H);
      // Cyan neon glow left
      const rg1 = ctx.createRadialGradient(W * 0.1, H * 0.5, 0, W * 0.1, H * 0.5, W * 0.6);
      rg1.addColorStop(0, "rgba(0,255,200,0.2)");
      rg1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg1;
      ctx.fillRect(0, 0, W, H);
      // Magenta neon glow right
      const rg2 = ctx.createRadialGradient(W * 0.9, H * 0.5, 0, W * 0.9, H * 0.5, W * 0.6);
      rg2.addColorStop(0, "rgba(255,0,200,0.2)");
      rg2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg2;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "sky_minimal",
    label: "מינימל",
    emoji: "☁️",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#e0f2fe");
      g.addColorStop(1, "#bae6fd");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.2, 0, W * 0.5, H * 0.2, W * 0.5);
      rg.addColorStop(0, "rgba(255,255,255,0.8)");
      rg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "bold_red",
    label: "מבצע",
    emoji: "🔴",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#7f1d1d");
      g.addColorStop(0.5, "#dc2626");
      g.addColorStop(1, "#991b1b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.55);
      rg.addColorStop(0, "rgba(255,100,100,0.18)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "forest_green",
    label: "טבע / אקו",
    emoji: "🌿",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#14532d");
      g.addColorStop(1, "#166534");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, W * 0.6);
      rg.addColorStop(0, "rgba(134,239,172,0.15)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "rose_gold",
    label: "יופי / קוסמטיקה",
    emoji: "🌸",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#fdf2f8");
      g.addColorStop(0.5, "#fce7f3");
      g.addColorStop(1, "#fbcfe8");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.5);
      rg.addColorStop(0, "rgba(255,255,255,0.7)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: "ocean_deep",
    label: "ספורט / ים",
    emoji: "🌊",
    render: (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#0c4a6e");
      g.addColorStop(0.6, "#0369a1");
      g.addColorStop(1, "#0284c7");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const rg = ctx.createRadialGradient(W * 0.5, H * 0.3, 0, W * 0.5, H * 0.3, W * 0.6);
      rg.addColorStop(0, "rgba(56,189,248,0.2)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    },
  },
];

// ─── Canvas size presets ──────────────────────────────────────────────────────

const SIZE_PRESETS = [
  { id: "square", label: "1:1 פיד", w: 1080, h: 1080 },
  { id: "story",  label: "9:16 סטורי", w: 1080, h: 1920 },
  { id: "landscape", label: "16:9 רוחבי", w: 1920, h: 1080 },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function ProductImageStyler({ imageUrl, onApply, onClose }) {
  const canvasRef = useRef(null);
  const [step, setStep] = useState("removing"); // "removing" | "styling"
  const [error, setError] = useState(null);
  const [transparentPng, setTransparentPng] = useState(null); // base64 data URL
  const [bgId, setBgId] = useState("violet_gradient");
  const [sizeId, setSizeId] = useState("square");
  const [productScale, setProductScale] = useState(75); // % of canvas
  const [productEl, setProductEl] = useState(null);
  const [exporting, setExporting] = useState(false);

  // ── Step 1: remove background ──────────────────────────────────────────────
  useEffect(() => {
    if (!imageUrl) return;
    removeBackground();
  }, [imageUrl]);

  async function removeBackground() {
    setStep("removing");
    setError(null);
    try {
      const result = await base44.functions.removeBackground({
        image_url: imageUrl,
      });
      if (result.error) throw new Error(result.error);
      setTransparentPng(result.url);
      setStep("styling");
    } catch (e) {
      setError(e.message);
      setStep("styling");
    }
  }

  // ── Load product image element when transparent PNG ready ─────────────────
  useEffect(() => {
    if (!transparentPng) return;
    const img = new Image();
    img.onload = () => setProductEl(img);
    img.onerror = () => {
      // fallback to original
      const fallback = new Image();
      fallback.crossOrigin = "anonymous";
      fallback.onload = () => setProductEl(fallback);
      fallback.src = imageUrl;
    };
    img.src = transparentPng;
  }, [transparentPng]);

  // ── Draw canvas ────────────────────────────────────────────────────────────
  const draw = useCallback(() => {
    if (!canvasRef.current || !productEl) return;
    const size = SIZE_PRESETS.find(s => s.id === sizeId) || SIZE_PRESETS[0];
    const W = size.w;
    const H = size.h;
    const canvas = canvasRef.current;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Draw background
    const preset = BG_PRESETS.find(b => b.id === bgId) || BG_PRESETS[0];
    preset.render(ctx, W, H);

    // Draw product centered
    const scale = productScale / 100;
    const maxProdW = W * scale;
    const maxProdH = H * scale;
    const ratio = Math.min(maxProdW / productEl.naturalWidth, maxProdH / productEl.naturalHeight);
    const pw = productEl.naturalWidth * ratio;
    const ph = productEl.naturalHeight * ratio;
    const px = (W - pw) / 2;
    const py = (H - ph) / 2;

    // Drop shadow
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = Math.round(W * 0.025);
    ctx.shadowOffsetY = Math.round(H * 0.015);
    ctx.drawImage(productEl, px, py, pw, ph);
    ctx.restore();
  }, [productEl, bgId, sizeId, productScale]);

  useEffect(() => {
    if (step === "styling") draw();
  }, [step, draw]);

  // ── Export ─────────────────────────────────────────────────────────────────
  async function handleApply() {
    setExporting(true);
    try {
      draw();
      const dataUrl = canvasRef.current.toDataURL("image/jpeg", 0.94);
      // Upload to base44 for a proper URL
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], "product-styled.jpg", { type: "image/jpeg" });
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      onApply(file_url);
    } catch (e) {
      // fallback: pass data URL directly
      draw();
      onApply(canvasRef.current.toDataURL("image/jpeg", 0.94));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[96vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <div>
              <h2 className="text-white font-bold text-base">עיצוב תמונת מוצר</h2>
              <p className="text-xs text-gray-400">הסרת רקע + רקע מקצועי מותאם לסטורי</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">

          {/* Step: Removing background */}
          {step === "removing" && (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <Loader2 className="w-10 h-10 text-violet-400 animate-spin" />
              <p className="text-white font-medium">מסיר רקע עם AI...</p>
              <p className="text-xs text-gray-500">Stability AI מזהה את המוצר ומחזיר תמונה שקופה</p>
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div className="flex items-start gap-2 bg-amber-900/20 border border-amber-700/30 rounded-xl px-3 py-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-amber-300 font-medium">הסרת הרקע נכשלה — מציג עם תמונה מקורית</p>
                <p className="text-xs text-amber-400/70 mt-0.5">{error}</p>
                <button
                  onClick={removeBackground}
                  className="mt-1 flex items-center gap-1 text-xs text-amber-400 hover:text-amber-200 underline"
                >
                  <RefreshCw className="w-3 h-3" /> נסה שוב
                </button>
              </div>
            </div>
          )}

          {/* Styling step */}
          {step === "styling" && (
            <>
              {/* Canvas preview */}
              <div className="bg-gray-900 rounded-xl overflow-hidden flex items-center justify-center min-h-48 border border-gray-800">
                {!productEl ? (
                  <div className="flex flex-col items-center gap-2 py-12 text-gray-500">
                    <Loader2 className="w-7 h-7 animate-spin text-violet-400" />
                    <span className="text-xs">טוען תמונה...</span>
                  </div>
                ) : (
                  <canvas
                    ref={canvasRef}
                    className="rounded-xl"
                    style={{ maxWidth: "100%", maxHeight: "360px", objectFit: "contain" }}
                  />
                )}
              </div>

              {/* Size selector */}
              <div dir="rtl">
                <label className="text-xs text-gray-400 mb-2 block font-medium">גודל / יחס תצוגה</label>
                <div className="flex gap-2">
                  {SIZE_PRESETS.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setSizeId(s.id)}
                      className={`flex-1 py-2 rounded-xl border text-xs font-medium transition-all ${
                        sizeId === s.id
                          ? "border-violet-500 bg-violet-900/30 text-violet-200"
                          : "border-gray-700 text-gray-400 hover:border-gray-600 hover:text-white"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background picker */}
              <div dir="rtl">
                <label className="text-xs text-gray-400 mb-2 block font-medium">סגנון רקע</label>
                <div className="grid grid-cols-3 gap-2">
                  {BG_PRESETS.map(bg => (
                    <button
                      key={bg.id}
                      onClick={() => setBgId(bg.id)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-right transition-all ${
                        bgId === bg.id
                          ? "border-violet-500 bg-violet-900/30 text-violet-200"
                          : "border-gray-700 text-gray-400 hover:border-gray-600 hover:text-white"
                      }`}
                    >
                      <span className="text-lg">{bg.emoji}</span>
                      <span className="text-xs font-medium">{bg.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scale slider */}
              <div dir="rtl">
                <label className="text-xs text-gray-400 mb-2 block font-medium">
                  גודל המוצר: <span className="text-violet-400 font-bold">{productScale}%</span>
                </label>
                <div className="flex items-center gap-3">
                  <ZoomOut className="w-4 h-4 text-gray-500" />
                  <input
                    type="range" min="30" max="95" step="5"
                    value={productScale}
                    onChange={e => setProductScale(+e.target.value)}
                    className="flex-1 accent-violet-500"
                  />
                  <ZoomIn className="w-4 h-4 text-gray-500" />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1 border-t border-gray-800">
                <button
                  onClick={handleApply}
                  disabled={!productEl || exporting}
                  className="flex-1 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white py-3 rounded-xl font-bold transition-colors text-sm"
                >
                  {exporting
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> מעבד...</>
                    : <><Check className="w-4 h-4" /> השתמש בתמונה</>
                  }
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 transition-colors text-sm"
                >
                  ביטול
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
