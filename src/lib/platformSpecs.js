/**
 * PLATFORM_SPECS — מקור האמת היחיד לכל מגבלות ומאפייני פלטפורמות.
 * משמש גם בפרונטאנד (GeneratePostModal, ClientPostsTab) וגם בתיעוד לפונקציות הבקאנד.
 * הבקאנד (Deno) לא יכול לייבא מכאן — יש להעתיק את הקבועים לכל entry.ts בנפרד.
 */
export const PLATFORM_SPECS = {
  instagram: {
    limit: "עד 220 תווים — פתיח + עובדה + קריאה לפעולה",
    maxChars: 220,
    hashtagLimit: 30,
    mediaRequired: true,
    aspectRatios: { feed: "1:1", story: "9:16", reel: "9:16" },
    supports: ["feed", "story", "reel"],
  },
  facebook: {
    limit: "עד 300 תווים — מותר storytelling קצר",
    maxChars: 300,
    hashtagLimit: 10,
    mediaRequired: false,
    aspectRatios: { feed: "1.91:1", story: "9:16", reel: "9:16" },
    supports: ["feed", "story", "reel"],
  },
  twitter: {
    limit: "עד 240 תווים כולל הכל",
    maxChars: 240,
    hashtagLimit: 2,
    mediaRequired: false,
    aspectRatios: { feed: "16:9" },
    supports: ["feed"],
  },
  tiktok: {
    limit: "עד 150 תווים — חייב לפתוח חזק",
    maxChars: 150,
    hashtagLimit: 5,
    mediaRequired: true,
    aspectRatios: { reel: "9:16" },
    supports: ["reel"],
  },
  linkedin: {
    limit: "עד 300 תווים — מקצועי עם נתון ספציפי",
    maxChars: 300,
    hashtagLimit: 5,
    mediaRequired: false,
    aspectRatios: { feed: "1.91:1" },
    supports: ["feed"],
  },
  telegram: {
    limit: "עד 1000 תווים",
    maxChars: 1000,
    hashtagLimit: 0,
    mediaRequired: false,
    aspectRatios: { feed: null },
    supports: ["feed"],
  },
};

/** פלטפורמות שדורשות מדיה (תמונה/וידאו) — פוסט ללא מדיה נדחה */
export const MEDIA_REQUIRED_PLATFORMS = Object.entries(PLATFORM_SPECS)
  .filter(([, s]) => s.mediaRequired)
  .map(([k]) => k);

/** מחזיר את מגבלת התווים בעברית לשימוש בפרומפט ה-LLM */
export function getPlatformLimit(platform) {
  return PLATFORM_SPECS[platform]?.limit ?? "עד 250 תווים";
}

/** מחזיר את מספר התווים המקסימלי */
export function getPlatformMaxChars(platform) {
  return PLATFORM_SPECS[platform]?.maxChars ?? 250;
}
