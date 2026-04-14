/**
 * Central AI model registry and smart selection.
 * All image/video generation routes through here.
 * Models are only offered if the required API key is stored in localStorage.
 */

// ─── Image Models ────────────────────────────────────────────────────────────

export const IMAGE_MODELS = [
  {
    id: "krea/flux-1-schnell",
    service: "krea",
    fn: "generateKreaImage",
    fnParam: "model",
    fnValue: "flux-1-schnell",
    label: "Krea · Flux Schnell",
    badge: "⚡ מהיר",
    description: "20 תמונות/יום חינם — הכי מהיר",
    quality: "fast",
    requiresKey: "krea",
  },
  {
    id: "krea/flux-1-dev",
    service: "krea",
    fn: "generateKreaImage",
    fnParam: "model",
    fnValue: "flux-1-dev",
    label: "Krea · Flux Dev",
    badge: "✦ איכותי",
    description: "איכות גבוהה — מאוזן",
    quality: "high",
    requiresKey: "krea",
  },
  {
    id: "krea/flux-1-pro",
    service: "krea",
    fn: "generateKreaImage",
    fnParam: "model",
    fnValue: "flux-1-pro",
    label: "Krea · Flux Pro",
    badge: "★ פרו",
    description: "מקסימום איכות — Flux Pro",
    quality: "max",
    requiresKey: "krea",
  },
  {
    id: "openai/dall-e-3",
    service: "openai",
    fn: "generateOpenAIImage",
    fnParam: "model",
    fnValue: "dall-e-3",
    label: "OpenAI · DALL·E 3",
    badge: "🟢 DALL-E",
    description: "15 תמונות/חודש חינם — מעולה לפרומפטים בשפה טבעית",
    quality: "high",
    requiresKey: "openai",
  },
  {
    id: "stability/core",
    service: "stability",
    fn: "generateStabilityImage",
    fnParam: "model",
    fnValue: "core",
    label: "Stability · Core",
    badge: "🔵 SD",
    description: "3 קרדיטים/תמונה — מהיר",
    quality: "fast",
    requiresKey: "stability",
  },
  {
    id: "stability/ultra",
    service: "stability",
    fn: "generateStabilityImage",
    fnParam: "model",
    fnValue: "ultra",
    label: "Stability · Ultra",
    badge: "🔵 SD Ultra",
    description: "8 קרדיטים/תמונה — מקסימום איכות",
    quality: "max",
    requiresKey: "stability",
  },
  {
    id: "leonardo/phoenix",
    service: "leonardo",
    fn: "generateLeonardoImage",
    fnParam: "model",
    fnValue: "phoenix",
    label: "Leonardo · Phoenix",
    badge: "🟠 Leo",
    description: "150 קרדיטים/יום חינם — מצויין לאמנות",
    quality: "high",
    requiresKey: "leonardo",
  },
  {
    id: "gemini/flash-image",
    service: "gemini",
    fn: "generateGeminiImage",
    label: "Google Gemini",
    badge: "✍ טקסט בתמונה",
    description: "מחירים ועברית ישירות בתמונה — אידיאלי למודעות",
    quality: "ad",
    requiresKey: "gemini",
  },
  {
    id: "krea/nano-banana",
    service: "krea",
    fn: "generateKreaImage",
    fnParam: "model",
    fnValue: "nano-banana",
    label: "Krea · Nano Banana",
    badge: "🧠 חכם",
    description: "המודל החכם ביותר של Krea — איכות גבוהה",
    quality: "high",
    requiresKey: "krea",
  },
  {
    id: "krea/nano-banana-pro",
    service: "krea",
    fn: "generateKreaImage",
    fnParam: "model",
    fnValue: "nano-banana-pro",
    label: "Krea · Nano Banana Pro",
    badge: "🧠 פרו",
    description: "המודל החכם ביותר של Krea — מקסימום איכות",
    quality: "max",
    requiresKey: "krea",
  },
  {
    id: "base44",
    service: "base44",
    fn: null, // handled separately in component
    label: "Base44 AI",
    badge: "∞ חינם",
    description: "ללא מפתח — תמיד זמין",
    quality: "standard",
    requiresKey: null,
  },
];

// ─── Video Models ─────────────────────────────────────────────────────────────

