import { useState } from "react";
import { X, Clock, Check } from "lucide-react";

const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0') + ':00');

export default function ScheduleModal({ post, onClose, onSave }) {
  const [scheduleType, setScheduleType] = useState("exact"); // "exact" | "hours"
  const [exactDate, setExactDate] = useState(post.scheduled_time ? post.scheduled_time.slice(0, 10) : "");
  const [exactHour, setExactHour] = useState(post.scheduled_time ? post.scheduled_time.slice(11, 16) : "09:00");
  const [selectedHours, setSelectedHours] = useState([]);

  const handleSave = () => {
    if (scheduleType === "exact") {
      if (!exactDate || !exactHour) return;
      onSave({ scheduled_time: `${exactDate}T${exactHour}`, status: "scheduled" });
    } else {
      if (!exactDate || selectedHours.length === 0) return;
      // Save first hour as scheduled time
      onSave({ 
        scheduled_time: `${exactDate}T${selectedHours[0]}`,
        scheduled_hours: selectedHours,
        status: "scheduled"
      });
    }
  };

  const toggleHour = (hour) => {
    setSelectedHours(prev => 
      prev.includes(hour) 
        ? prev.filter(h => h !== hour)
        : [...prev, hour].sort()
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <h2 className="font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-violet-400" /> תזמון פרסום
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Type toggle */}
          <div className="flex gap-1 bg-gray-800 p-1 rounded-lg">
            <button
              onClick={() => setScheduleType("exact")}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${scheduleType === "exact" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}
            >
              שעה יחידה
            </button>
            <button
              onClick={() => setScheduleType("hours")}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${scheduleType === "hours" ? "bg-violet-600 text-white" : "text-gray-400 hover:text-white"}`}
            >
              מספר שעות
            </button>
          </div>

          {/* Date picker */}
          <div>
            <label className="text-xs text-gray-400 mb-2 block">בחר תאריך</label>
            <input
              type="date"
              value={exactDate}
              onChange={e => setExactDate(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-violet-600"
            />
          </div>

          {scheduleType === "exact" ? (
            <div>
              <label className="text-xs text-gray-400 mb-2 block">בחר שעה</label>
              <select
                value={exactHour}
                onChange={e => setExactHour(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-violet-600"
              >
                {HOURS.map(hour => (
                  <option key={hour} value={hour}>{hour}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="text-xs text-gray-400 mb-2 block">בחר שעות לפרסום ({selectedHours.length})</label>
              <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto bg-gray-800 p-3 rounded-lg border border-gray-700">
                {HOURS.map(hour => (
                  <button
                    key={hour}
                    onClick={() => toggleHour(hour)}
                    className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors ${
                      selectedHours.includes(hour)
                        ? "bg-violet-600 text-white"
                        : "bg-gray-700 text-gray-400 hover:bg-gray-600"
                    }`}
                  >
                    {hour}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">בחר אחת או יותר שעות</p>
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={!exactDate || (scheduleType === "exact" ? !exactHour : selectedHours.length === 0)}
            className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white py-2.5 rounded-lg font-medium transition-colors"
          >
            <Check className="w-4 h-4" /> שמור תזמון
          </button>
        </div>
      </div>
    </div>
  );
}