export type ReportPayment = "all" | "paid" | "unpaid" | "failed" | "refunded";
export type ReportFilters = { from: string; to: string; payment: ReportPayment; page: number };

function validDay(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : "";
}

export function parseReportFilters(params: URLSearchParams): ReportFilters {
  const payment = params.get("payment");
  const page = Number(params.get("page") ?? 1);
  return {
    from: validDay(params.get("from")),
    to: validDay(params.get("to")),
    payment: payment === "paid" || payment === "unpaid" || payment === "failed" || payment === "refunded" ? payment : "all",
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1000000) : 1,
  };
}

export function reportBounds(filters: ReportFilters) {
  return {
    from: filters.from ? new Date(`${filters.from}T00:00:00+07:00`).toISOString() : null,
    until: filters.to ? new Date(new Date(`${filters.to}T00:00:00+07:00`).getTime() + 86400000).toISOString() : null,
  };
}

export function reportPaymentStatus(order: { status: string; paymentStatus: string }) {
  return order.status === "cancelled" && order.paymentStatus === "unpaid" ? "failed" : order.paymentStatus;
}

export function csvCell(value: string | number) {
  let text = String(value);
  if (typeof value === "string" && (/^[\s\u0000-\u001f]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text))) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}

export function jakartaDay(date: Date) {
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
