/**
 * Shared field-level validation helpers for PocketPromise loan and payment forms.
 * Every validator returns either `null` (valid) or `{ key, params }` for localized i18n lookup.
 */

export const MAX_PROOF_COUNT = 3;
export const MAX_PROOF_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_LOAN_AMOUNT = 100_000_000;
export const MAX_NOTES_LENGTH = 500;
export const MAX_PAYMENT_NOTE_LENGTH = 200;
export const MOBILE_DIGIT_LENGTH = 10;

export const ALLOWED_PROOF_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const LOCAL_PART_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const TLD_RE = /^[a-zA-Z]{2,24}$/;
const MOBILE_EXACT_RE = /^\d{10}$/;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DECIMAL_RE = /^\d+(\.\d{1,2})?$/;

/**
 * Keeps only digits for a 10-digit mobile number input (strips leading +91/91 on 12-digit paste).
 */
export function sanitizeMobileInput(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(0, MOBILE_DIGIT_LENGTH);
}

export function validateDebtor(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { key: 'validation.debtorRequired' };
  if (trimmed.length < 2) return { key: 'validation.debtorMin', params: { min: 2 } };
  if (trimmed.length > 80) return { key: 'validation.debtorMax', params: { max: 80 } };
  return null;
}

export function validateAmount(raw, maxAmount = MAX_LOAN_AMOUNT) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { key: 'validation.amountRequired' };
  if (!DECIMAL_RE.test(trimmed)) return { key: 'validation.amountInvalid' };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 1) return { key: 'validation.amountMin' };
  if (num > maxAmount) {
    return {
      key: 'validation.amountMax',
      params: { max: maxAmount.toLocaleString('en-IN') },
    };
  }
  return null;
}

export function validateDueDate(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { key: 'validation.dueDateRequired' };
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return { key: 'validation.dueDateInvalid' };

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2000 || year > 2100) return { key: 'validation.dueDateRange' };

  const parsed = new Date(Date.UTC(year, month - 1, day));
  const isValidCalendarDate =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;

  return isValidCalendarDate ? null : { key: 'validation.dueDateInvalid' };
}

export function isPastDueDate(raw) {
  if (validateDueDate(raw)) return false;
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  return raw < todayIso;
}

export function validatePhone(raw, { required = false } = {}) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return required ? { key: 'validation.phoneRequired' } : null;
  return MOBILE_EXACT_RE.test(trimmed) ? null : { key: 'validation.phoneInvalid' };
}

/**
 * Builds a direct WhatsApp chat URL pre-filled with the reminder message.
 */
export function buildWhatsAppUrl(phone, message, countryCode = '91') {
  const digits = sanitizeMobileInput(phone);
  const cc = String(countryCode || '91').replace(/\D/g, '') || '91';
  const text = encodeURIComponent(String(message ?? '').trim());
  return `https://wa.me/${cc}${digits}?text=${text}`;
}

export function validateEmail(raw, { required = false } = {}) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return required ? { key: 'validation.emailRequired' } : null;
  if (trimmed.length > 254 || /\s/.test(trimmed)) return { key: 'validation.emailInvalid' };

  const parts = trimmed.split('@');
  if (parts.length !== 2) return { key: 'validation.emailInvalid' };

  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !LOCAL_PART_RE.test(local)
  ) {
    return { key: 'validation.emailInvalid' };
  }

  if (!domain || domain.length > 253 || domain.includes('..')) {
    return { key: 'validation.emailInvalid' };
  }

  const labels = domain.split('.');
  if (labels.length < 2) return { key: 'validation.emailInvalid' };
  if (labels.some((label) => !DOMAIN_LABEL_RE.test(label))) {
    return { key: 'validation.emailInvalid' };
  }

  const tld = labels[labels.length - 1];
  return TLD_RE.test(tld) ? null : { key: 'validation.emailInvalid' };
}

export function validateNotes(raw, maxLength = MAX_NOTES_LENGTH) {
  const value = String(raw ?? '');
  if (value.length > maxLength) {
    return { key: 'validation.notesMax', params: { max: maxLength } };
  }
  return null;
}

export function validateChannels(channels) {
  if (!Array.isArray(channels) || channels.length === 0) {
    return { key: 'validation.channelsRequired' };
  }
  return null;
}

/**
 * Validates newly picked proof image files before compression.
 * @param {File[]} selectedFiles
 * @param {number} existingCount
 * @returns {{ validFiles: File[], error: { key: string, params?: object } | null }}
 */
export function validateProofFiles(selectedFiles, existingCount = 0) {
  const files = Array.from(selectedFiles || []);
  if (files.length === 0) return { validFiles: [], error: null };

  if (existingCount + files.length > MAX_PROOF_COUNT) {
    return {
      validFiles: [],
      error: { key: 'validation.proofMaxCount', params: { max: MAX_PROOF_COUNT } },
    };
  }

  const validFiles = [];
  let firstError = null;

  for (const file of files) {
    const type = (file.type || '').toLowerCase();
    if (!ALLOWED_PROOF_TYPES.has(type)) {
      if (!firstError) firstError = { key: 'validation.proofInvalidType' };
      continue;
    }
    if (file.size > MAX_PROOF_SIZE_BYTES) {
      if (!firstError) firstError = { key: 'validation.proofTooLarge', params: { maxMb: 10 } };
      continue;
    }
    validFiles.push(file);
  }

  return { validFiles, error: firstError };
}

/**
 * Runs complete field-by-field validation on loan form fields.
 */
export function validateLoanForm(values, options = {}) {
  const { checkChannels = true } = options;
  const errors = {};

  const fieldChecks = {
    debtor: validateDebtor(values.debtor),
    amount: validateAmount(values.amount),
    dueDate: validateDueDate(values.dueDate),
    phone: validatePhone(values.phone),
    email: validateEmail(values.email),
    notes: validateNotes(values.notes),
  };

  if (checkChannels) {
    fieldChecks.channels = validateChannels(values.channels);
  }

  let firstErrorField = null;
  for (const [field, err] of Object.entries(fieldChecks)) {
    if (err) {
      errors[field] = err;
      if (!firstErrorField) firstErrorField = field;
    }
  }

  return {
    errors,
    isValid: firstErrorField === null,
    firstErrorField,
  };
}

/**
 * Validates payment modal inputs.
 */
export function validatePaymentForm(values) {
  const errors = {};
  const amountErr = validateAmount(values.amount);
  if (amountErr) errors.amount = amountErr;
  const noteErr = validateNotes(values.note, MAX_PAYMENT_NOTE_LENGTH);
  if (noteErr) errors.note = noteErr;

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  };
}

