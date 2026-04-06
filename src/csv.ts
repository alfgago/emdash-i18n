/**
 * CSV parsing and generation utilities
 *
 * Single Responsibility: This module only handles CSV operations.
 * Used by both the admin import/export and MCP endpoints.
 */

import type { TranslationEntry, CsvRow } from "./types";
import { CSV_HEADERS, ERRORS } from "./constants";

/**
 * Generate CSV string from translation entries
 *
 * Output format: key,namespace,en,es,fr,...
 * Each row groups all locale values for one key+namespace pair.
 *
 * @param entries - All translation entries to export
 * @param locales - Ordered list of locale columns
 * @returns CSV string ready for download
 */
export function generateCsv(
  entries: TranslationEntry[],
  locales: string[]
): string {
  // Group entries by key+namespace so each row has all locales
  const grouped = new Map<string, Record<string, string>>();

  for (const entry of entries) {
    const rowKey = `${entry.namespace}:${entry.key}`;
    if (!grouped.has(rowKey)) {
      grouped.set(rowKey, {
        key: entry.key,
        namespace: entry.namespace,
      });
    }
    grouped.get(rowKey)![entry.locale] = entry.value;
  }

  // Build header row
  const headers = [CSV_HEADERS.KEY, CSV_HEADERS.NAMESPACE, ...locales];
  const lines: string[] = [headers.join(",")];

  // Build data rows
  for (const row of grouped.values()) {
    const cells = [
      escapeCsvCell(row.key),
      escapeCsvCell(row.namespace),
      ...locales.map((locale) => escapeCsvCell(row[locale] || "")),
    ];
    lines.push(cells.join(","));
  }

  return lines.join("\n");
}

/**
 * Parse CSV string into structured rows
 *
 * @param csvContent - Raw CSV string (from file upload or paste)
 * @returns Parsed rows with detected locale columns, or error
 */
export function parseCsv(
  csvContent: string
): { rows: CsvRow[]; locales: string[]; error?: string } {
  const lines = csvContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return { rows: [], locales: [], error: ERRORS.CSV_NO_DATA };
  }

  // Parse header row
  const headers = parseCsvLine(lines[0]);
  const keyIdx = headers.findIndex(
    (h) => h.toLowerCase() === CSV_HEADERS.KEY
  );
  const nsIdx = headers.findIndex(
    (h) => h.toLowerCase() === CSV_HEADERS.NAMESPACE
  );

  if (keyIdx === -1 || nsIdx === -1) {
    return { rows: [], locales: [], error: ERRORS.CSV_MISSING_HEADERS };
  }

  // Every other column is a locale
  const localeColumns: { index: number; locale: string }[] = [];
  for (let i = 0; i < headers.length; i++) {
    if (i !== keyIdx && i !== nsIdx) {
      localeColumns.push({ index: i, locale: headers[i].toLowerCase().trim() });
    }
  }

  const locales = localeColumns.map((col) => col.locale);

  // Parse data rows
  const rows: CsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const row: CsvRow = {
      key: (cells[keyIdx] || "").trim(),
      namespace: (cells[nsIdx] || "").trim(),
    };

    for (const col of localeColumns) {
      row[col.locale] = (cells[col.index] || "").trim();
    }

    // Skip rows without a key
    if (row.key) {
      rows.push(row);
    }
  }

  return { rows, locales };
}

/** Escape a cell value for CSV output */
function escapeCsvCell(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Parse a single CSV line, respecting quoted fields */
function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        cells.push(current);
        current = "";
      } else {
        current += char;
      }
    }
  }

  cells.push(current);
  return cells;
}
