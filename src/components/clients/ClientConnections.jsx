import { useState, useEffect } from "react";
// Video icon removed - no longer needed
import { base44 } from "@/api/base44Client";
import { Plus, X, Save, Check, Loader2, Link2, Instagram, Facebook, Twitter, Globe, History } from "lucide-react";
import LatePublishHistory from "./LatePublishHistory";

const PLATFORMS = [
  "instagram", "facebook", "twitter", "linkedin", "tiktok",
  "youtube", "pinterest", "reddit", "bluesky", "threads", "telegram", "snapchat"
];

const TIMEZONES = [
  "Asia/Jerusalem", "Europe/London", "Europe/Paris", "America/New_York",
  "America/Los_Angeles", "Asia/Dubai", "Asia/Tokyo", "Australia/Sydney"
];

export default function ClientConnections({ client, onSave }) {
  const [lateProfileId, setLateProfileId] = useState(client?.late_profile_id || "");
  const [lateAccounts, setLateAccounts] = useState(client?.late_accounts || []);
  const [newAccount, setNewAccount] = useState({ platform: "instagram", account_id: "", label: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [connectionError, setConnectionError] = useState(null);
  const [activeTab, setActiveTab] = useState("config");

  useEffect(() => {
    setLateProfileId(client?.late_profile_id || "");
    setLateAccounts(client?.late_accounts || []);
    setConnectionStatus(null);
    setConnectionError(null);
  }, [client?.id]);

  const testConnection = async () => {
    if (!lateProfileId.trim()) return;
    setTesting(true);
    setConnectionError(null);
    try {
      const res = await base44.functions.invoke("testLateConnection", {
        profile_id: lateProfileId
      });
      if (res.data?.connected) {
        setConnectionStatus("connected");
      } else {
        setConnectionStatus("failed");
        setConnectionError(res.data?.error || "Connection failed");
      }
    } catch (error) {
      setConnectionStatus("failed");
      setConnectionError(error.message || "Unknown error");
    }
    setTesting(false);
  };

  const addAccount = () => {
    if (!newAccount.account_id.trim()) return;
    setLateAccounts(prev => [...prev, { ...newAccount }]);
    setNewAccount({ platform: "instagram", account_id: "", label: "" });
  };

  const removeAccount = (i) => {
    setLateAccounts(prev => prev.filter((_, idx) => idx !== i));
  };

  const handleSave = async () => {
    setSaving(true);
    await base44.entities.Client.update(client.id, {
      late_profile_id: lateProfileId,
      late_accounts: lateAccounts
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    onSave?.();
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/5">
        <button
          onClick={() => setActiveTab("config")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "config"
              ? "border-violet-600 text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          <Link2 className="w-4 h-4" />
          הגדרות חיבור
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "history"
              ? "border-violet-600 text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          <History className="w-4 h-4" />
          היסטוריית שליחה
        </button>
      </div>

      {activeTab === "config" && (
      <div className="space-y-6">
      <div className="bg-[#141b2b] border border-white/5 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-violet-600/20 rounded-lg flex items-center justify-center">
            <Link2 className="w-4 h-4 text-violet-400" />
          </div>
          <div className="flex-1">
            <p className="text-white font-medium text-sm">Late — Automatic Publishing</p>
            <p className="text-xs text-gray-500">Connect Late accounts for direct publishing from the system</p>
          </div>
          {client?.late_profile_id ? (
            <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full px-2.5 py-1">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-xs text-emerald-400 font-medium">מחובר</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-gray-700/50 border border-gray-700 rounded-full px-2.5 py-1">
              <div className="w-2 h-2 bg-gray-500 rounded-full" />
              <span className="text-xs text-gray-500 font-medium">לא מחובר</span>
            </div>
          )}
        </div>

        {/* Profile ID */}
         <div>
           <div className="flex items-end gap-2 mb-1">
             <label className="text-xs text-gray-400 flex-1">Late Profile ID</label>
             <div className="flex items-center gap-1.5">
               {connectionStatus === "connected" && (
                 <div className="flex items-center gap-1 text-xs text-emerald-400">
                   <div className="w-2 h-2 bg-emerald-400 rounded-full" />
                   Connected
                 </div>
               )}
               {connectionStatus === "failed" && (
                 <div className="flex flex-col items-end gap-0.5">
                   <div className="text-xs text-red-400 flex items-center gap-1">
                     <div className="w-2 h-2 bg-red-400 rounded-full" />
                     Failed
                   </div>
                   {connectionError && (
                     <div className="text-xs text-red-500 max-w-xs">{connectionError}</div>
                   )}
                 </div>
               )}
             </div>
           </div>
           <div className="flex gap-2">
             <input
               value={lateProfileId}
               onChange={e => { setLateProfileId(e.target.value); setConnectionStatus(null); }}
               placeholder="prof_..."
               className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
             />
             <button
               onClick={testConnection}
               disabled={testing || !lateProfileId.trim()}
               className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white px-3 py-2 rounded-lg text-xs font-medium transition-colors flex-shrink-0"
             >
               {testing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
               Test
             </button>
           </div>
           <p className="text-xs text-gray-600 mt-1">Found in Late → Settings → Profile</p>
         </div>

        {/* Accounts list */}
         <div>
           <label className="text-xs text-gray-400 mb-2 block">Connected Accounts</label>
           {lateAccounts.length === 0 ? (
             <p className="text-xs text-gray-600 mb-3">No connected accounts yet</p>
          ) : (
            <div className="space-y-2 mb-3">
              {lateAccounts.map((acc, i) => (
                <div key={i} className="flex items-center gap-3 bg-gray-800 rounded-lg px-3 py-2">
                  <span className="text-xs text-violet-300 capitalize font-medium w-24 truncate">{acc.platform}</span>
                  <span className="text-xs text-gray-400 font-mono flex-1 truncate">{acc.account_id}</span>
                  {acc.label && <span className="text-xs text-gray-500 truncate max-w-[100px]">{acc.label}</span>}
                  <button onClick={() => removeAccount(i)} className="text-gray-600 hover:text-red-400 transition-colors flex-shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add new account */}
          <div className="grid grid-cols-3 gap-2 mb-2">
            <select
              value={newAccount.platform}
              onChange={e => setNewAccount(a => ({ ...a, platform: e.target.value }))}
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-2 text-xs focus:outline-none focus:border-violet-500"
            >
              {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <input
              value={newAccount.account_id}
              onChange={e => setNewAccount(a => ({ ...a, account_id: e.target.value }))}
              placeholder="Account ID (acc_...)"
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-2 text-xs focus:outline-none focus:border-violet-500"
            />
            <input
              value={newAccount.label}
              onChange={e => setNewAccount(a => ({ ...a, label: e.target.value }))}
              placeholder="Description (optional)"
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-2 text-xs focus:outline-none focus:border-violet-500"
              />
              </div>
              <button
              onClick={addAccount}
              className="flex items-center gap-1.5 bg-violet-700 hover:bg-violet-600 text-white px-3 py-1.5 rounded-lg text-xs transition-colors"
              >
              <Plus className="w-3 h-3" /> Add Account
              </button>
              <p className="text-xs text-gray-600 mt-2">Account ID is found in Late → Accounts after connecting the platform</p>
        </div>
      </div>

      {/* Save button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </button>
      </div>
      </div>
      )}

      

      {activeTab === "history" && (
        <LatePublishHistory clientId={client.id} />
      )}
    </div>
  );
}