import { FORM_AGE_THRESHOLD_YEARS, FORM_TYPES } from "../../common/constants/forms.js";
import { calculateAgeInYears } from "../../common/utils/age.js";
import { FORMS } from "./forms.config.js";

export function getFormTypeForAge(ageInYears) {
  return ageInYears < FORM_AGE_THRESHOLD_YEARS ? FORM_TYPES.UNDER_6 : FORM_TYPES.SIX_PLUS;
}

export function getFormTypeForChild(birthDate, periodMonth) {
  const age = calculateAgeInYears(birthDate, periodMonth);
  return getFormTypeForAge(age);
}

export function getFormByType(formType) {
  return FORMS[formType] || null;
}
export function toPublicForm(form) {
  return form.map((q) => ({
    id: q.id,
    label: q.label,
    type: q.type,
    required: q.required !== false,
    options: q.options?.map(({ value, label }) => ({ value, label })),
    detailsField: q.detailsField
      ? { id: q.detailsField.id, requiredWhen: q.detailsField.requiredWhen }
      : undefined,
  }));
}