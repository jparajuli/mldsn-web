// A cell starting with = + - @ would run as a formula when opened in a spreadsheet.
const cell = value => {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
export const toCsv = rows => rows.map(r => r.map(cell).join(",")).join("\r\n");
