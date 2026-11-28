import { FORM_TYPES } from "../../common/constants/forms.js";

const opt = (value, label, flag = false) => ({ value, label, flag });

const under6 = [
  {
    id: "general_health",
    label: "الحالة الصحية العامة خلال الشهر",
    type: "choice",
    options: [
      opt("excellent", "ممتازة"),
      opt("normal", "عادية"),
      opt("minor_illness", "تعب أو عدوى بسيطة"),
      opt("serious_concern", "مرض أو عرض مقلق", true),
    ],
  },
  {
    id: "medical_followup",
    label: "الانتظام في التطعيمات أو المتابعات الطبية",
    type: "choice",
    options: [
      opt("on_time", "نعم، في مواعيدها"),
      opt("none_due", "لا يوجد موعد هذا الشهر"),
      opt("delayed", "تأخرنا لسبب", true),
    ],
  },
  {
    id: "nutrition",
    label: "التغذية والشهية",
    type: "choice",
    options: [
      opt("good", "جيدة ومستقرة"),
      opt("fluctuating", "متذبذبة"),
      opt("very_poor", "ضعيفة جداً أو فقدان وزن ملحوظ", true),
    ],
  },
  {
    id: "sleep_activity",
    label: "النوم والنشاط والحركة",
    type: "choice",
    options: [
      opt("normal", "طبيعي ومناسب لسنه"),
      opt("lethargy_or_anxiety", "خمول أو قلق زائد"),
      opt("noticed_change", "ملاحظة تغير في الحركة أو الكلام", true),
    ],
  },
  {
    id: "emotional_state",
    label: "الوضع النفسي والاندماج داخل الأسرة",
    type: "choice",
    options: [
      opt("calm", "هادئ ومتفاعل"),
      opt("irritable", "عصبية أو بكاء زائد"),
      opt("withdrawn_or_tense", "انطواء أو توتر", true),
    ],
  },
  {
    id: "safety_concern",
    label: "هل حصل أي شيء يقلقك على سلامة الطفل؟",
    type: "choice",
    options: [opt("no", "لا"), opt("yes", "نعم", true)],
    detailsField: { id: "safety_details", requiredWhen: "yes" },
  },
  { id: "notes", label: "ملاحظات إضافية من الأسرة", type: "text", required: false },
];

const sixPlus = [
  {
    id: "school_attendance",
    label: "الانتظام الدراسي والمذاكرة",
    type: "choice",
    options: [
      opt("regular", "منتظم ومستقر"),
      opt("minor_absence", "تأخر أو غياب بسيط"),
      opt("frequent_absence_or_decline", "غياب متكرر أو تراجع ملحوظ", true),
    ],
  },
  {
    id: "general_health",
    label: "الحالة الصحية العامة",
    type: "choice",
    options: [
      opt("good", "جيدة"),
      opt("temporary_illness", "تعب عابر"),
      opt("needs_followup", "يحتاج متابعة طبية أو دواء مستمر", true),
    ],
  },
  {
    id: "emotional_state",
    label: "الحالة النفسية والمزاجية",
    type: "choice",
    options: [
      opt("stable", "مستقر ومبسوط"),
      opt("temporary_stress", "قلق أو ضغط امتحانات أو زعل مؤقت"),
      opt("persistent_distress", "حزن مستمر أو غضب حاد أو انعزال", true),
    ],
  },
  {
    id: "relationships",
    label: "العلاقة مع الأسرة والأصدقاء وزملاء المدرسة",
    type: "choice",
    options: [
      opt("good", "جيدة وطبيعية"),
      opt("minor_conflicts", "خلافات بسيطة عادية"),
      opt("serious_problems", "مشاكل في المدرسة أو تنمر أو صدام مستمر", true),
    ],
  },
  {
    id: "safety_concern",
    label: "هل حصل أي شيء يقلقك على سلامة الطفل؟",
    type: "choice",
    options: [opt("no", "لا"), opt("yes", "نعم", true)],
    detailsField: { id: "safety_details", requiredWhen: "yes" },
  },
  { id: "notes", label: "ملاحظات إضافية من الأسرة", type: "text", required: false },
];

const FORMS = {
  [FORM_TYPES.UNDER_6]: under6,
  [FORM_TYPES.SIX_PLUS]: sixPlus,
};

export { FORMS };