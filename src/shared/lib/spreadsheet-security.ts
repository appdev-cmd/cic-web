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

/**
 * Maximum safe text length per Excel worksheet cell (Excel hard limit is 32,767 chars).
 */
export const MAX_EXCEL_CELL_CHARS = 32000;
const TRUNCATION_SUFFIX = '... [truncated]';

export function sanitizeSpreadsheetCell(value: unknown): string | number {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? value : '';
  return neutralizeSpreadsheetFormula(String(value));
}

export function sanitizeExcelTextCell(value: unknown, maxChars = MAX_EXCEL_CELL_CHARS): string {
  if (value === null || value === undefined) return '';
  const raw = typeof value === 'object' ? JSON.stringify(value) : String(value);
  const safe = neutralizeSpreadsheetFormula(raw);
  if (safe.length <= maxChars) return safe;
  const budget = Math.max(0, maxChars - TRUNCATION_SUFFIX.length);
  return `${safe.slice(0, budget)}${TRUNCATION_SUFFIX}`;
}
