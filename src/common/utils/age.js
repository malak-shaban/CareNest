export function calculateAgeInYears(birthDate, atDate) {
  const birth = new Date(birthDate);
  const at = new Date(atDate);

  let age = at.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = at.getUTCMonth() - birth.getUTCMonth();

  if (monthDiff < 0 || (monthDiff === 0 && at.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }

  return age;
}