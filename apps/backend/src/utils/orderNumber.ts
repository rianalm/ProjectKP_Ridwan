/**
 * Generates a unique, human-readable order number.
 * Format: ORD-YYYYMMDD-XXXXX  (e.g. ORD-20241215-00042)
 * The counter resets daily — in production you'd use a DB sequence
 * or Redis counter; here we use a timestamp-based random suffix for simplicity.
 */
export function generateOrderNumber(): string {
  const now = new Date();
  const datePart = now
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, ''); // "20241215"

  const randomPart = Math.floor(Math.random() * 99999)
    .toString()
    .padStart(5, '0');

  return `ORD-${datePart}-${randomPart}`;
}
