import { FORM_AGE_THRESHOLD_YEARS } from "../../common/constants/forms.js";
import {
  SCHOOL_GRADES_MONTHS,
  ENROLLMENT_PROOF_MONTH,
  NURSERY_MIN_AGE_YEARS,
} from "../../common/constants/schedule.js";

export function schoolStageForAge(ageInYears) {
  if (ageInYears >= FORM_AGE_THRESHOLD_YEARS) return "school";
  if (ageInYears >= NURSERY_MIN_AGE_YEARS) return "nursery";
  return "none";
}

export function schoolSubtypesDue(stage, month) {
  if (stage === "none") return [];

  const subtypes = [];
  if (month === ENROLLMENT_PROOF_MONTH) subtypes.push("enrollment_proof");
  if (stage === "school" && SCHOOL_GRADES_MONTHS.includes(month)) {
    subtypes.push("exam_grades");
  }
  return subtypes;
}