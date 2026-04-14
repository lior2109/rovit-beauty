import { BookOpen, Brain, Zap, FileText, ChevronLeft, AlertCircle, CheckCircle2, Calendar } from "lucide-react";

export default function ContentFactoryPanel({ client, knowledge, automations, posts, onAddKnowledge, onAddAutomation, onGoToTab }) {
  const pendingPosts = posts.filter(p => p.status === "pending_approval");
  const scheduledPosts = posts.filter(p => p.status === "scheduled");
  const publishedPosts = posts.filter(p => p.status === "published");
  const activeAutomations = automations.filter(a => a.is_active);
  const knowledgeCount = knowledge.length;

  const steps = [
    {
      num: 1,
      label: "בסיס ידע",
      desc: knowledgeCount > 0 ? `${knowledgeCount} מקורות` : "אין מקורות ידע",
      icon: Brain,
      done: knowledgeCount > 0,
      action: () => onAddKnowledge(),
      actionLabel: knowledgeCount > 0 ? "הוסף עוד" : "הוסף ידע",
      tab: "knowledge",
    },
    {
      num: 2,
      label: "אוטומציה",
      desc: activeAutomations.length > 0 ? `${activeAutomations.length} פעילות` : "אין אוטומציות",
      icon: Zap,
      done: activeAutomations.length > 0,
      action: () => onAddAutomation(),
      actionLabel: activeAutomations.length > 0 ? "ערוך" : "הגדר",
      tab: "automation",
    },
    {
      num: 3,
      label: "פוסטים",
      desc: `${posts.length} פוסטים בסה"כ`,
      icon: FileText,
      done: posts.length > 0,
      action: () => onGoToTab("posts"),
      actionLabel: "צפה",
      tab: "posts",
    },
  ];

  return (
    <div className="bg-[#141b2b] border border-white/5 rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-semibold text-white">מפעל תוכן</h3>
        <span className="text-xs text-gray-500">— כך עובד התהליך</span>
      </div>

      {/* Quick stats row */}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={() => onGoToTab("posts")}
          className="bg-violet-900/20 border border-violet-700/30 rounded-lg px-3 py-2.5 text-center hover:bg-violet-900/30 transition-colors">
          <p className="text-lg font-black text-violet-300">{scheduledPosts.length}</p>
          <p className="text-[10px] text-violet-400 mt-0.5">מתוזמנים</p>
        </button>
        <button onClick={() => onGoToTab("posts")}
          className="bg-emerald-900/20 border border-emerald-700/30 rounded-lg px-3 py-2.5 text-center hover:bg-emerald-900/30 transition-colors">
          <p className="text-lg font-black text-emerald-300">{publishedPosts.length}</p>
          <p className="text-[10px] text-emerald-400 mt-0.5">פורסמו</p>
        </button>
        <button onClick={() => onGoToTab("posts")}
          className={`rounded-lg px-3 py-2.5 text-center transition-colors border ${
            pendingPosts.length > 0
              ? "bg-amber-900/20 border-amber-700/30 hover:bg-amber-900/30"
              : "bg-white/5 border-white/5 hover:bg-white/10"
          }`}>
          <p className={`text-lg font-black ${pendingPosts.length > 0 ? "text-amber-300" : "text-white"}`}>{pendingPosts.length}</p>
          <p className={`text-[10px] mt-0.5 ${pendingPosts.length > 0 ? "text-amber-400" : "text-gray-500"}`}>ממתינים</p>
        </button>
      </div>

      {/* Flow */}
      <div className="flex items-center gap-2">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <div key={step.num} className="flex items-center gap-2 flex-1">
              <div className={`flex-1 rounded-lg border p-3 ${step.done ? "border-violet-700 bg-violet-900/15" : "border-white/5 bg-white/5"}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-bold ${step.done ? "text-violet-400" : "text-gray-600"}`}>{step.num}</span>
                    <Icon className={`w-3.5 h-3.5 ${step.done ? "text-violet-400" : "text-gray-500"}`} />
                    <span className="text-xs font-medium text-white">{step.label}</span>
                  </div>
                  {step.done
                    ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    : <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                  }
                </div>
                <p className={`text-xs mb-2 ${step.done ? "text-gray-400" : "text-gray-600"}`}>{step.desc}</p>
                <button onClick={step.action}
                  className={`text-xs px-2 py-1 rounded-md transition-colors ${step.done ? "text-violet-400 hover:text-violet-300" : "text-amber-400 hover:text-amber-300"}`}>
                  {step.actionLabel} →
                </button>
              </div>
              {i < steps.length - 1 && <ChevronLeft className="w-4 h-4 text-gray-600 flex-shrink-0" />}
            </div>
          );
        })}
      </div>

      {/* Pending approval alert */}
      {pendingPosts.length > 0 && (
        <button
          onClick={() => onGoToTab("posts")}
          className="w-full flex items-center justify-between bg-amber-900/20 border border-amber-700/50 rounded-lg px-4 py-3 hover:bg-amber-900/30 transition-colors"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span className="text-sm text-amber-300 font-medium">{pendingPosts.length} פוסטים ממתינים לאישורך</span>
          </div>
          <ChevronLeft className="w-4 h-4 text-amber-400" />
        </button>
      )}
    </div>
  );
}