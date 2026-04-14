import { useState, useRef, useEffect, useCallback } from "react";
import { X, Download, ChevronLeft, ChevronRight } from "lucide-react";

const RATIOS = [
  { id: "1:1",  label: "ריבוע",  w: 1080, h: 1080 },
  { id: "4:5",  label: "פיד",    w: 1080, h: 1350 },
  { id: "9:16", label: "סטורי",  w: 1080, h: 1920 },
];

const TEMPLATES = [
  { id: "hook",        label: "🔥 כותרת ענקית",  desc: "כותרת בולטת עם גרדיאנט תחתון" },
  { id: "price_badge", label: "💰 תג מחיר",       desc: "מחיר בולט עם קו מחיקה" },
  { id: "testimonial", label: "⭐ המלצה",          desc: "ציטוט לקוח עם כרטיס לבן" },
  { id: "benefit",     label: "✅ יתרונות",        desc: "רשימת יתרונות עם וי צבעוני" },
];

const ACCENT_PRESETS = [
  "#FF3B30", "#FF6B00", "#FFD700", "#34C759",
  "#007AFF", "#AF52DE", "#FF2D55", "#1C1C1E",
];

// ─── Helpers ────────────────────────────────────────────────────────────────

function wrapText(ctx, text, maxW) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function drawButton(ctx, x, y, bw, bh, text, bg, textColor) {
  const r = bh / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 14;
  roundRect(ctx, x, y, bw, bh, r);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  const fs = Math.min(bh * 0.44, 24);
  ctx.font = `700 ${fs}px Arial, sans-serif`;
  ctx.fillStyle = textColor;
  ctx.fillText(text, x + bw / 2, y + bh / 2 + fs * 0.36);
  ctx.restore();
}

