export const ORDER_NUMBER_PATTERN = /^KB-\d{8}-[A-F0-9]{12}$/i;

export function normalizeTrackingNumber(value: string) {
  return value.trim();
}

export function isValidTrackingNumber(value: string) {
  return value.length >= 1 && value.length <= 100 && !/[\u0000-\u001F\u007F-\u009F]/.test(value);
}

export function isValidOrderNumber(value: string) {
  return ORDER_NUMBER_PATTERN.test(value);
}

export function escapeIlikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}
