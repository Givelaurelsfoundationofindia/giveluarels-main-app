// Date of Birth comes back from the backend two ways at once - `dob` as
// DD/MM/YYYY (the format the registration form and hall ticket use) and
// `dateOfBirth` as ISO YYYY-MM-DD (see backend/src/utils/normalize.js).
// Passing either straight into `new Date(string)` is what caused
// "Invalid Date" across the site: the JS Date constructor treats slash-
// separated strings as US MM/DD/YYYY, so any DD/MM/YYYY value with a day
// over 12 fails to parse, and values with day <= 12 silently parse as the
// WRONG date (day and month swapped). parseDob() below parses both known
// formats explicitly instead of relying on the ambiguous Date constructor.

/**
 * Parse a DOB value that may be ISO (YYYY-MM-DD[...]) or DD/MM/YYYY into a
 * local Date at midnight. Returns null if the value is missing or doesn't
 * match either known shape.
 */
export function parseDob(value) {
  if (!value) return null;
  const str = String(value).trim();
  if (!str) return null;

  const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const [, year, month, day] = iso;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    return isNaN(date.getTime()) ? null : date;
  }

  const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const [, day, month, year] = dmy;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    return isNaN(date.getTime()) ? null : date;
  }

  return null;
}

/**
 * Format a DOB value for display, e.g. "20 May 2010". Accepts either the
 * ISO `dateOfBirth` field or the DD/MM/YYYY `dob` field. Never returns the
 * string "Invalid Date" - falls back to the provided placeholder instead.
 */
export function formatDob(value, placeholder = 'Not provided') {
  const date = parseDob(value);
  if (!date) return placeholder;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

/**
 * Same as formatDob but DD/MM/YYYY numeric style, e.g. "20/05/2010" - used
 * on the hall ticket and printed receipts where the long month name doesn't
 * fit the layout.
 */
export function formatDobNumeric(value, placeholder = 'Not provided') {
  const date = parseDob(value);
  if (!date) return placeholder;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

/**
 * Given a registration-like object that may carry `dateOfBirth` (ISO) and/or
 * `dob` (DD/MM/YYYY), pick whichever is present, preferring the
 * unambiguous ISO value.
 */
export function pickDobValue(record) {
  if (!record) return null;
  return record.dateOfBirth || record.dob || null;
}
