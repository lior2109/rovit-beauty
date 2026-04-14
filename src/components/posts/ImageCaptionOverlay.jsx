import { useState, useEffect, useRef, useCallback } from "react";
import { X, Check, Loader2, AlertCircle, Type } from "lucide-react";

// ─── Layout presets ───────────────────────────────────────────────────────────

const PRESETS = [
  {
    id: "bottom_gradient",
    label: "גרדיאנט תחתון",
    desc: "מתאים לתמונות נוף ומוצרים",
    render(ctx, W, H, text, fontSize, color) {
      const gradH = Math.min(H * 0.48, 320);
      const grad = ctx.createLinearGradient(0, H - gradH, 0, H);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.55, "rgba(0,0,0,0.68)");
      grad.addColorStop(1, "rgba(0,0,0,0.92)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, H - gradH, W, gradH);
      drawText(ctx, text, W / 2, H - fontSize - 28, fontSize, "#fff", W * 0.9);
    },
  },
  {
    id: "bottom_band",
    label: "פס מחיר / מבצע",
    desc: "בולט למחירים וקמפיינים",
    render(ctx, W, H, text, fontSize, color) {
      const bandH = Math.max(fontSize + 44, 84);
      ctx.fillStyle = color;
      ctx.fillRect(0, H - bandH, W, bandH);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(0, H - bandH, W, 3);
      drawText(ctx, text, W / 2, H - bandH / 2 + 2, fontSize, "#fff", W * 0.9);
    },
  },
  {
    id: "center_box",
    label: "תיבה מרכזית",
    desc: "כיתוב בולט באמצע",
    render(ctx, W, H, text, fontSize, color) {
      const pad = 30;
      const boxW = Math.min(W * 0.88, 720);
      const boxH = fontSize + pad * 2;
      const boxX = (W - boxW) / 2;
      const boxY = (H - boxH) / 2;
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(boxX, boxY, boxW, boxH, 14);
      else ctx.rect(boxX, boxY, boxW, boxH);
      ctx.fill();
      // Accent stripe on right (RTL side)
      ctx.fillStyle = color;
      const sw = 7;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(boxX + boxW - sw, boxY, sw, boxH, [0, 14, 14, 0]);
      else ctx.rect(boxX + boxW - sw, boxY, sw, boxH);
      ctx.fill();
      drawText(ctx, text, W / 2, H / 2, fontSize, "#fff", boxW - 30);
    },
  },
  {
    id: "top_banner",
    label: "כרזת כותרת עליונה",
    desc: "כותרת בולטת בחלק העליון",
    render(ctx, W, H, text, fontSize, color) {
      const bandH = Math.max(fontSize + 38, 80);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W, bandH);
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(0, bandH - 3, W, 3);
      drawText(ctx, text, W / 2, bandH / 2 + 2, fontSize, "#fff", W * 0.9);
    },
  },
  {
    id: "diagonal_badge",
    label: "באנר אלכסוני",
    desc: "בולט ותשומת לב",
    render(ctx, W, H, text, fontSize, color) {
      // Angled stripe at top-left corner
      ctx.save();
      ctx.translate(W * 0.15, H * 0.12);
      ctx.rotate(-0.42);
      const bW = W * 0.7;
      const bH = fontSize + 28;
      ctx.fillStyle = color;
      ctx.fillRect(-bW / 2, -bH / 2, bW, bH);
      ctx.restore();
      ctx.save();
      ctx.translate(W * 0.15, H * 0.12);
      ctx.rotate(-0.42);
      drawText(ctx, text, 0, 4, fontSize * 0.9, "#fff", bW - 20);
      ctx.restore();
    },
  },
];

const ACCENT_COLORS = [
  { label: "אדום", hex: "#c0392b" },
  { label: "כחול כהה", hex: "#1a3a6b" },
  { label: "ירוק", hex: "#1a7a4a" },
  { label: "כתום", hex: "#e85d04" },
  { label: "סגול", hex: "#5b21b6" },
  { label: "שחור", hex: "#111111" },
  { label: "טיל", hex: "#0369a1" },
  { label: "חום", hex: "#78350f" },
];

// ─── Canvas helpers ───────────────────────────────────────────────────────────

function ensureHebrewFont() {
  if (!document.getElementById("heb-font-rubik")) {
    const link = document.createElement("link");
    link.id = "heb-font-rubik";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Rubik:wght@700;900&display=swap";
    document.head.appendChild(link);
  }
}

