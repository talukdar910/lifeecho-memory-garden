// Registration rules, the same as on the website: every field is required.

export const MIN_PASSWORD_LENGTH = 8;

export interface SignupInput {
  fullName: string;
  email: string;
  password: string;
  /** YYYY-MM-DD, or empty when not chosen yet. */
  dateOfBirth: string;
  country: string;
}

export function isEmail(value: string): boolean {
  return /^\S+@\S+\.\S+$/.test(value.trim());
}

export function birthDateProblem(value: string, today = new Date()): string | null {
  if (!value) return "Please enter your date of birth.";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "Please enter a valid date.";
  if (date > today) return "Date of birth can't be in the future.";
  if (date.getUTCFullYear() < 1900) return "Please enter a valid date of birth.";
  return null;
}

/** The first thing still wrong with a registration, or null when it can be sent. */
export function signupProblem(input: SignupInput, today = new Date()): string | null {
  if (!input.fullName.trim()) return "Please enter your full name.";
  if (!isEmail(input.email)) return "Please enter a valid email address.";
  if (input.password.length < MIN_PASSWORD_LENGTH) return `Passwords need at least ${MIN_PASSWORD_LENGTH} characters.`;
  const birth = birthDateProblem(input.dateOfBirth, today);
  if (birth) return birth;
  if (!input.country) return "Please choose your country.";
  return null;
}

/** A calendar date as YYYY-MM-DD in the phone's own timezone. */
export function toDateOnly(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
