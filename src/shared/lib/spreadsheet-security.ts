/**
 * Neutralizes spreadsheet formula injection (CWE-1236) in exported Excel/CSV cells
 * by prefixing leading formula trigger characters (=, +, -, @, tab, CR) with a single quote.
 */
const FORMULA_TRIGGER_PATTERN = /^[=+\-@\t\r]/;

export function neutralizeSpreadsheetFormula(value: string): string {
  if (!value) return '';
  if (FORMULA_TRIGGER_PATTERN.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function sanitizeSpreadsheetCell(value: unknown): string | number {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? value : '';
  return neutralizeSpreadsheetFormula(String(value));
}
