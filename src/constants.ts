/**
 * Constants used throughout the plugin
 *
 * Single source of truth for all magic strings, numbers, and defaults.
 */

import type { PluginSettings } from "./types";

/** Prefix for all KV cache keys to avoid collisions */
export const KV_CACHE_PREFIX = "i18n:";

/** Key for initialization state */
export const KV_INITIALIZED = "i18n:initialized";

/** Key for stats cache */
export const KV_STATS_CACHE = "i18n:stats";

/** Prefix for settings keys */
export const KV_SETTINGS_PREFIX = "settings:";

/** Default cache TTL in seconds (1 hour) */
export const DEFAULT_CACHE_TTL = 3600;

/** Stats cache TTL (10 minutes) */
export const STATS_CACHE_TTL = 600;

/** Default namespace */
export const DEFAULT_NAMESPACE = "common";

/** Composite ID separator */
export const ID_SEPARATOR = ":";

/** Default locales */
export const DEFAULT_LOCALES = ["en", "es", "fr", "de"];

/** Default locale */
export const DEFAULT_LOCALE = "en";

/** Admin page path */
export const ADMIN_PAGE_TRANSLATIONS = "/translations";

/** How many translations to show per page in admin */
export const ADMIN_PAGE_SIZE = 20;

/** Default namespaces seeded on install */
export const DEFAULT_NAMESPACES = ["ui", "pages", "blog", "projects"];

/** KV key for stored namespaces */
export const KV_NAMESPACES = "i18n:namespaces";

/** Default plugin settings */
export const DEFAULT_SETTINGS: PluginSettings = {
  routingMode: "path",
  defaultLocale: "en",
  supportedLocales: ["en", "es"],
  fallbackEnabled: true,
  fallbackChain: { es: "en", fr: "en", de: "en" },
};

/** CSV column names */
export const CSV_HEADERS = {
  KEY: "key",
  NAMESPACE: "namespace",
} as const;

/** Error messages (user-facing) */
export const ERRORS = {
  MISSING_REQUIRED_FIELD: (field: string) =>
    `Missing required field: ${field}`,
  MISSING_REQUIRED_FIELDS: (fields: string[]) =>
    `Missing required fields: ${fields.join(", ")}`,
  TRANSLATION_NOT_FOUND: "Translation not found",
  INVALID_REQUEST: "Invalid request",
  INTERNAL_SERVER_ERROR: "Internal server error",
  INVALID_CSV: "Invalid CSV format",
  CSV_NO_DATA: "CSV contains no data rows",
  CSV_MISSING_HEADERS: "CSV must include 'key' and 'namespace' columns",
  BULK_PARTIAL_FAILURE: (succeeded: number, failed: number) =>
    `Imported ${succeeded} translations, ${failed} failed`,
} as const;

/** Success messages */
export const SUCCESS = {
  TRANSLATION_SAVED: "Translation saved",
  TRANSLATION_DELETED: "Translation deleted",
  PLUGIN_INSTALLED: "i18n Translations plugin installed",
  PLUGIN_UNINSTALLED: "i18n Translations plugin uninstalled",
  CSV_EXPORTED: (count: number) => `Exported ${count} translations`,
  CSV_IMPORTED: (count: number) => `Imported ${count} translations`,
  BULK_SAVED: (count: number) => `Saved ${count} translations`,
  BULK_DELETED: (count: number) => `Deleted ${count} translations`,
  SETTINGS_SAVED: "Settings saved",
} as const;

/** Log messages */
export const LOG = {
  FETCHING_TRANSLATION: "Fetching translation",
  TRANSLATION_FOUND: "Translation found in storage",
  TRANSLATION_CACHED: "Translation cached",
  TRANSLATION_UPDATED: (id: string) => `Translation updated: ${id}`,
  TRANSLATION_DELETED: (id: string) => `Translation deleted: ${id}`,
  CACHE_INVALIDATED: (keys: string[]) =>
    `Cache invalidated: ${keys.join(", ")}`,
  CSV_EXPORT: (count: number) => `CSV export: ${count} translations`,
  CSV_IMPORT: (count: number) => `CSV import: ${count} translations`,
  MCP_SEARCH: (query: string) => `MCP search: ${query}`,
  MCP_BULK_SET: (count: number) => `MCP bulk set: ${count} items`,
} as const;
