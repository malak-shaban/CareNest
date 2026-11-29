const SCHOOL_LABELS = {
  exam_grades: "درجات الامتحانات",
  enrollment_proof: "إثبات القيد",
};

const MEDICAL_LABELS = {
  checkup: "الكشف الطبي الدوري",
  diagnosis: "تشخيص الطبيب",
};

export function describeReport({ type, subtype, formData }) {
  if (type === "family_monthly") return "التقرير الشهري";
  if (type === "school") return SCHOOL_LABELS[subtype] ?? "التقرير المدرسي";
  if (type === "medical") {
    if (subtype === "vaccine") {
      const name = formData?.vaccine_name;
      return name ? `إثبات التطعيم (${name})` : "إثبات التطعيم";
    }
    return MEDICAL_LABELS[subtype] ?? "التقرير الطبي";
  }
  return "التقرير";
}