export const VIDEO_MODELS = [
  // ── Google Veo 3.1 — primary ──
  {
    id: "krea/veo-3.1",
    service: "krea",
    fn: "generateKreaVideo",
    kreaModel: "veo-3.1",
    label: "Google Veo 3.1",
    badge: "🎬 Veo 3",
    description: "מודל הוידאו המתקדם של Google — 6 שניות, איכות קולנועית",
    maxDuration: 8,
    quality: "best",
    requiresKey: "krea",
    supportsImage: false,
  },
  // ── Kling series — fallback ──
  {
    id: "krea/kling-2.5",
    service: "krea",
    fn: "generateKreaVideo",
    kreaModel: "kling-2.5",
    label: "Kling v2.5",
    badge: "🏆 הכי חדש",
    description: "הדגם הכי חדש של Kling — הכי קרוב לריאל",
    maxDuration: 10,
    quality: "best",
    requiresKey: "krea",
    supportsImage: true,
  },
  {
    id: "krea/kling-2",
    service: "krea",
    fn: "generateKreaVideo",
    kreaModel: "kling-2",
    label: "Kling v2 Master",
    badge: "★ 10s",
    description: "10 שניות — איכות מקסימלית, תנועה קולנועית",
    maxDuration: 10,
    quality: "max",
    requiresKey: "krea",
    supportsImage: true,
  },
  {
    id: "krea/kling-1.6",
    service: "krea",
    fn: "generateKreaVideo",
    kreaModel: "kling-1.6",
    label: "Kling v1.6",
    badge: "✦ 10s",
    description: "10 שניות — מהיר, מאוזן",
    maxDuration: 10,
    quality: "high",
    requiresKey: "krea",
    supportsImage: true,
  },
  {
    id: "krea/kling-1.5",
    service: "krea",
    fn: "generateKreaVideo",
    kreaModel: "kling-1.5",
    label: "Kling v1.5",
    badge: "⚡ חסכוני",
    description: "10 שניות — חסכוני בקרדיטים",
    maxDuration: 10,
    quality: "standard",
    requiresKey: "krea",
    supportsImage: true,
  },
  {
    id: "krea/kling-1.0",
    service: "krea",
    fn: "generateKreaVideo",
    kreaModel: "kling-1.0",
    label: "Kling v1.0",
    badge: "⚡ 5s",
    description: "5 שניות — הכי מהיר",
    maxDuration: 5,
    quality: "fast",
    requiresKey: "krea",
    supportsImage: true,
  },
  // ── Runway ──
  {
    id: "runway/gen4_turbo",
    service: "runway",
    fn: "generateRunwayVideo",
    label: "Runway Gen4 Turbo",
    badge: "🎬 סינמטי",
    description: "5-10 שניות — קולנועי, עומק שדה",
    maxDuration: 10,
    quality: "cinematic",
    requiresKey: "runway",
    supportsImage: true,
  },
];

// ─── Availability Helpers ─────────────────────────────────────────────────────

/** Returns only image models that the user can use (key available or free). */
export function availableImageModels(storedKeys) {
  return IMAGE_MODELS.filter(m => !m.requiresKey || !!storedKeys[m.requiresKey]);
}

/** Returns only video models that the user can use. */
export function availableVideoModels(storedKeys) {
  return VIDEO_MODELS.filter(m => !m.requiresKey || !!storedKeys[m.requiresKey]);
}

// ─── Smart Selectors ──────────────────────────────────────────────────────────

/**
 * Auto-select the best image model given available keys and desired quality.
 * @param {object} storedKeys  - from getStoredApiKeys()
 * @param {"fast"|"high"|"max"} quality
 */
export function selectImageModel(storedKeys, quality = "fast") {
  const hasKrea      = !!storedKeys.krea;
  const hasOpenAI    = !!storedKeys.openai;
  const hasStability = !!storedKeys.stability;
  const hasLeonardo  = !!storedKeys.leonardo;
  const hasGemini    = !!storedKeys.gemini;

  // No external keys — use Base44
  if (!hasKrea && !hasOpenAI && !hasStability && !hasLeonardo && !hasGemini) {
    return IMAGE_MODELS.find(m => m.id === "base44");
  }

  // Gemini only for ad quality (Hebrew text / prices in image)
  if (quality === "ad" && hasGemini) return IMAGE_MODELS.find(m => m.id === "gemini/flash-image");

  if (quality === "max") {
    if (hasKrea)      return IMAGE_MODELS.find(m => m.id === "krea/flux-1-pro");
    if (hasStability) return IMAGE_MODELS.find(m => m.id === "stability/ultra");
    if (hasOpenAI)    return IMAGE_MODELS.find(m => m.id === "openai/dall-e-3");
    if (hasLeonardo)  return IMAGE_MODELS.find(m => m.id === "leonardo/phoenix");
  }

  if (quality === "high") {
    if (hasKrea)      return IMAGE_MODELS.find(m => m.id === "krea/flux-1-dev");
    if (hasOpenAI)    return IMAGE_MODELS.find(m => m.id === "openai/dall-e-3");
    if (hasLeonardo)  return IMAGE_MODELS.find(m => m.id === "leonardo/phoenix");
    if (hasStability) return IMAGE_MODELS.find(m => m.id === "stability/core");
  }

  // fast / default
  if (hasKrea)      return IMAGE_MODELS.find(m => m.id === "krea/flux-1-schnell");
  if (hasLeonardo)  return IMAGE_MODELS.find(m => m.id === "leonardo/phoenix");
  if (hasOpenAI)    return IMAGE_MODELS.find(m => m.id === "openai/dall-e-3");
  if (hasStability) return IMAGE_MODELS.find(m => m.id === "stability/core");
  return IMAGE_MODELS.find(m => m.id === "base44");
}

/**
 * Auto-select the best video model.
 * Prefers Kling v2.5 (best quality), falls back gracefully.
 */
export function selectVideoModel(storedKeys, { videoTab, manualModelId } = {}) {
  const hasKrea   = !!storedKeys.krea;
  const hasRunway = !!storedKeys.runway;
  const isImageTab = videoTab === "image";

  if (!hasKrea && !hasRunway) return null;

  // Manual override from UI picker
  if (manualModelId) {
    const found = VIDEO_MODELS.find(m => m.id === manualModelId);
    if (found && (!found.requiresKey || storedKeys[found.requiresKey])) return found;
  }

  if (!hasKrea) return VIDEO_MODELS.find(m => m.id === "runway/gen4_turbo");

  // Krea available — Veo 3.1 is primary for text-to-video
  if (isImageTab) {
    // Image-to-video: Veo 3.1 doesn't support image input → use Kling v2.5
    return VIDEO_MODELS.find(m => m.id === "krea/kling-2.5");
  }

  // Text-to-video: Veo 3.1 first
  return VIDEO_MODELS.find(m => m.id === "krea/veo-3.1");
}
