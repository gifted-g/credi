/**
 * Normalize phone for storage and lookups (tenant-scoped uniqueness).
 * Strips internal whitespace; callers may extend with country rules later.
 */
function normalizePhone(value) {
  if (value == null) return value;
  return String(value).replace(/\s+/g, '').trim();
}

module.exports = { normalizePhone };