function drawStars(ctx, x, y, size, count, color) {
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(x + i * (size * 1.3), y);
    ctx.beginPath();
    for (let j = 0; j < 10; j++) {
      const angle = (j * Math.PI) / 5 - Math.PI / 2;
      const r = j % 2 === 0 ? size / 2 : size / 4;
      if (j === 0) ctx.moveTo(r * Math.cos(angle), r * Math.sin(angle));
      else ctx.lineTo(r * Math.cos(angle), r * Math.sin(angle));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ─── Canvas Renderer ────────────────────────────────────────────────────────

function renderCanvas(canvas, { loadedImage, template, headline, subtext, price, originalPrice, cta, accentColor, ratio, logoImage }) {
  const ctx = canvas.getContext("2d");
  const { w, h } = ratio;
  canvas.width = w;
  canvas.height = h;

  // Background
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, w, h);

  // Draw image (cover)
  if (loadedImage) {
    const ir = loadedImage.width / loadedImage.height;
    const cr = w / h;
    let dw, dh, dx, dy;
    if (ir > cr) { dh = h; dw = h * ir; dx = (w - dw) / 2; dy = 0; }
    else         { dw = w; dh = w / ir; dx = 0; dy = (h - dh) / 2; }
    ctx.drawImage(loadedImage, dx, dy, dw, dh);
  }

  // Dispatch template
  if (template === "hook")        renderHook(ctx, w, h, { headline, subtext, price, cta, accentColor });
  else if (template === "price_badge") renderPriceBadge(ctx, w, h, { headline, subtext, price, originalPrice, cta, accentColor });
  else if (template === "testimonial") renderTestimonial(ctx, w, h, { headline, subtext, cta, accentColor });
  else if (template === "benefit")     renderBenefit(ctx, w, h, { headline, subtext, price, originalPrice, cta, accentColor });

  // Logo watermark
  if (logoImage) {
    const logoSize = Math.min(w * 0.12, 90);
    const pad = w * 0.035;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(logoImage, pad, pad, logoSize, logoSize);
    ctx.restore();
  }
}

// ── Template: Hook ──────────────────────────────────────────────────────────
function renderHook(ctx, w, h, { headline, subtext, price, cta, accentColor }) {
  // Bottom gradient
  const g = ctx.createLinearGradient(0, h * 0.35, 0, h);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.55, "rgba(0,0,0,0.72)");
  g.addColorStop(1, "rgba(0,0,0,0.93)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const hasCta = cta?.trim();
  const hasPrice = price?.trim();
  const ctaH = h * 0.072;
  const ctaW = Math.min(w * 0.52, 300);
  const bottomPad = h * 0.045;

  let cursorY = h - bottomPad;

  // CTA
  if (hasCta) {
    drawButton(ctx, w * 0.06, cursorY - ctaH, ctaW, ctaH, cta, accentColor, "#fff");
    cursorY -= ctaH + h * 0.03;
  }

  // Price inline
  if (hasPrice) {
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    const pfs = Math.min(w * 0.07, 56);
    ctx.font = `900 ${pfs}px Arial, sans-serif`;
    ctx.fillStyle = accentColor;
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 6;
    ctx.fillText(price, w * 0.94, cursorY);
    ctx.restore();
    cursorY -= Math.min(w * 0.07, 56) * 1.4;
  }

  // Subtext
  if (subtext?.trim()) {
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    const sfs = Math.min(w * 0.038, 28);
    ctx.font = `400 ${sfs}px Arial, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillText(subtext, w * 0.94, cursorY);
    ctx.restore();
    cursorY -= sfs * 1.5;
  }

  // Headline (main)
  if (headline?.trim()) {
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    const hfs = Math.min(w * 0.085, 72);
    ctx.font = `900 ${hfs}px Arial, sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 10;
    const lines = wrapText(ctx, headline, w * 0.88);
    const lineH = hfs * 1.28;
    for (let i = lines.length - 1; i >= 0; i--) {
      ctx.fillText(lines[i], w * 0.94, cursorY);
      cursorY -= lineH;
    }
    ctx.restore();
  }
}

// ── Template: Price Badge ────────────────────────────────────────────────────
function renderPriceBadge(ctx, w, h, { headline, subtext, price, originalPrice, cta, accentColor }) {
  // Top + bottom gradient
  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.45);
  tg.addColorStop(0, "rgba(0,0,0,0.55)");
  tg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, w, h);
  const bg2 = ctx.createLinearGradient(0, h * 0.55, 0, h);
  bg2.addColorStop(0, "rgba(0,0,0,0)");
  bg2.addColorStop(1, "rgba(0,0,0,0.88)");
  ctx.fillStyle = bg2;
  ctx.fillRect(0, 0, w, h);

  // Price badge circle (top-right)
  if (price?.trim()) {
    const bs = Math.min(w * 0.3, 220);
    const cx = w - bs * 0.55 - w * 0.04;
    const cy = bs * 0.55 + h * 0.04;

    // Shadow + circle
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, bs / 2, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.restore();

    // Inner ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, bs / 2 - 5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Price text
    ctx.save();
    ctx.textAlign = "center";
    const pfs = bs * 0.3;
    ctx.font = `900 ${pfs}px Arial, sans-serif`;
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 4;
    ctx.fillText(price, cx, cy + pfs * 0.12);

    // Original price with strikethrough
    if (originalPrice?.trim()) {
      const ofs = bs * 0.15;
      ctx.font = `400 ${ofs}px Arial, sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      const origY = cy - pfs * 0.52;
      ctx.fillText(originalPrice, cx, origY);
      const tw = ctx.measureText(originalPrice).width;
      ctx.strokeStyle = "rgba(255,255,255,0.72)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - tw / 2, origY - ofs * 0.38);
      ctx.lineTo(cx + tw / 2, origY - ofs * 0.38);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Bottom content
  let cursorY = h - h * 0.04;
  const ctaH = h * 0.07;
  if (cta?.trim()) {
    drawButton(ctx, w * 0.06, cursorY - ctaH, Math.min(w * 0.5, 280), ctaH, cta, accentColor, "#fff");
    cursorY -= ctaH + h * 0.025;
  }
  if (subtext?.trim()) {
    ctx.save();
    ctx.direction = "rtl"; ctx.textAlign = "right";
    const sfs = Math.min(w * 0.035, 24);
    ctx.font = `400 ${sfs}px Arial, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.fillText(subtext, w * 0.94, cursorY);
    ctx.restore();
    cursorY -= sfs * 1.5;
  }
  if (headline?.trim()) {
    ctx.save();
    ctx.direction = "rtl"; ctx.textAlign = "right";
    const hfs = Math.min(w * 0.082, 68);
    ctx.font = `900 ${hfs}px Arial, sans-serif`;
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 10;
    const lines = wrapText(ctx, headline, w * 0.88);
    const lh = hfs * 1.28;
    for (let i = lines.length - 1; i >= 0; i--) {
      ctx.fillText(lines[i], w * 0.94, cursorY);
      cursorY -= lh;
    }
    ctx.restore();
  }
}

