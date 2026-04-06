/**
 * Type definitions for the i18n plugin
 *
 * All TypeScript interfaces used throughout the plugin.
 */

/** A single translation entry in storage */
export interface TranslationEntry {
  id: string;
  locale: string;
  namespace: string;
  key: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

/** Translation statistics for a single locale */
export interface TranslationStats {
  locale: string;
  total: number;
  translated: number;
  coverage: number;
}

/** Plugin settings stored in KV */
export interface PluginSettings {
  routingMode: "path" | "query" | "both";
  defaultLocale: string;
  supportedLocales: string[];
  fallbackEnabled: boolean;
  fallbackChain: Record<string, string>;
}

/** Route context passed by the EmDash plugin runtime */
export interface RouteContext {
  request: Request;
  input?: Record<string, unknown>;
}

/** Standard API response format */
export interface ApiResponse {
  success: boolean;
  error?: string;
  [key: string]: unknown;
}

/** Request validation result */
export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/** Admin Block Kit interaction */
export interface AdminInteraction {
  type: "page_load" | "form_submit" | "button_click";
  page?: string;
  action_id?: string;
  values?: Record<string, unknown>;
}

/** CSV row for import/export */
export interface CsvRow {
  key: string;
  namespace: string;
  [locale: string]: string;
}

/** MCP bulk operation item */
export interface McpBulkItem {
  locale: string;
  namespace: string;
  key: string;
  value: string;
}

/** Item returned by /mcp/translate — a string that needs translation */
export interface TranslateItem {
  key: string;
  namespace: string;
  sourceLocale: string;
  sourceValue: string;
  targetLocale: string;
}
