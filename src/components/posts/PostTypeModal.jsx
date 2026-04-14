import { X, Wand2, PenLine } from "lucide-react";

export default function PostTypeModal({ onSelectAI, onSelectManual, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-sm">
        <div className="border-b border-white/5 px-5 py-4 flex items-center justify-between">
          <h2 className="font-bold text-white">יצירת פוסט חדש</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <button
            onClick={onSelectAI}
            className="w-full flex items-start gap-4 p-4 rounded-xl border border-violet-700 bg-violet-900/20 hover:bg-violet-900/40 transition-all text-right"
          >
            <div className="w-10 h-10 bg-violet-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <Wand2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">יצירה בעזרת AI</p>
              <p className="text-xs text-gray-400 mt-0.5">ה-AI יכתוב תוכן, האשטגים ויציע תמונות בהתאם למותג הלקוח</p>
            </div>
          </button>

          <button
            onClick={onSelectManual}
            className="w-full flex items-start gap-4 p-4 rounded-xl border border-gray-700 bg-gray-800/50 hover:bg-gray-800 transition-all text-right"
          >
            <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <PenLine className="w-5 h-5 text-gray-300" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">יצירה ידנית</p>
              <p className="text-xs text-gray-400 mt-0.5">כתוב את התוכן בעצמך, העלה תמונה ותזמן את הפוסט</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}