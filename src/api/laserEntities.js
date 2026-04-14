import { base44 } from "@/api/base44Client";

// ── Entity References ────────────────────────────────────────────────────────
export const LaserCustomer  = base44.entities.LaserCustomer;
export const HealthForm     = base44.entities.HealthForm;
export const HealthAnswer   = base44.entities.HealthAnswer;
export const Signature      = base44.entities.Signature;
export const Deal           = base44.entities.Deal;
export const Treatment      = base44.entities.Treatment;
export const Appointment    = base44.entities.Appointment;
export const AuditLog       = base44.entities.AuditLog;

// ── Treatment Areas ──────────────────────────────────────────────────────────
export const TREATMENT_AREAS = [
  "גפיים תחתונות / Full Legs",
  "גפיים עליונות / Full Arms",
  "בית השחי / Underarms",
  "ביקיני / Bikini",
  "ברזילאי / Brazilian",
  "פנים / Face",
  "עורף / Nape",
  "בטן / Abdomen",
  "גב / Back",
  "חזה / Chest",
  "גוף מלא / Full Body",
];

export const MACHINE_TYPES = [
  "Diode 808nm",
  "Alexandrite 755nm",
  "Nd:YAG 1064nm",
  "IPL",
  "SHR",
];

// ── Form Status Config ───────────────────────────────────────────────────────
export const FORM_STATUSES = {
  draft:     { label: "טיוטה",   color: "bg-gray-100 text-gray-600",    dot: "bg-gray-400"   },
  sent:      { label: "נשלח",    color: "bg-blue-100 text-blue-700",    dot: "bg-blue-500"   },
  completed: { label: "הושלם",   color: "bg-teal-100 text-teal-700",    dot: "bg-teal-500"   },
  signed:    { label: "חתום",    color: "bg-indigo-100 text-indigo-700",dot: "bg-indigo-500" },
  flagged:   { label: "מסומן",   color: "bg-amber-100 text-amber-700",  dot: "bg-amber-500"  },
  approved:  { label: "מאושר",   color: "bg-green-100 text-green-700",  dot: "bg-green-500"  },
  rejected:  { label: "נדחה",    color: "bg-red-100 text-red-700",      dot: "bg-red-500"    },
};

// ── Question IDs that trigger FLAGGED status if answered YES ─────────────────
export const FLAGGING_QUESTION_IDS = new Set([
  "pregnant", "medications_regular", "skin_disease",
  "roaccutane", "hormonal_issues", "infections",
]);

