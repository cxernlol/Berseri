import { test } from "node:test";
import assert from "node:assert/strict";
import { csvCell, jakartaDay, parseReportFilters, reportBounds, reportPaymentStatus } from "./sales-report-filters.ts";

test("report periods use inclusive WIB dates", () => {
  const filters = parseReportFilters(new URLSearchParams("from=2026-12-01&to=2026-12-02&payment=failed&page=2"));
  assert.equal(filters.page, 2);
  assert.deepEqual(reportBounds(filters), { from: "2026-11-30T17:00:00.000Z", until: "2026-12-02T17:00:00.000Z" });
  assert.equal(jakartaDay(new Date("2026-12-01T18:00:00Z")), "2026-12-02");
  assert.equal(parseReportFilters(new URLSearchParams("from=2026-02-30&page=-1")).from, "");
});

test("cancelled unpaid orders and spreadsheet formulas are normalized", () => {
  assert.equal(reportPaymentStatus({ status: "cancelled", paymentStatus: "unpaid" }), "failed");
  assert.equal(reportPaymentStatus({ status: "cancelled", paymentStatus: "paid" }), "paid");
  assert.equal(csvCell(' =SUM("1")'), `"' =SUM(""1"")"`);
  assert.equal(csvCell(1200), '"1200"');
});