// ── Template: Testimonial ────────────────────────────────────────────────────
function renderTestimonial(ctx, w, h, { headline, subtext, cta, accentColor }) {
  ctx.fillStyle = "rgba(0,0,0,0.48)";
  ctx.fillRect(0, 0, w, h);

  if (!headline?.trim()) return;

  const pad = w * 0.06;
  const cardW = w * 0.88;
  const cardX = w * 0.06;
  const fs = Math.min(w * 0.052, 38);
  ctx.save();
  ctx.font = `700 ${fs}px Arial, sans-serif`;
  ctx.direction = "rtl";
  const lines = wrapText(ctx, `״${headline}״`, cardW - pad * 2.2);
  ctx.restore();

  const lh = fs * 1.48;
  const starsH = fs * 1.8;
  const attrH = subtext ? fs * 1.5 : 0;
  const cardH = starsH + lines.length * lh + attrH + pad * 2.2;
  const cardY = (h - cardH) / 2;

  // Card
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 36;
  roundRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = "rgba(255,255,255,0.97)";
  ctx.fill();
  ctx.restore();

  // Accent top bar
  roundRect(ctx, cardX, cardY, cardW, 6, 3);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Stars
  const starSz = Math.min(w * 0.038, 26);
  drawStars(ctx, cardX + pad, cardY + pad + 8, starSz, 5, accentColor);

  // Quote text
  ctx.save();
  ctx.direction = "rtl"; ctx.textAlign = "right";
  ctx.font = `700 ${fs}px Arial, sans-serif`;
  ctx.fillStyle = "#111";
  let ty = cardY + pad + starsH;
  for (const line of lines) {
    ctx.fillText(line, cardX + cardW - pad, ty);
    ty += lh;
  }

  // Attribution
  if (subtext?.trim()) {
    ctx.font = `400 ${fs * 0.72}px Arial, sans-serif`;
    ctx.fillStyle = "#666";
    ctx.fillText(`— ${subtext}`, cardX + cardW - pad, ty + fs * 0.3);
  }
  ctx.restore();

  // CTA below card
  if (cta?.trim()) {
    const ctaH = h * 0.07;
    const ctaW = Math.min(w * 0.52, 300);
    drawButton(ctx, (w - ctaW) / 2, cardY + cardH + h * 0.04, ctaW, ctaH, cta, accentColor, "#fff");
  }
}

