import { useState, useEffect, useCallback } from "react";
import { createPageUrl } from "@/utils";
import { ROSE, ROSE_LIGHT, ROSE_BORDER } from "@/api/laserEntities";
import { ChevronRight, ChevronLeft, Star, Shield, Award, Zap, Phone, Instagram, MessageCircle } from "lucide-react";

// ── Gallery Images ────────────────────────────────────────────────────────────
// Place your photos in: public/images/rovit/  with these filenames
const GALLERY = [
  { src: "/images/rovit/photo-1.jpg",  alt: "רוית ביוטי — תעודת הסמכה Nesia Technology" },
  { src: "/images/rovit/photo-2.jpg",  alt: "רוית ביוטי — לייזר הסרת שיער" },
  { src: "/images/rovit/photo-3.jpg",  alt: "רוית ביוטי — מכשיר Marinella Platinum" },
  { src: "/images/rovit/photo-4.jpg",  alt: "רוית ביוטי — חדר הטיפולים" },
  { src: "/images/rovit/photo-5.jpg",  alt: "רוית ביוטי — טיפול מקצועי" },
  { src: "/images/rovit/photo-6.jpg",  alt: "רוית ביוטי — הסרת שיער בלייזר" },
  { src: "/images/rovit/photo-7.jpg",  alt: "רוית ביוטי — מכשיר לייזר" },
  { src: "/images/rovit/photo-8.jpg",  alt: "רוית ביוטי — אחרי הטיפול" },
  { src: "/images/rovit/photo-9.jpg",  alt: "רוית ביוטי — הגדרות מכשיר Marinella" },
  { src: "/images/rovit/photo-10.jpg", alt: "רוית ביוטי — תוצאות מקצועיות" },
];

const SERVICES = [
  { icon: "🦵", title: "גפיים מלאות",     desc: "רגליים / ידיים" },
  { icon: "👙", title: "ברזילאי / ביקיני", desc: "עם מקצועיות ופרטיות" },
  { icon: "🧖‍♀️", title: "פנים ועורף",     desc: "שפם / לחיים / עורף" },
  { icon: "✨", title: "גוף מלא",          desc: "כל אזורי הגוף" },
];

const ADVANTAGES = [
  { icon: Award,  title: "מוסמכת ומנוסה",       desc: "תעודת הסמכה רשמית מ-Nesia Technology" },
  { icon: Zap,    title: "Marinella Platinum",   desc: "מכשיר לייזר מהמתקדמים בישראל" },
  { icon: Shield, title: "בטוח ואפקטיבי",        desc: "טיפול מוסמך עם תוצאות מוכחות" },
  { icon: Star,   title: "שירות אישי",           desc: "כל לקוחה מקבלת יחס מלא ואישי" },
];

