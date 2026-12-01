import * as XLSX from 'xlsx';

export interface ExcelSheetInput {
  name: string;
  rows: Array<Record<string, string | number>>;
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[:\\/?*\[\]]/g, ' ').trim();
  return (cleaned || 'Sheet1').slice(0, 31);
}

function computeColumnWidths(rows: Array<Record<string, string | number>>) {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    let maxLen = key.length;
    for (const row of rows) {
      const val = row[key];
      const len = val === undefined || val === null ? 0 : String(val).length;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(42, Math.max(12, maxLen + 3)) };
  });
}

/**
 * Export one or more tables into a multi-sheet .xlsx Excel workbook.
 */
export function exportToExcel(filename: string, sheets: ExcelSheetInput[]): void {
  const workbook = XLSX.utils.book_new();

  for (const sheet of sheets) {
    const safeRows =
      sheet.rows.length > 0 ? sheet.rows : [{ Keterangan: 'Belum ada data tersedia.' }];
    const worksheet = XLSX.utils.json_to_sheet(safeRows);
    worksheet['!cols'] = computeColumnWidths(safeRows);
    XLSX.utils.book_append_sheet(workbook, worksheet, sanitizeSheetName(sheet.name));
  }

  const finalName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, finalName);
}