// ── Template: Benefit Stack ──────────────────────────────────────────────────
function renderBenefit(ctx, w, h, { headline, subtext, price, originalPrice, cta, accentColor }) {
  // Left-side dark gradient panel
  const g = ctx.createLinearGradient(0, 0, w * 0.65, 0);
  g.addColorStop(0, "rgba(0,0,0,0.9)");
  g.addColorStop(0.7, "rgba(0,0,0,0.55)");
  g.addColorStop(1, "rgba(0,0,0,0.05)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const colW = w * 0.58;

  // Headline
  if (headline?.trim()) {
    ctx.save();
    ctx.direction = "rtl"; ctx.textAlign = "right";
    const hfs = Math.min(w * 0.072, 60);
    ctx.font = `900 ${hfs}px Arial, sans-serif`;
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,0.4)"; ctx.shadowBlur = 8;
    const lines = wrapText(ctx, headline, colW - w * 0.08);
    const lh = hfs * 1.28;
    let y = h * 0.14;
    for (const line of lines) {
      ctx.fillText(line, colW, y);
      y += lh;
    }
    ctx.restore();
  }

  // Benefits
  const benefits = (subtext || "").split(/[,،\n\/]/).map(s => s.trim()).filter(Boolean).slice(0, 4);
  const bfs = Math.min(w * 0.042, 32);
  let by = h * 0.32;
  const spacing = bfs * 2.4;
  for (const b of benefits) {
    const cx = w * 0.07 + bfs * 0.6;
    const cy = by - bfs * 0.2;

    // Check circle
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, bfs * 0.65, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.restore();

    // Checkmark
    ctx.save();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = bfs * 0.13;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - bfs * 0.32, cy);
    ctx.lineTo(cx - bfs * 0.05, cy + bfs * 0.28);
    ctx.lineTo(cx + bfs * 0.42, cy - bfs * 0.32);
    ctx.stroke();
    ctx.restore();

    // Benefit text
    ctx.save();
    ctx.direction = "rtl"; ctx.textAlign = "right";
    ctx.font = `600 ${bfs}px Arial, sans-serif`;
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 4;
    ctx.fillText(b, colW - w * 0.02, by);
    ctx.restore();

    by += spacing;
  }

  // Price
  if (price?.trim()) {
    ctx.save();
    ctx.direction = "rtl"; ctx.textAlign = "right";
    const pfs = Math.min(w * 0.1, 80);
    ctx.font = `900 ${pfs}px Arial, sans-serif`;
    ctx.fillStyle = accentColor;
    ctx.fillText(price, colW, h * 0.76);
    if (originalPrice?.trim()) {
      const ofs = pfs * 0.45;
      ctx.font = `400 ${ofs}px Arial, sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillText(originalPrice, colW, h * 0.76 + ofs * 1.5);
      const tw = ctx.measureText(originalPrice).width;
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(colW, h * 0.76 + ofs * 1.0);
      ctx.lineTo(colW - tw, h * 0.76 + ofs * 1.0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // CTA
  if (cta?.trim()) {
    const ctaH = h * 0.065;
    const ctaW = Math.min(colW * 0.75, 280);
    drawButton(ctx, w * 0.06, h - ctaH - h * 0.045, ctaW, ctaH, cta, accentColor, "#fff");
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AdDesignEditor({
  imageUrl,
  initialHeadline = "",
  initialPrice = "",
  initialSubtext = "",
  brandColors = [],
  logoUrl = null,
  onExport,
  onClose,
}) {
  const canvasRef = useRef(null);
  const [template, setTemplate] = useState("hook");
  const [headline, setHeadline] = useState(initialHeadline);
  const [subtext, setSubtext] = useState(initialSubtext);
  const [price, setPrice] = useState(initialPrice);
  const [originalPrice, setOriginalPrice] = useState("");
  const [cta, setCta] = useState("לפרטים נוספים");
  const [accentColor, setAccentColor] = useState(brandColors[0] || "#FF3B30");
  const [ratio, setRatio] = useState(RATIOS[0]);
  const [loadedImage, setLoadedImage] = useState(null);
  const [logoImage, setLogoImage] = useState(null);

  useEffect(() => {
    if (!imageUrl) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setLoadedImage(img);
    img.onerror = () => setLoadedImage(null);
    img.src = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    if (!logoUrl) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setLogoImage(img);
    img.src = logoUrl;
  }, [logoUrl]);

  const render = useCallback(() => {
    if (!canvasRef.current) return;
    renderCanvas(canvasRef.current, {
      loadedImage, template, headline, subtext,
      price, originalPrice, cta, accentColor, ratio, logoImage
    });
  }, [loadedImage, logoImage, template, headline, subtext, price, originalPrice, cta, accentColor, ratio]);

  useEffect(() => { render(); }, [render]);

  const handleExport = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/jpeg", 0.93);
    if (onExport) onExport(url);
  };

  const templateIdx = TEMPLATES.findIndex(t => t.id === template);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-[#141b2b] border border-white/5/80 rounded-2xl w-full max-w-5xl max-h-[96vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/5 flex-shrink-0">
          <h2 className="text-white font-semibold text-sm flex items-center gap-2">
            ✍ עורך מודעה ויזואלי
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white p-1 rounded-lg transition-colors">
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">

          {/* ── Left controls ── */}
          <div className="w-64 flex-shrink-0 overflow-y-auto p-4 space-y-4 border-l border-gray-800 bg-gray-900/60">

            {/* Template selector */}
            <div>
              <label className="text-[11px] text-gray-500 uppercase tracking-wider font-medium block mb-2">תבנית</label>
              <div className="space-y-1">
                {TEMPLATES.map(t => (
                  <button key={t.id} onClick={() => setTemplate(t.id)}
                    className={`w-full text-right text-xs px-3 py-2.5 rounded-xl border transition-all flex items-start gap-2 ${
                      template === t.id
                        ? "border-violet-500 bg-violet-900/30 text-violet-200"
                        : "border-gray-700/60 text-gray-400 hover:border-gray-600 hover:text-gray-300"
                    }`}>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{t.label}</div>
                      <div className="text-[10px] text-gray-600 mt-0.5">{t.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Ratio */}
            <div>
              <label className="text-[11px] text-gray-500 uppercase tracking-wider font-medium block mb-2">פורמט</label>
              <div className="flex gap-1.5">
                {RATIOS.map(r => (
                  <button key={r.id} onClick={() => setRatio(r)}
                    className={`flex-1 text-xs py-2 rounded-xl border transition-all ${
                      ratio.id === r.id
                        ? "border-violet-500 bg-violet-900/30 text-violet-300"
                        : "border-gray-700/60 text-gray-500 hover:border-gray-600"
                    }`}>
                    <div className="font-semibold">{r.id}</div>
                    <div className="text-[9px] text-gray-600">{r.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Headline */}
            <div>
              <label className="text-[11px] text-gray-500 uppercase tracking-wider font-medium block mb-1.5">כותרת</label>
              <textarea value={headline} onChange={e => setHeadline(e.target.value)} rows={3} dir="rtl"
                className="w-full bg-gray-800/80 border border-gray-700/60 text-white text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-violet-500 resize-none text-right leading-relaxed"
                placeholder="הכותרת שתעצור את הגלילה..." />
            </div>

            {/* Subtext */}
            <div>
              <label className="text-[11px] text-gray-500 uppercase tracking-wider font-medium block mb-1.5">
                {template === "benefit" ? "יתרונות (הפרד בפסיק)" : template === "testimonial" ? "שם הממליץ" : "טקסט משני"}
              </label>
              <input value={subtext} onChange={e => setSubtext(e.target.value)} dir="rtl"
                className="w-full bg-gray-800/80 border border-gray-700/60 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-violet-500 text-right"
                placeholder={
                  template === "benefit" ? "מהיר, אמין, משתלם" :
                  template === "testimonial" ? "שרה כ., תל אביב" :
                  "פרט נוסף..."
                } />
            </div>

            {/* Price */}
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-[11px] text-gray-500 font-medium block mb-1.5">מחיר</label>
                <input value={price} onChange={e => setPrice(e.target.value)} dir="rtl"
                  className="w-full bg-gray-800/80 border border-gray-700/60 text-white text-xs rounded-xl px-2.5 py-2 focus:outline-none focus:border-violet-500 text-right"
                  placeholder="₪299" />
              </div>
              <div className="flex-1">
                <label className="text-[11px] text-gray-500 font-medium block mb-1.5">מחיר מקורי</label>
                <input value={originalPrice} onChange={e => setOriginalPrice(e.target.value)} dir="rtl"
                  className="w-full bg-gray-800/80 border border-gray-700/60 text-white text-xs rounded-xl px-2.5 py-2 focus:outline-none focus:border-violet-500 text-right"
                  placeholder="₪499" />
              </div>
            </div>

            {/* CTA */}
            <div>
              <label className="text-[11px] text-gray-500 uppercase tracking-wider font-medium block mb-1.5">כפתור CTA</label>
              <input value={cta} onChange={e => setCta(e.target.value)} dir="rtl"
                className="w-full bg-gray-800/80 border border-gray-700/60 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-violet-500 text-right"
                placeholder="לפרטים נוספים" />
            </div>

            {/* Accent color */}
            <div>
              <label className="text-[11px] text-gray-500 uppercase tracking-wider font-medium block mb-2">צבע אקסנט</label>
              <div className="flex flex-wrap gap-2">
                {ACCENT_PRESETS.map(c => (
                  <button key={c} onClick={() => setAccentColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-7 h-7 rounded-full transition-all border-2 ${
                      accentColor === c ? "border-white scale-110 shadow-lg" : "border-transparent opacity-80 hover:opacity-100"
                    }`} />
                ))}
                {/* Custom color */}
                <label className="w-7 h-7 rounded-full overflow-hidden border-2 border-gray-600 cursor-pointer hover:border-gray-400 transition-all" title="צבע מותאם">
                  <input type="color" value={accentColor} onChange={e => setAccentColor(e.target.value)}
                    className="w-full h-full opacity-0 absolute" />
                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs font-bold" style={{ background: "linear-gradient(135deg, #ff6b6b, #4ecdc4)" }}>+</div>
                </label>
              </div>
            </div>

            {/* Export button */}
            <button onClick={handleExport}
              className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold py-3 rounded-xl transition-colors shadow-lg shadow-violet-900/30">
              <Download className="w-4 h-4" />
              שמור לפוסט
            </button>
          </div>

          {/* ── Canvas preview ── */}
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-950/40 p-6 overflow-hidden">
            <div className="relative">
              <canvas ref={canvasRef}
                style={{
                  maxWidth: "100%",
                  maxHeight: "calc(96vh - 120px)",
                  width: "auto",
                  height: "auto",
                  borderRadius: "14px",
                  boxShadow: "0 12px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)",
                  display: "block",
                }}
              />
            </div>
            <div className="flex items-center gap-3 mt-4">
              {RATIOS.map(r => (
                <button key={r.id} onClick={() => setRatio(r)}
                  className={`text-[11px] px-3 py-1 rounded-full transition-all ${
                    ratio.id === r.id
                      ? "bg-violet-600 text-white"
                      : "bg-gray-800 text-gray-500 hover:text-gray-300"
                  }`}>
                  {r.id} · {r.label}
                </button>
              ))}
              <span className="text-[10px] text-gray-700">{ratio.w}×{ratio.h}px</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
