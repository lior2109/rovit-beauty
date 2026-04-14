import { Loader2, Film, Plus, ChevronLeft, ChevronRight, X, Clock, AlertCircle } from "lucide-react";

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

export function SlideshowTab({
  slideImages, setSlideImages,
  slideTransition, setSlideTransition,
  slideDuration, setSlideDuration,
  slideSize, setSlideSize,
  buildingSlide,
  uploadingSlide,
  slideProgress,
  slideError, setSlideError,
  addSlideFile,
  moveSlide,
  handleBuildSlideshow,
  a,
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-400">
        הוסף 2–8 תמונות ליצירת סרטון מצגת — ממיר תמונות לוידאו מקצועי ישירות בדפדפן
      </p>

      {/* Image list */}
      <div className="space-y-1.5">
        {slideImages.map((img, idx) => (
          <div key={img.id} className="flex items-center gap-2 bg-gray-800/50 border border-gray-700/60 rounded-xl p-2">
            <span className="text-xs text-gray-600 shrink-0 w-5 text-center font-bold">{idx + 1}</span>
            <img src={img.url} alt="" className="w-12 h-12 object-cover rounded-lg shrink-0" />
            <p className="flex-1 text-xs text-gray-300 truncate">{img.label}</p>
            <div className="flex items-center gap-0.5 shrink-0">
              <button onClick={() => moveSlide(idx, -1)} disabled={idx === 0}
                className="p-1.5 text-gray-500 hover:text-white disabled:opacity-20 transition-colors">
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => moveSlide(idx, 1)} disabled={idx === slideImages.length - 1}
                className="p-1.5 text-gray-500 hover:text-white disabled:opacity-20 transition-colors">
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setSlideImages(prev => prev.filter(s => s.id !== img.id))}
                className="p-1.5 text-gray-600 hover:text-red-400 transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* Add image */}
        {slideImages.length < 8 && (
          <label className={`flex items-center justify-center gap-2 border-2 border-dashed border-gray-700 hover:border-gray-600 rounded-xl py-3 cursor-pointer transition-colors ${uploadingSlide ? "opacity-60 pointer-events-none" : ""}`}>
            {uploadingSlide
              ? <><Loader2 className="w-4 h-4 animate-spin text-gray-400" /><span className="text-xs text-gray-400">מעלה...</span></>
              : <><Plus className="w-4 h-4 text-gray-500" /><span className="text-xs text-gray-400">הוסף תמונה ({slideImages.length}/8)</span></>
            }
            <input type="file" accept="image/*" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) addSlideFile(f); e.target.value = ""; }} />
          </label>
        )}
      </div>

      {/* Settings row */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <p className="text-xs text-gray-500 mb-1">מעבר</p>
          <select value={slideTransition} onChange={e => setSlideTransition(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-1.5 text-xs focus:outline-none">
            {TRANSITIONS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">שניות לתמונה</p>
          <select value={slideDuration} onChange={e => setSlideDuration(Number(e.target.value))}
            className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-1.5 text-xs focus:outline-none">
            {[2, 3, 4, 5].map(d => <option key={d} value={d}>{d}s</option>)}
          </select>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">פורמט</p>
          <select value={slideSize} onChange={e => setSlideSize(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-1.5 text-xs focus:outline-none">
            {Object.entries(SLIDE_SIZES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Estimated duration */}
      {slideImages.length >= 2 && (
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Clock className="w-3.5 h-3.5" />
          <span>
            ~{(slideImages.length * slideDuration + (slideImages.length - 1) * 0.65).toFixed(1)} שניות
            · יבנה לפחות {Math.ceil((slideImages.length * slideDuration + (slideImages.length - 1) * 0.65) * 5)} שניות
          </span>
        </div>
      )}

      {/* Build progress */}
      {buildingSlide && (
        <div className={`${a.pane} border rounded-lg p-3 space-y-2`}>
          <div className="flex items-center gap-2">
            <Loader2 className={`w-4 h-4 ${a.text} animate-spin`} />
            <p className={`text-xs ${a.text} font-medium`}>בונה מצגת... אל תסגור את הדפדפן</p>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-1.5">
            <div className={`${a.bg} h-1.5 rounded-full transition-all duration-200`}
              style={{ width: `${Math.round(slideProgress * 100)}%` }} />
          </div>
          <p className="text-xs text-gray-500">{Math.round(slideProgress * 100)}% הושלם</p>
        </div>
      )}

      {slideError && (
        <div className="flex items-start gap-2 bg-red-900/20 border border-red-700/40 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 flex-1">{slideError}</p>
          <button onClick={() => setSlideError("")} className="text-gray-600 hover:text-gray-400 shrink-0"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Build button */}
      <button onClick={handleBuildSlideshow}
        disabled={buildingSlide || slideImages.length < 2}
        className={`w-full flex items-center justify-center gap-2 ${a.bg} ${a.hover} disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors`}>
        {buildingSlide ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
        {buildingSlide ? "בונה מצגת..." : `צור מצגת${slideImages.length >= 2 ? ` (${slideImages.length} תמונות)` : ""}`}
      </button>
    </div>
  );
}
