import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { X, Plus, Trash2 } from "lucide-react";

export default function ClientFormModal({ client, onClose, onSave }) {
  const [form, setForm] = useState({
    name: "", industry: "", website_url: "", brand_voice: "",
    target_audience: "", platforms: [], assigned_users: [], status: "active",
    ...client
  });
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    base44.entities.User.list().then(setUsers);
  }, []);

  const togglePlatform = (p) => {
    const curr = form.platforms || [];
    setForm(f => ({ ...f, platforms: curr.includes(p) ? curr.filter(x => x !== p) : [...curr, p] }));
  };

  const toggleUser = (email) => {
    const curr = form.assigned_users || [];
    setForm(f => ({ ...f, assigned_users: curr.includes(email) ? curr.filter(x => x !== email) : [...curr, email] }));
  };

  const handleSave = async () => {
    if (!form.name) return;
    setSaving(true);
    if (client?.id) {
      await base44.entities.Client.update(client.id, form);
    } else {
      await base44.entities.Client.create(form);
    }
    onSave();
  };

  const platforms = ["instagram", "facebook", "twitter"];
  const platformLabels = { instagram: "Instagram", facebook: "Facebook", twitter: "Twitter/X" };
  const platformColors = {
    instagram: "border-pink-700 bg-pink-900/20 text-pink-300",
    facebook: "border-blue-700 bg-blue-900/20 text-blue-300",
    twitter: "border-sky-700 bg-sky-900/20 text-sky-300"
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-900 border-b border-white/5 px-5 py-4 flex items-center justify-between">
          <h2 className="font-bold text-white">{client ? "עריכת לקוח" : "לקוח חדש"}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">שם הלקוח *</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">תחום עסקי</label>
              <input
                value={form.industry}
                onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">סטטוס</label>
              <select
                value={form.status}
                onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
              >
                <option value="active">פעיל</option>
                <option value="paused">מושהה</option>
                <option value="inactive">לא פעיל</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1 block">אתר</label>
            <input
              value={form.website_url}
              onChange={e => setForm(f => ({ ...f, website_url: e.target.value }))}
              placeholder="https://..."
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600"
            />
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1 block">קהל יעד</label>
            <input
              value={form.target_audience}
              onChange={e => setForm(f => ({ ...f, target_audience: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600"
            />
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1 block">קול המותג / הנחיות כתיבה</label>
            <textarea
              value={form.brand_voice}
              onChange={e => setForm(f => ({ ...f, brand_voice: e.target.value }))}
              rows={3}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600 resize-none"
            />
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-2 block">פלטפורמות</label>
            <div className="flex gap-2">
              {platforms.map(p => (
                <button
                  key={p}
                  onClick={() => togglePlatform(p)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-all ${(form.platforms || []).includes(p) ? platformColors[p] : "border-gray-700 text-gray-500 hover:border-gray-600"}`}
                >
                  {platformLabels[p]}
                </button>
              ))}
            </div>
          </div>

          {users.length > 0 && (
            <div>
              <label className="text-xs text-gray-400 mb-2 block">עובדים משויכים</label>
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {users.map(u => (
                  <label key={u.id} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(form.assigned_users || []).includes(u.email)}
                      onChange={() => toggleUser(u.email)}
                      className="w-4 h-4 accent-violet-600"
                    />
                    <span className="text-sm text-gray-300">{u.full_name || u.email}</span>
                    <span className="text-xs text-gray-600">{u.email}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-gray-900 border-t border-gray-800 px-5 py-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">
            ביטול
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !form.name}
            className="px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            {saving ? "שומר..." : "שמור"}
          </button>
        </div>
      </div>
    </div>
  );
}