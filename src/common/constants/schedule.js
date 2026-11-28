//ده يعني ميعاد تسليم التقرير الشهري يوم 10 من الشهر نفسه (قيمة مؤقتة، ولازم تتأكدي من الدكتور).
export const MONTHLY_REPORT_DUE_DAY = 10;

export const REMINDER_STEPS = [
  { sentBefore: 0, minOverdueDays: 1, action: "family_reminder" },
  { sentBefore: 1, minOverdueDays: 8, action: "family_reminder" },
  { sentBefore: 2, minOverdueDays: 15, action: "specialist_alert" },
];

export const MEDICAL_REPORT_DUE_DAYS = 14;
export const SCHOOL_REPORT_DUE_DAY = 15;
export const SCHOOL_GRADES_MONTHS = [10, 11, 12, 1, 2, 3, 4, 5, 6];
export const ENROLLMENT_PROOF_MONTH = 10;
export const NURSERY_MIN_AGE_YEARS = 3;