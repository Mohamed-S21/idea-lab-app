// Builds a CSV file (opens in Excel or Google Sheets).

// Every cell is in quotes, and quotes inside are doubled.
// A cell that starts with = + - @ could run as a formula in Excel
// ("CSV injection"), so we put a ' in front of it.
function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

// header: ["Name", ...]; rows: [["Awa", ...], ...]
// The BOM at the start tells Excel the file is UTF-8 (for the French accents).
export function toCsv(header, rows) {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(","));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

export function sendCsv(res, filename, header, rows) {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(toCsv(header, rows));
}
