import { getAdminDb } from "@/lib/auth/admin";
import { loadSalesRows } from "@/lib/sales-report";
import { jakartaDay, parseReportFilters, reportPaymentStatus } from "@/lib/sales-report-filters";
import { strToU8, zipSync } from "fflate";

function xml(value: string) {
  const safe = Array.from(value).filter((character) => {
    const codePoint = character.codePointAt(0)!;
    return codePoint === 0x9 || codePoint === 0xa || codePoint === 0xd
      || (codePoint >= 0x20 && codePoint <= 0xd7ff)
      || (codePoint >= 0xe000 && codePoint <= 0xfffd)
      || codePoint >= 0x10000;
  }).join("");
  return safe.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[character]!);
}

function columnName(index: number) {
  let value = "";
  for (let number = index + 1; number > 0; number = Math.floor((number - 1) / 26)) {
    value = String.fromCharCode(65 + ((number - 1) % 26)) + value;
  }
  return value;
}

function worksheetXml(data: (string | number)[][]) {
  const rows = data.map((row, rowIndex) => {
    const cells = row.map((value, columnIndex) => {
      const reference = `${columnName(columnIndex)}${rowIndex + 1}`;
      return typeof value === "number"
        ? `<c r="${reference}" t="n"><v>${value}</v></c>`
        : `<c r="${reference}" t="inlineStr"><is><t>${xml(String(value))}</t></is></c>`;
    }).join("");
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`;
}

function xlsxBuffer(data: (string | number)[][]) {
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Laporan Penjualan" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
    "xl/worksheets/sheet1.xml": strToU8(worksheetXml(data)),
  };
  return zipSync(files, { level: 6 });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const filters = parseReportFilters(params);
  let db;
  try { db = await getAdminDb(); }
  catch { return Response.json({ error: "Unauthorized" }, { status: 401 }); }

  const english = params.get("lang") === "en";
  const header = english
    ? ["Order No.", "Date", "Customer Name", "Payment Method", "Payment Status", "Order Status", "Total (IDR)"]
    : ["No Pesanan", "Tanggal", "Nama Pemesan", "Metode Bayar", "Status Bayar", "Status Pesanan", "Total (IDR)"];
  let offset = 0;
  const data: (string | number)[][] = [header];
  let rowCount = 0;
  while (true) {
    const rows = await loadSalesRows(db, filters, offset, 500);
    if (!rows.length) break;
    data.push(...rows.map((row) => [
      row.orderNumber, jakartaDay(new Date(row.createdAt)), row.customerName,
      row.paymentMethod, reportPaymentStatus(row), row.status, row.total,
    ]));
    rowCount += rows.length;
    if (rowCount > 50000) {
      return new Response(JSON.stringify({ error: english ? "The report is too large. Narrow the date range." : "Laporan terlalu besar. Batasi periode tanggal." }), {
        status: 413,
        headers: { "Content-Type": "application/json" },
      });
    }
    offset += rows.length;
    if (rows.length < 500) break;
  }
  const buffer = xlsxBuffer(data);
  return new Response(buffer, { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": 'attachment; filename="laporan-penjualan.xlsx"',
    "Cache-Control": "private, no-store",
  } });
}