// ── Photo Carousel ────────────────────────────────────────────────────────────
function Carousel() {
  const [idx, setIdx]      = useState(0);
  const [paused, setPaused]= useState(false);

  const next = useCallback(() => setIdx(i => (i + 1) % GALLERY.length), []);
  const prev = useCallback(() => setIdx(i => (i - 1 + GALLERY.length) % GALLERY.length), []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(next, 3500);
    return () => clearInterval(t);
  }, [paused, next]);

  return (
    <div className="relative select-none" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {/* Main Image */}
      <div className="relative overflow-hidden rounded-2xl aspect-[4/5] sm:aspect-[3/4] lg:aspect-[4/5] bg-gray-100 shadow-xl">
        {GALLERY.map((img, i) => (
          <img key={img.src} src={img.src} alt={img.alt}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
            style={{ opacity: i === idx ? 1 : 0 }}
            onError={e => { e.currentTarget.style.display = "none"; }}
          />
        ))}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-2xl pointer-events-none" />

        {/* Prev / Next */}
        <button onClick={prev}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow hover:bg-white transition-colors z-10">
          <ChevronRight className="w-5 h-5 text-gray-700" />
        </button>
        <button onClick={next}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow hover:bg-white transition-colors z-10">
          <ChevronLeft className="w-5 h-5 text-gray-700" />
        </button>

        {/* Dot indicator */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {GALLERY.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)}
              className="w-1.5 h-1.5 rounded-full transition-all"
              style={{ background: i === idx ? ROSE : "rgba(255,255,255,0.6)", width: i === idx ? "12px" : "6px" }} />
          ))}
        </div>
      </div>

      {/* Thumbnail strip */}
      <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
        {GALLERY.map((img, i) => (
          <button key={i} onClick={() => setIdx(i)}
            className="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border-2 transition-all"
            style={{ borderColor: i === idx ? ROSE : "transparent" }}>
            <img src={img.src} alt="" className="w-full h-full object-cover"
              onError={e => { e.currentTarget.style.display = "none"; }} />
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function LaserLanding() {
  return (
    <div className="min-h-screen bg-white" dir="rtl">

      {/* ── TOP BRAND HEADER ──────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold shadow-sm"
              style={{ background: ROSE }}>
              R
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight" style={{ color: ROSE }}>רוית ביוטי</h1>
              <p className="text-xs text-gray-400 leading-none">הסרת שיער בלייזר</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href="https://wa.me/972" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg text-white font-medium"
              style={{ background: "#25D366" }}>
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
            <a href={createPageUrl("LaserClientPortal")}
              className="text-xs px-3 py-2 rounded-lg border font-medium text-gray-700 border-gray-200 hover:bg-gray-50">
              כניסת לקוחות
            </a>
          </div>
        </div>
      </header>

      {/* ── HERO SECTION ─────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 py-8 lg:py-14">
        <div className="grid lg:grid-cols-2 gap-8 items-center">

          {/* Left: Text */}
          <div className="order-2 lg:order-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-4"
              style={{ background: ROSE_LIGHT, color: ROSE, border: `1px solid ${ROSE_BORDER}` }}>
              <Award className="w-3 h-3" /> מוסמכת Nesia Technology
            </div>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900 leading-tight mb-3">
              הסרת שיער<br />
              <span style={{ color: ROSE }}>בלייזר מקצועי</span>
            </h2>
            <p className="text-gray-600 text-base leading-relaxed mb-6">
              טיפולים מקצועיים עם מכשיר <strong>Marinella Platinum</strong> — הטכנולוגיה המתקדמת ביותר.
              תוצאות מוכחות, יחס אישי, ומחירים הוגנים.
            </p>

            {/* Social proof */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex">
                {[1,2,3,4,5].map(i => (
                  <Star key={i} className="w-4 h-4 fill-current" style={{ color: "#F59E0B" }} />
                ))}
              </div>
              <span className="text-sm text-gray-600 font-medium">+200 לקוחות מרוצות</span>
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3">
              <a href="https://wa.me/972" target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-white font-semibold text-sm shadow-lg"
                style={{ background: ROSE }}>
                <Phone className="w-4 h-4" /> קבעי טיפול עכשיו
              </a>
              <a href={createPageUrl("LaserClientPortal")}
                className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm border-2"
                style={{ borderColor: ROSE, color: ROSE }}>
                כניסת לקוחות ←
              </a>
            </div>
          </div>

          {/* Right: Carousel */}
          <div className="order-1 lg:order-2">
            <Carousel />
          </div>
        </div>
      </section>

      {/* ── SERVICES ─────────────────────────────────────────────────────────── */}
      <section className="bg-gray-50 py-10">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-xl font-bold text-center text-gray-900 mb-6">אזורי טיפול</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {SERVICES.map(s => (
              <div key={s.title} className="bg-white rounded-2xl p-5 text-center shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="text-3xl mb-2">{s.icon}</div>
                <p className="font-semibold text-gray-800 text-sm">{s.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ADVANTAGES ────────────────────────────────────────────────────────── */}
      <section className="py-10 max-w-5xl mx-auto px-4">
        <h2 className="text-xl font-bold text-center text-gray-900 mb-6">למה לבחור ברוית ביוטי?</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ADVANTAGES.map(a => (
            <div key={a.title} className="text-center p-5 rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center"
                style={{ background: ROSE_LIGHT }}>
                <a.icon className="w-6 h-6" style={{ color: ROSE }} />
              </div>
              <p className="font-semibold text-gray-800 text-sm mb-1">{a.title}</p>
              <p className="text-xs text-gray-500">{a.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA BANNER ────────────────────────────────────────────────────────── */}
      <section className="py-10 px-4">
        <div className="max-w-2xl mx-auto text-center rounded-2xl p-8 shadow-lg"
          style={{ background: `linear-gradient(135deg, ${ROSE}, #A85575)` }}>
          <h2 className="text-2xl font-bold text-white mb-2">מוכנה להתחיל?</h2>
          <p className="text-rose-100 text-sm mb-5">צרי קשר עכשיו לקביעת ייעוץ חינם</p>
          <a href="https://wa.me/972" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-white px-6 py-3 rounded-xl font-bold text-sm shadow"
            style={{ color: ROSE }}>
            <MessageCircle className="w-4 h-4" /> שלחי הודעה ב-WhatsApp
          </a>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-100 py-6 text-center">
        <p className="text-sm font-bold" style={{ color: ROSE }}>רוית ביוטי | Ravit Beauty</p>
        <p className="text-xs text-gray-400 mt-1">הסרת שיער בלייזר מקצועי</p>
        <div className="flex items-center justify-center gap-1 mt-2 text-xs text-gray-400">
          <Shield className="w-3 h-3" /> כל הזכויות שמורות © 2025
        </div>
      </footer>
    </div>
  );
}
