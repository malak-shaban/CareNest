import { getFormByType } from "./forms.util.js";

const SAFETY_DETAILS_MIN_LENGTH = 5;
const NOTES_MAX_LENGTH = 1000;

function isBlank(value) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  );
}

export function validateFormAnswers(formType, answers) {
  const form = getFormByType(formType);
  if (!form) {
    return { valid: false, errors: [{ field: "form_type", message: "Unknown form type" }] };
  }

  if (answers === null || typeof answers !== "object" || Array.isArray(answers)) {
    return { valid: false, errors: [{ field: "form_data", message: "form_data must be an object" }] };
  }

  const errors = [];
  const cleaned = {};
  let needsAttention = false;

  for (const question of form) {
    const raw = answers[question.id];

    if (question.type === "choice") {
      if (isBlank(raw)) {
        errors.push({ field: question.id, message: "This question is required" });
        continue;
      }

      const option = question.options.find((o) => o.value === raw);
      if (!option) {
        errors.push({ field: question.id, message: "Invalid answer" });
        continue;
      }

      cleaned[question.id] = option.value;
      if (option.flag) needsAttention = true;

      const details = question.detailsField;
      if (details && option.value === details.requiredWhen) {
        const text = typeof answers[details.id] === "string" ? answers[details.id].trim() : "";
        if (text.length < SAFETY_DETAILS_MIN_LENGTH) {
          errors.push({
            field: details.id,
            message: `Details are required (at least ${SAFETY_DETAILS_MIN_LENGTH} characters)`,
          });
        } else {
          cleaned[details.id] = text;
        }
      }
    }

    if (question.type === "text") {
      if (isBlank(raw)) continue;

      if (typeof raw !== "string") {
        errors.push({ field: question.id, message: "Must be text" });
        continue;
      }

      const text = raw.trim();
      if (text.length > NOTES_MAX_LENGTH) {
        errors.push({ field: question.id, message: `Too long (max ${NOTES_MAX_LENGTH} characters)` });
        continue;
      }

      cleaned[question.id] = text;
    }
  }

  return { valid: errors.length === 0, errors, cleaned, needsAttention };
}

