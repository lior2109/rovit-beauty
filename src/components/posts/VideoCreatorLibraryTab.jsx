import { Film, Play, Check, Trash2 } from "lucide-react";

export function LibraryTab({
  savedVideos, setSavedVideos,
  onVideoReady,
  removeFromLibrary,
  loadLibrary,
  client,
  a,
}) {
  return (
    <div className="space-y-3">
      {savedVideos.length === 0 ? (
        <div className="text-center py-10 space-y-2">
          <Film className="w-10 h-10 text-gray-700 mx-auto" />
          <p className="text-sm text-gray-500">אין סרטונים שמורים</p>
          <p className="text-xs text-gray-600">כל סרטון שתייצר יישמר כאן אוטומטית</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-500">{savedVideos.length} סרטונים שמורים</p>
          <div className="space-y-2">
            {savedVideos.map(v => (
              <div key={v.id} className="bg-gray-800/50 border border-gray-700/60 rounded-xl p-3 space-y-2.5">
                <div className="flex items-start gap-3">
                  {/* Video thumbnail */}
                  <div className="w-20 h-14 bg-gray-900 rounded-lg overflow-hidden shrink-0 relative">
                    <video src={v.url} className="w-full h-full object-cover" muted preload="metadata" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <Play className="w-5 h-5 text-white drop-shadow" />
                    </div>
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white font-medium truncate">{v.label}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                        v.type === "slideshow"
                          ? "bg-violet-900/50 text-violet-300"
                          : "bg-cyan-900/50 text-cyan-300"
                      }`}>
                        {v.type === "slideshow" ? "🖼️ מצגת" : "✨ AI"}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(v.createdAt).toLocaleDateString("he-IL")}
                      </span>
                    </div>
                  </div>
                </div>
                {/* Actions */}
                <div className="flex gap-2">
                  <button onClick={() => onVideoReady(v.url)}
                    className={`flex-1 flex items-center justify-center gap-1.5 ${a.bg} ${a.hover} text-white py-2 rounded-lg text-xs font-semibold transition-colors`}>
                    <Check className="w-3.5 h-3.5" /> השתמש בסרטון
                  </button>
                  <button
                    onClick={() => { removeFromLibrary(client?.id, v.id); setSavedVideos(loadLibrary(client?.id)); }}
                    className="px-3 py-2 border border-gray-700 text-gray-500 hover:text-red-400 hover:border-red-800/50 rounded-lg text-xs transition-colors"
                    title="הסר מהספרייה"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
