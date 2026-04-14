import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { X, Globe, FileText, AlignLeft, Loader2, Users, Image, Zap, MapPin, Tag } from "lucide-react";

const CATEGORY_LABELS = {
  promotion: "מבצע / הנחה",
  educational: "תוכן חינוכי",
  news: "חדשות",
  seasonal: "עונתי / חגים",
  tips: "טיפים",
  customer_story: "סיפור לקוח",
  brand_values: "ערכי מותג",
  press_release: "הודעה לעיתונות",
  field_report: "דיווח מהשטח",
  competitors: "מתחרים",
  other: "אחר"
};

export default function AddKnowledgeModal({ clientId, onClose, onSave, knowledge, client }) {
  const isEditing = !!knowledge;
  const [sourceType, setSourceType] = useState(knowledge?.source_type || "url");
  const [url, setUrl] = useState(knowledge?.source_url || "");
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState(knowledge?.title || "");
  const [manualText, setManualText] = useState(knowledge?.manual_text || "");
  const [loading, setLoading] = useState(false);
  const [imageUrls, setImageUrls] = useState(knowledge?.manual_text || "");
  const [contentCategory, setContentCategory] = useState(knowledge?.content_category || "");
  const [tags, setTags] = useState(knowledge?.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [validFrom, setValidFrom] = useState(knowledge?.valid_from?.slice(0, 10) || "");
  const [validUntil, setValidUntil] = useState(knowledge?.valid_until?.slice(0, 10) || "");
  const [generateMode, setGenerateMode] = useState("manual"); // "manual" | "auto"
  const [aiGenerating, setAiGenerating] = useState(false);

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) { setTags(prev => [...prev, t]); setTagInput(""); }
  };

  const handleSave = async () => {
    setLoading(true);
    let data = {
      client_id: clientId,
      source_type: sourceType,
      title,
      content_category: contentCategory || undefined,
      tags: tags.length > 0 ? tags : undefined,
      valid_from: validFrom || undefined,
      valid_until: validUntil || undefined,
    };
    let extractedContent = "";

    if (sourceType === "url") {
      data.source_url = url;
      try {
        const res = await base44.integrations.Core.InvokeLLM({
          prompt: `Visit this website and extract key information about the business, brand, products/services, tone of voice, and any relevant content for social media marketing: ${url}`,
          add_context_from_internet: true,
          response_json_schema: {
            type: "object",
            properties: {
              summary: { type: "string" },
              brand_info: { type: "string" },
              key_topics: { type: "string" }
            }
          }
        });
        extractedContent = `${res.summary || ""}\n${res.brand_info || ""}\n${res.key_topics || ""}`.trim();
      } catch(e) {
        extractedContent = `מקור: ${url}`;
      }
      data.extracted_content = extractedContent;
    } else if (sourceType === "document" && file) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      data.file_url = file_url;
      data.file_name = file.name;
      try {
        const res = await base44.integrations.Core.ExtractDataFromUploadedFile({
          file_url,
          json_schema: { type: "object", properties: { content: { type: "string" } } }
        });
        extractedContent = res.output?.content || "קובץ הועלה";
      } catch(e) {
        extractedContent = "קובץ הועלה: " + file.name;
      }
      data.extracted_content = extractedContent;
    } else if (sourceType === "manual_text") {
      data.manual_text = manualText;
      data.extracted_content = manualText;
    } else if (sourceType === "competitors") {
      data.manual_text = manualText;
      data.extracted_content = manualText;
    } else if (sourceType === "images") {
      data.manual_text = imageUrls;
      data.extracted_content = `תמונות: ${imageUrls}`;
    } else if (sourceType === "campaigns") {
      data.manual_text = manualText;
      data.extracted_content = manualText;
    }

    if (isEditing) {
      await base44.entities.BrandKnowledge.update(knowledge.id, data);
    } else {
      await base44.entities.BrandKnowledge.create(data);
    }
    onSave();
  };

  const generateFromKnowledge = async () => {
    setAiGenerating(true);
    try {
      const knowledge = await base44.entities.BrandKnowledge.filter({ client_id: clientId }, "-created_date", 10);
      const knowledgeContext = knowledge
        .map(k => k.extracted_content || k.manual_text || "")
        .filter(Boolean)
        .join("\n\n");
      
      const brandProfile = client?.brand_profile_summary || "";
      const prompt = `על בסיס המידע הבא על המותג והמאגר הידע שלו, צור הנחיות מובנות לכתיבת תוכן סוציאלי:

מאגר ידע:
${knowledgeContext || "לא סופק"}

ספר המותג:
${brandProfile || "לא סופק"}

צור הנחיות קוהרנטיות וברורות שמשלבות את כל המידע הזה בצורה מוגדרת ומעשית.`;

      const res = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: { guidelines: { type: "string" } }
        }
      });

      setManualText(res.guidelines || "");
      setTitle("הנחיות מותג מחדשות");
      setGenerateMode("manual");
    } catch (e) {
      console.error("Failed to generate guidelines:", e);
    } finally {
      setAiGenerating(false);
    }
  };

  const types = [
    { key: "url", label: "אתר", icon: Globe },
    { key: "document", label: "מסמך", icon: FileText },
    { key: "manual_text", label: "הנחיות", icon: AlignLeft },
    { key: "competitors", label: "מתחרים", icon: Users },
    { key: "images", label: "תמונות", icon: Image },
    { key: "campaigns", label: "מבצעים", icon: Zap },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#141b2b] border border-white/5 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-900 border-b border-white/5 px-5 py-4 flex items-center justify-between">
            <h2 className="font-bold text-white">{isEditing ? "ערוך מקור ידע" : "הוסף מקור ידע"}</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
          </div>

        <div className="p-5 space-y-5">
          {/* Type selector */}
          <div className="grid grid-cols-6 gap-1.5">
            {types.map(t => (
              <button
                key={t.key}
                onClick={() => setSourceType(t.key)}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-lg border text-xs font-medium transition-all
                  ${sourceType === t.key ? "border-violet-600 bg-violet-900/20 text-violet-300" : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"}`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>

          {/* Title */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">כותרת / תיאור</label>
            <input value={title} onChange={e => setTitle(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600" />
          </div>

          {/* Category */}
          <div>
            <label className="text-xs text-gray-400 mb-1.5 block">קטגוריית תוכן</label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <button key={key} type="button" onClick={() => setContentCategory(key)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium text-right transition-all ${
                    contentCategory === key
                      ? "border-violet-500 bg-violet-900/30 text-violet-300"
                      : "border-gray-700 text-gray-500 hover:border-gray-600 hover:text-gray-300"
                  }`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Source-specific fields */}
          {sourceType === "url" && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">כתובת URL</label>
              <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..."
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600" />
              <p className="text-xs text-gray-600 mt-1">המערכת תשאב מידע מהאתר אוטומטית</p>
            </div>
          )}

          {sourceType === "document" && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">העלה קובץ</label>
              <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={e => setFile(e.target.files[0])}
                className="w-full text-sm text-gray-400 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none" />
            </div>
          )}

          {(sourceType === "manual_text" || sourceType === "competitors" || sourceType === "campaigns") && (
            <div className="space-y-3">
              {sourceType === "manual_text" && (
                <div className="flex gap-2 bg-gray-800 p-2 rounded-lg">
                  <button
                    onClick={() => setGenerateMode("manual")}
                    className={`flex-1 text-xs font-medium px-2 py-1.5 rounded transition-all ${
                      generateMode === "manual"
                        ? "bg-violet-600 text-white"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    כתיבה חופשית
                  </button>
                  <button
                    onClick={() => setGenerateMode("auto")}
                    className={`flex-1 text-xs font-medium px-2 py-1.5 rounded transition-all ${
                      generateMode === "auto"
                        ? "bg-violet-600 text-white"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    AI על בסיס מאגר
                  </button>
                </div>
              )}

              {sourceType === "manual_text" && generateMode === "auto" && (
                <button
                  onClick={generateFromKnowledge}
                  disabled={aiGenerating}
                  className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  {aiGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  {aiGenerating ? "יוצר הנחיות..." : "צור הנחיות מ-AI"}
                </button>
              )}

              <div>
                <label className="text-xs text-gray-400 mb-1 block">
                  {sourceType === "competitors" ? "מידע על מתחרים" : sourceType === "campaigns" ? "מידע על מבצעים" : "הנחיות ותוכן"}
                </label>
                <textarea value={manualText} onChange={e => setManualText(e.target.value)} rows={5}
                  placeholder={
                    sourceType === "competitors" ? "תאר את המתחרים העיקריים..." :
                    sourceType === "campaigns" ? "תאר מבצעים עדכניים או עתידיים..." :
                    "הכנס כאן הנחיות, מידע על המותג, נושאים לתוכן..."
                  }
                  className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600 resize-none" />
              </div>
            </div>
          )}

          {sourceType === "images" && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">קישורי תמונות</label>
              <textarea value={imageUrls} onChange={e => setImageUrls(e.target.value)} rows={4}
                placeholder="הכנס קישורי תמונות (כל קישור בשורה נפרדת)..."
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600 resize-none" />
            </div>
          )}

          {/* Validity dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">תקף מ-</label>
              <input type="date" value={validFrom} onChange={e => setValidFrom(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">תקף עד-</label>
              <input type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600" />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">תגיות</label>
            <div className="flex gap-2">
              <input value={tagInput} onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                placeholder="הוסף תגית ולחץ Enter"
                className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-600" />
              <button type="button" onClick={addTag} className="px-3 py-2 bg-gray-800 border border-gray-700 text-gray-400 rounded-lg hover:text-white transition-colors">
                <Tag className="w-4 h-4" />
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {tags.map(tag => (
                  <span key={tag} className="flex items-center gap-1 bg-violet-900/40 border border-violet-700/40 text-violet-300 text-xs px-2.5 py-1 rounded-full">
                    {tag}
                    <button type="button" onClick={() => setTags(prev => prev.filter(t => t !== tag))}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-gray-800 px-5 py-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white">ביטול</button>
          <button
            onClick={handleSave}
            disabled={loading || (sourceType === "url" && !url) || (["manual_text","competitors","campaigns"].includes(sourceType) && !manualText) || (sourceType === "images" && !imageUrls)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? (isEditing ? "משדכן..." : "שואב מידע...") : (isEditing ? "עדכן" : "שמור")}
          </button>
        </div>
      </div>
    </div>
  );
}