/**
 * Client-side checks for the auth forms (pure). UX only: the backend
 * re-validates everything and its 422 details win.
 */

export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "300 1234567", "0300-1234567", "+92 300 1234567" -> "+923001234567".
 * Returns null unless it is a 10-digit Pakistani mobile starting with 3.
 */
export function normalizePkMobile(raw: string): string | null {
  let digits = raw.replace(/[\s()-]/g, "");
  if (digits.startsWith("+92")) digits = digits.slice(3);
  else if (digits.startsWith("0092")) digits = digits.slice(4);
  else if (digits.startsWith("92") && digits.length === 12) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return /^3\d{9}$/.test(digits) ? `+92${digits}` : null;
}

function checkEmail(errors: FieldErrors, email: string) {
  if (!email.trim()) errors.email = "Enter your email address.";
  else if (!EMAIL_RE.test(email.trim())) errors.email = "Enter a valid email address.";
}

function checkNameAndPhone(errors: FieldErrors, values: { full_name: string; phone: string }) {
  if (!values.full_name.trim()) errors.full_name = "Enter your full name.";
  if (!values.phone.trim()) errors.phone = "Enter your mobile number.";
  else if (!normalizePkMobile(values.phone)) {
    errors.phone = "Enter a 10-digit mobile number, e.g. 300 1234567.";
  }
}

export function validateProfile(values: { full_name: string; phone: string }): FieldErrors {
  const errors: FieldErrors = {};
  checkNameAndPhone(errors, values);
  return errors;
}

export function validateLogin(values: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  checkEmail(errors, values.email);
  if (!values.password) errors.password = "Enter your password.";
  return errors;
}

export function validateRegister(values: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  terms: boolean;
}): FieldErrors {
  const errors: FieldErrors = {};
  checkNameAndPhone(errors, values);
  checkEmail(errors, values.email);
  if (!values.password) errors.password = "Choose a password.";
  else if (values.password.length < 8) errors.password = "Use at least 8 characters.";
  if (!values.terms) errors.terms = "Please accept the terms to continue.";
  return errors;
}
