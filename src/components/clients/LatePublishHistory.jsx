import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Check, AlertCircle, RefreshCw } from "lucide-react";

const STATUS_COLORS = {
  pending: "bg-yellow-900/20 text-yellow-300 border-yellow-700/30",
  success: "bg-emerald-900/20 text-emerald-300 border-emerald-700/30",
  error: "bg-red-900/20 text-red-300 border-red-700/30"
};

const STATUS_ICONS = {
  pending: <RefreshCw className="w-3.5 h-3.5 animate-spin" />,
  success: <Check className="w-3.5 h-3.5" />,
  error: <AlertCircle className="w-3.5 h-3.5" />
};

export default function LatePublishHistory({ clientId }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    loadLogs();
  }, [clientId]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.LatePublishLog.filter(
        { client_id: clientId },
        "-sent_at",
        100
      );
      setLogs(data);
    } catch (err) {
      console.error("Failed to load publish logs:", err);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
        <p>אין היסטוריה של שליחות ל-LATE</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          היסטוריית שליחה ל-LATE
        </h3>
        <button
          onClick={loadLogs}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" /> רענן
        </button>
      </div>

      {logs.map((log) => (
        <div key={log.id}>
          <button
            onClick={() => setSelectedLog(selectedLog?.id === log.id ? null : log)}
            className={`w-full text-left p-3 rounded-lg border transition-all ${STATUS_COLORS[log.status]}`}
          >
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0">{STATUS_ICONS[log.status]}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                   <span className="text-xs font-medium">#{log.serial_number}</span>
                   <span className="text-xs capitalize">{log.platform}</span>
                 </div>
                 <div className="text-xs opacity-75">
                   <span>שלח: </span>
                   <span className="font-medium text-gray-300">{new Date(log.sent_at).toLocaleDateString("he-IL")} בשעה {new Date(log.sent_at).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</span>
                 </div>
                {log.status === "error" && (
                  <p className="text-xs opacity-85 truncate">{log.error_message}</p>
                )}
                {log.status === "success" && log.external_post_id && (
                  <p className="text-xs opacity-75 font-mono">ID: {log.external_post_id}</p>
                )}
              </div>
            </div>
          </button>

          {selectedLog?.id === log.id && (
            <div className="mt-2 p-3 bg-gray-800/50 rounded-lg border border-gray-700 space-y-2">
              {log.status === "error" && (
                <div>
                  <p className="text-xs text-gray-400 font-medium mb-1">שגיאה:</p>
                  <p className="text-xs text-red-300 bg-red-900/20 p-2 rounded font-mono break-words">
                    {log.error_message}
                  </p>
                </div>
              )}
              {log.response_code && (
                <div>
                  <p className="text-xs text-gray-400 font-medium">קוד תגובה: <span className="text-gray-300">{log.response_code}</span></p>
                </div>
              )}
              {log.response_data && (
                <div>
                  <p className="text-xs text-gray-400 font-medium mb-1">תגובת API:</p>
                  <pre className="text-xs bg-black/30 p-2 rounded overflow-auto max-h-32 text-gray-300">
                    {JSON.stringify(log.response_data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}