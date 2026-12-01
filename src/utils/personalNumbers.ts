/** Keeps only digits, "-" and "+" (max 13 characters) — used while typing. */
export function cleanPersonalNumber(value: string): string {
  return value.replace(/[^\d+-]/g, '').slice(0, 13)
}

/** Empty is fine (the field is optional). Otherwise 10 or 12 digits, optionally with - or + before the last 4. */
export function isValidPersonalNumber(value?: string | null): boolean {
  const v = (value ?? '').trim()
  if (!v) return true
  return /^(\d{6}|\d{8})[-+]?\d{4}$/.test(v)
}

/** For Payload `validate` on the text field. */
export function validatePersonalNumberField(value: unknown): true | string {
  if (value === null || value === undefined || value === '') return true
  return isValidPersonalNumber(String(value))
    ? true
    : 'Enter a valid personal number (YYYYMMDD-XXXX)'
}