function drawText(ctx, text, x, y, size, color, maxW) {
  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${size}px Rubik, Arial, sans-serif`;
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, maxW);
  ctx.restore();
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ImageCaptionOverlay({ imageUrl, initialText = "", onApply, onClose }) {
  const canvasRef = useRef(null);
  const [text, setText] = useState(initialText);
  const [presetId, setPresetId] = useState("bottom_gradient");
  const [fontSize, setFontSize] = useState(52);
  const [accentColor, setAccentColor] = useState("#c0392b");
  const [imgEl, setImgEl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [corsError, setCorsError] = useState(false);

  // Load font + image
  useEffect(() => {
    ensureHebrewFont();
    const tryLoad = (withCors) => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        if (withCors) img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        // Cache-bust to help with CORS preflight
        img.src = withCors ? imageUrl + (imageUrl.includes("?") ? "&" : "?") + "_cb=" + Date.now() : imageUrl;
      });
    };

    tryLoad(true)
      .then((img) => { setImgEl(img); setLoading(false); })
      .catch(() => tryLoad(false)
        .then((img) => { setImgEl(img); setLoading(false); setCorsError(true); })
        .catch(() => setLoading(false))
      );
  }, [imageUrl]);

  const draw = useCallback(async () => {
    if (!canvasRef.current || !imgEl) return;
    // Wait for font
    await document.fonts.ready;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const W = imgEl.naturalWidth || 1080;
    const H = imgEl.naturalHeight || 1080;
    canvas.width = W;
    canvas.height = H;
    ctx.drawImage(imgEl, 0, 0, W, H);
    if (text.trim()) {
      const preset = PRESETS.find((p) => p.id === presetId);
      preset?.render(ctx, W, H, text.trim(), fontSize, accentColor);
    }
  }, [imgEl, text, presetId, fontSize, accentColor]);

  useEffect(() => { if (!loading) draw(); }, [loading, draw]);

  const handleApply = async () => {
    await draw();
    if (corsError || !canvasRef.current) {
      // fallback: pass original URL
      onApply(imageUrl, text);
      return;
    }
    try {
      const dataUrl = canvasRef.current.toDataURL("image/jpeg", 0.93);
      onApply(dataUrl, text);
    } catch {
      // tainted canvas
      onApply(imageUrl, text);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[96vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Type className="w-4 h-4 text-violet-400" />
            <div>
              <h2 className="text-white font-bold text-base">עורך כיתוב עברי</h2>
              <p className="text-xs text-gray-400">כיתוב מקצועי עם פונט עברי על גבי התמונה</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Canvas preview */}
          <div className="bg-black rounded-xl overflow-hidden flex items-center justify-center min-h-40">
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-12 text-gray-500">
                <Loader2 className="w-7 h-7 animate-spin text-violet-400" />
                <span className="text-xs">טוען תמונה...</span>
              </div>
            ) : !imgEl ? (
              <div className="py-12 text-gray-500 text-sm">לא ניתן לטעון את התמונה</div>
            ) : (
              <canvas
                ref={canvasRef}
                className="w-full rounded-xl"
                style={{ maxHeight: "400px", objectFit: "contain" }}
              />
            )}
          </div>

          {corsError && (
            <div className="flex items-start gap-2 bg-amber-900/20 border border-amber-700/30 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-300 leading-relaxed">
                הכיתוב יוצג בתצוגה מקדימה. ייתכן שלא ניתן לייצא תמונה משולבת מסיבות טכניות — הכיתוב יישמר כטקסט נפרד.
              </p>
            </div>
          )}

          {/* Text input */}
          <div dir="rtl">
            <label className="text-xs text-gray-400 mb-1.5 block font-medium">
              טקסט הכיתוב
            </label>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="לדוגמה: פיצה משפחתית 1+1 🍕  |  מבצע השנה  |  50% הנחה"
              dir="rtl"
              autoFocus
              className="w-full bg-[#141b2b] border border-white/5 text-white rounded-xl px-4 py-3 text-lg font-bold focus:outline-none focus:border-violet-500"
              style={{ fontFamily: "'Rubik', Arial, sans-serif" }}
            />
          </div>

          {/* Layout presets */}
          <div dir="rtl">
            <label className="text-xs text-gray-400 mb-2 block font-medium">סגנון פריסה</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPresetId(p.id)}
                  className={`px-3 py-2.5 rounded-xl border text-right transition-all ${
                    presetId === p.id
                      ? "border-violet-500 bg-violet-900/30 text-violet-200"
                      : "border-gray-700 text-gray-400 hover:border-gray-600 hover:text-white"
                  }`}
                >
                  <p className="text-xs font-bold">{p.label}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Color + font size */}
          <div className="grid grid-cols-2 gap-5" dir="rtl">
            <div>
              <label className="text-xs text-gray-400 mb-2 block font-medium">צבע מבטא</label>
              <div className="flex flex-wrap gap-2">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => setAccentColor(c.hex)}
                    title={c.label}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      accentColor === c.hex ? "border-white scale-110 shadow-lg" : "border-transparent hover:border-gray-500"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-2 block font-medium">
                גודל טקסט: <span className="text-violet-400 font-bold">{fontSize}px</span>
              </label>
              <input
                type="range" min="24" max="100" step="4"
                value={fontSize}
                onChange={(e) => setFontSize(+e.target.value)}
                className="w-full accent-violet-500"
              />
              <div className="flex justify-between text-[10px] text-gray-600 mt-1">
                <span>קטן</span><span>גדול</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1 border-t border-gray-800">
            <button
              onClick={handleApply}
              disabled={!text.trim() || !imgEl}
              className="flex-1 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white py-3 rounded-xl font-bold transition-colors text-sm"
            >
              <Check className="w-4 h-4" /> החל כיתוב לתמונה
            </button>
            <button
              onClick={onClose}
              className="px-5 py-3 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 transition-colors text-sm"
            >
              ביטול
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