// ── Full Medical Questionnaire ───────────────────────────────────────────────
export const MEDICAL_QUESTIONS = [
  // General Health
  { id: "chronic_illness",          section: "כללי / General",    he: "האם אתה סובל ממחלה כרונית?",              en: "Chronic illness?",                  flag: false },
  { id: "medical_treatment",        section: "כללי / General",    he: "האם אתה בטיפול רפואי?",                   en: "Under medical treatment?",          flag: false },
  { id: "medications_regular",      section: "כללי / General",    he: "האם אתה נוטל תרופות באופן קבוע?",         en: "Taking medications regularly?",     flag: true  },
  { id: "hormonal_issues",          section: "כללי / General",    he: "האם יש לך בעיות הורמונליות?",             en: "Hormonal problems?",                flag: true  },
  // Skin
  { id: "sensitive_skin",           section: "עור / Skin",        he: "האם עורך רגיש?",                          en: "Sensitive skin?",                   flag: false },
  { id: "pigmentation",             section: "עור / Skin",        he: "האם אתה סובל מפיגמנטציה?",               en: "Pigmentation issues?",              flag: false },
  { id: "scars_wounds",             section: "עור / Skin",        he: "האם יש לך צלקות או פצעים פתוחים?",       en: "Scars or open wounds?",             flag: false },
  { id: "skin_disease",             section: "עור / Skin",        he: "האם אתה סובל ממחלות עור?",                en: "Skin diseases?",                    flag: true  },
  // Laser
  { id: "prev_laser",               section: "לייזר / Laser",     he: "האם עשית טיפולי לייזר/IPL בעבר?",        en: "Previous laser/IPL treatments?",   flag: false },
  { id: "roaccutane",               section: "לייזר / Laser",     he: "האם לקחת רואקוטן ב-6 חודשים האחרונים?",  en: "Roaccutane in last 6 months?",      flag: true  },
  { id: "sun_exposure",             section: "לייזר / Laser",     he: "האם נחשפת לשמש/שיזוף לאחרונה?",          en: "Recent sun/tanning exposure?",      flag: false },
  { id: "tattoos_area",             section: "לייזר / Laser",     he: "האם יש לך קעקועים באזור הטיפול?",        en: "Tattoos in treatment area?",        flag: false },
  { id: "infections",               section: "לייזר / Laser",     he: "האם יש זיהומים באזור הטיפול?",           en: "Infections in treatment area?",     flag: true  },
  // Women
  { id: "pregnant",                 section: "נשים / Women",      he: "האם את בהריון?",                          en: "Are you pregnant?",                 flag: true  },
  { id: "recent_birth",             section: "נשים / Women",      he: "האם ילדת ב-3 חודשים האחרונים?",          en: "Birth in last 3 months?",           flag: false },
  { id: "breastfeeding",            section: "נשים / Women",      he: "האם את מניקה?",                           en: "Breastfeeding?",                    flag: false },
  // Allergies
  { id: "allergies",                section: "אלרגיות / Allergies", he: "האם יש לך אלרגיות?",                   en: "Allergies?",                        flag: false },
  { id: "prev_treatment_reaction",  section: "אלרגיות / Allergies", he: "האם הייתה לך תגובה לטיפולים קודמים?",  en: "Reaction to previous treatments?", flag: false },
];

// ── Client Declarations ──────────────────────────────────────────────────────
export const DECLARATIONS = [
  { id: "accurate_info",    he: "אני מאשר/ת שמסרתי מידע רפואי מדויק",             en: "I confirm I have provided accurate medical information" },
  { id: "understand_risks", he: "אני מבין/ה את הסיכונים שהוסברו לי",              en: "I understand the risks explained to me" },
  { id: "multiple_sessions",he: "אני מבין/ה שנדרשים מספר טיפולים",                en: "I understand multiple treatments are required" },
  { id: "no_guarantee",     he: "אני מבין/ה שהתוצאות אינן מובטחות",               en: "I understand results are not guaranteed" },
  { id: "full_explanation", he: "אני מאשר/ת שקיבלתי הסבר מלא",                   en: "I confirm I received full explanation" },
  { id: "asked_questions",  he: "אני מאשר/ת שהייתה לי הזדמנות לשאול שאלות",       en: "I confirm I had the opportunity to ask questions" },
  { id: "agree_proceed",    he: "אני מסכים/ה להמשיך בטיפול",                      en: "I agree to proceed with treatment" },
];

// ── Deal Status ──────────────────────────────────────────────────────────────
export const DEAL_STATUSES = {
  active:    { label: "פעיל",    color: "bg-green-100 text-green-700"  },
  pending:   { label: "ממתין",   color: "bg-yellow-100 text-yellow-700"},
  completed: { label: "הסתיים",  color: "bg-gray-100 text-gray-600"   },
  cancelled: { label: "בוטל",    color: "bg-red-100 text-red-700"     },
};

// ── Treatment Status ─────────────────────────────────────────────────────────
export const TREATMENT_STATUSES = {
  scheduled:  { label: "מתוכנן",  color: "bg-blue-100 text-blue-700"    },
  completed:  { label: "הושלם",   color: "bg-green-100 text-green-700"  },
  cancelled:  { label: "בוטל",    color: "bg-red-100 text-red-700"      },
  no_show:    { label: "לא הגיע", color: "bg-gray-100 text-gray-600"   },
};

// ── Brand Colors ─────────────────────────────────────────────────────────────
export const ROSE = "#C2748A";
export const ROSE_LIGHT = "#FDF0F3";
export const ROSE_BORDER = "#E8B4C0";
