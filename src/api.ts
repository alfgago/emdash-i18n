/**
 * API request handlers for all plugin routes
 *
 * Single Responsibility: Each handler implements one API endpoint.
 * Handlers are pure functions that take data and return results.
 *
 * Groups:
 *   Core    — get, getAll, set, delete, stats (public translation API)
 *   CSV     — export, import (bulk operations)
 *   MCP     — search, bulk-set, bulk-delete, translate, settings (external tool API)
 */

import type { PluginContext } from "emdash";
import type { RouteContext, ApiResponse } from "./types";
import { validateRequired, validateBulkItems } from "./validation";
import {
  getTranslation,
  getAllTranslations,
  saveTranslation,
  deleteTranslation,
  getTranslationStats,
  getAllEntries,
  searchTranslations,
  bulkSaveTranslations,
  getSettings,
  saveSettings,
  getMissingTranslations,
  getRegisteredNamespaces,
  registerNamespace,
} from "./storage";
import {
  makeCacheKey,
  getFromCache,
  setInCache,
  deleteFromCache,
  invalidateRelatedCache,
} from "./cache";
import { generateCsv, parseCsv } from "./csv";
import { DEFAULT_NAMESPACE, STATS_CACHE_TTL, ERRORS, SUCCESS } from "./constants";

// ===========================================================================
// Core handlers (existing public translation API)
// ===========================================================================

/** GET /get — Fetch a single translation */
export async function handleGet(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const url = new URL(routeCtx.request.url);
    const locale = url.searchParams.get("locale") || "en";
    const namespace = url.searchParams.get("namespace") || DEFAULT_NAMESPACE;
    const key = url.searchParams.get("key") || "";

    const validation = validateRequired({ locale, namespace, key }, ["key"]);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Check cache
    const cacheKey = makeCacheKey(locale, namespace, key);
    const cached = await getFromCache<string>(ctx, cacheKey);
    if (cached) {
      return { success: true, value: cached, cached: true };
    }

    // Query storage
    const translation = await getTranslation(ctx, locale, namespace, key);
    if (!translation) {
      // Try fallback chain
      const settings = await getSettings(ctx);
      if (settings.fallbackEnabled && settings.fallbackChain[locale]) {
        const fallbackLocale = settings.fallbackChain[locale];
        const fallback = await getTranslation(ctx, fallbackLocale, namespace, key);
        if (fallback) {
          await setInCache(ctx, cacheKey, fallback.value);
          return { success: true, value: fallback.value, fallback: true, fallbackLocale };
        }
      }

      return { success: false, error: ERRORS.TRANSLATION_NOT_FOUND, key, locale, namespace };
    }

    await setInCache(ctx, cacheKey, translation.value);
    return { success: true, value: translation.value };
  } catch (error) {
    ctx.log.error("Error in handleGet", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/** GET /getAll — Fetch all translations for a namespace */
export async function handleGetAll(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const url = new URL(routeCtx.request.url);
    const locale = url.searchParams.get("locale") || "en";
    const namespace = url.searchParams.get("namespace") || DEFAULT_NAMESPACE;

    const cacheKey = makeCacheKey(locale, namespace, "*");
    const cached = await getFromCache<Record<string, string>>(ctx, cacheKey);
    if (cached) {
      return { success: true, data: cached, cached: true };
    }

    const data = await getAllTranslations(ctx, locale, namespace);
    await setInCache(ctx, cacheKey, data);
    return { success: true, data };
  } catch (error) {
    ctx.log.error("Error in handleGetAll", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/** POST /set — Create or update a translation */
export async function handleSet(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const input = (routeCtx.input || {}) as Record<string, unknown>;

    const validation = validateRequired(input, ["locale", "namespace", "key", "value"]);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const locale = String(input.locale);
    const namespace = String(input.namespace);
    const key = String(input.key);
    const value = String(input.value);

    const id = await saveTranslation(ctx, locale, namespace, key, value);
    await invalidateRelatedCache(ctx, locale, namespace, key);

    ctx.log.info(`Translation saved: ${id}`);
    return { success: true, id, message: SUCCESS.TRANSLATION_SAVED };
  } catch (error) {
    ctx.log.error("Error in handleSet", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/** POST /delete — Delete a translation */
export async function handleDelete(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const input = (routeCtx.input || {}) as Record<string, unknown>;

    const validation = validateRequired(input, ["locale", "namespace", "key"]);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const locale = String(input.locale);
    const namespace = String(input.namespace);
    const key = String(input.key);

    await deleteTranslation(ctx, locale, namespace, key);
    await invalidateRelatedCache(ctx, locale, namespace, key);

    ctx.log.info(`Translation deleted: ${locale}:${namespace}:${key}`);
    return { success: true, message: SUCCESS.TRANSLATION_DELETED };
  } catch (error) {
    ctx.log.error("Error in handleDelete", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/** GET /stats — Translation coverage statistics */
export async function handleStats(
  _routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const cacheKey = makeCacheKey("stats");
    const cached = await getFromCache<unknown>(ctx, cacheKey);
    if (cached) {
      return { success: true, stats: cached, cached: true };
    }

    const stats = await getTranslationStats(ctx);
    await setInCache(ctx, cacheKey, stats, STATS_CACHE_TTL);
    return { success: true, stats };
  } catch (error) {
    ctx.log.error("Error in handleStats", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

// ===========================================================================
// CSV handlers
// ===========================================================================

/** GET /export — Export all translations as CSV */
export async function handleExport(
  _routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const [entries, settings] = await Promise.all([
      getAllEntries(ctx),
      getSettings(ctx),
    ]);

    const csv = generateCsv(entries, settings.supportedLocales);
    ctx.log.info(`CSV export: ${entries.length} translations`);

    return {
      success: true,
      csv,
      count: entries.length,
      locales: settings.supportedLocales,
    };
  } catch (error) {
    ctx.log.error("Error in handleExport", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/** POST /import — Import translations from CSV */
export async function handleImport(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const input = (routeCtx.input || {}) as Record<string, unknown>;
    const csvData = String(input.csv || input.csv_data || "");

    if (!csvData.trim()) {
      return { success: false, error: "CSV content is required" };
    }

    const { rows, locales, error } = parseCsv(csvData);
    if (error) {
      return { success: false, error };
    }

    // Convert CSV rows to bulk items
    const items: Array<{ locale: string; namespace: string; key: string; value: string }> = [];
    for (const row of rows) {
      for (const locale of locales) {
        if (row[locale]) {
          items.push({ locale, namespace: row.namespace, key: row.key, value: row[locale] });
        }
      }
    }

    const count = await bulkSaveTranslations(ctx, items);
    await deleteFromCache(ctx, makeCacheKey("stats"));

    ctx.log.info(`CSV import: ${count} translations`);
    return { success: true, imported: count, message: SUCCESS.CSV_IMPORTED(count) };
  } catch (error) {
    ctx.log.error("Error in handleImport", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

// ===========================================================================
// MCP handlers (for external tools: Claude, Cursor, etc.)
// ===========================================================================

/**
 * GET /mcp/search — Search translations
 *
 * Query params: q, locale, namespace, limit
 */
export async function handleMcpSearch(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const url = new URL(routeCtx.request.url);
    const query = url.searchParams.get("q") || url.searchParams.get("query") || "";
    const locale = url.searchParams.get("locale") || undefined;
    const namespace = url.searchParams.get("namespace") || undefined;
    const limit = parseInt(url.searchParams.get("limit") || "50", 10);

    ctx.log.info(`MCP search: "${query}"`);

    const entries = await searchTranslations(ctx, { query, locale, namespace, limit });

    return {
      success: true,
      results: entries.map((e) => ({
        id: e.id,
        locale: e.locale,
        namespace: e.namespace,
        key: e.key,
        value: e.value,
        updatedAt: e.updatedAt,
      })),
      count: entries.length,
    };
  } catch (error) {
    ctx.log.error("Error in handleMcpSearch", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/**
 * POST /mcp/bulk-set — Bulk create/update translations
 *
 * Body: { items: [{ locale, namespace, key, value }] }
 */
export async function handleMcpBulkSet(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const input = (routeCtx.input || {}) as Record<string, unknown>;
    const rawItems = input.items as unknown[];

    if (!rawItems) {
      return { success: false, error: "Missing 'items' array" };
    }

    const { valid, error, validItems } = validateBulkItems(rawItems);
    if (!valid) {
      return { success: false, error };
    }

    const count = await bulkSaveTranslations(ctx, validItems);
    await deleteFromCache(ctx, makeCacheKey("stats"));

    ctx.log.info(`MCP bulk set: ${count} items`);
    return { success: true, saved: count, message: SUCCESS.BULK_SAVED(count) };
  } catch (error) {
    ctx.log.error("Error in handleMcpBulkSet", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/**
 * POST /mcp/bulk-delete — Bulk delete translations
 *
 * Body: { items: [{ locale, namespace, key }] }
 */
export async function handleMcpBulkDelete(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const input = (routeCtx.input || {}) as Record<string, unknown>;
    const rawItems = input.items as Array<Record<string, unknown>>;

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return { success: false, error: "Missing 'items' array" };
    }

    let deleted = 0;
    for (const item of rawItems) {
      const locale = String(item.locale || "");
      const namespace = String(item.namespace || "");
      const key = String(item.key || "");

      if (locale && namespace && key) {
        await deleteTranslation(ctx, locale, namespace, key);
        await invalidateRelatedCache(ctx, locale, namespace, key);
        deleted++;
      }
    }

    await deleteFromCache(ctx, makeCacheKey("stats"));

    ctx.log.info(`MCP bulk delete: ${deleted} items`);
    return { success: true, deleted, message: SUCCESS.BULK_DELETED(deleted) };
  } catch (error) {
    ctx.log.error("Error in handleMcpBulkDelete", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/**
 * GET /mcp/settings — Read plugin settings
 */
export async function handleMcpGetSettings(
  _routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const settings = await getSettings(ctx);
    return { success: true, settings };
  } catch (error) {
    ctx.log.error("Error in handleMcpGetSettings", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/**
 * POST /mcp/settings — Update plugin settings
 *
 * Body: Partial<PluginSettings>
 */
export async function handleMcpSaveSettings(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const input = (routeCtx.input || {}) as Record<string, unknown>;

    await saveSettings(ctx, {
      routingMode: input.routingMode as "path" | "query" | "both" | undefined,
      defaultLocale: input.defaultLocale as string | undefined,
      supportedLocales: input.supportedLocales as string[] | undefined,
      fallbackEnabled: input.fallbackEnabled as boolean | undefined,
      fallbackChain: input.fallbackChain as Record<string, string> | undefined,
    });

    // Invalidate stats since locale list may have changed
    await deleteFromCache(ctx, makeCacheKey("stats"));

    return { success: true, message: SUCCESS.SETTINGS_SAVED };
  } catch (error) {
    ctx.log.error("Error in handleMcpSaveSettings", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/**
 * GET /mcp/export — Export all translations as JSON (MCP-friendly format)
 */
export async function handleMcpExport(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const url = new URL(routeCtx.request.url);
    const format = url.searchParams.get("format") || "json";

    const [entries, settings] = await Promise.all([
      getAllEntries(ctx),
      getSettings(ctx),
    ]);

    if (format === "csv") {
      const csv = generateCsv(entries, settings.supportedLocales);
      return { success: true, format: "csv", csv, count: entries.length };
    }

    // JSON format: grouped by locale → namespace → key
    const grouped: Record<string, Record<string, Record<string, string>>> = {};
    for (const entry of entries) {
      if (!grouped[entry.locale]) grouped[entry.locale] = {};
      if (!grouped[entry.locale][entry.namespace]) grouped[entry.locale][entry.namespace] = {};
      grouped[entry.locale][entry.namespace][entry.key] = entry.value;
    }

    return {
      success: true,
      format: "json",
      translations: grouped,
      count: entries.length,
      locales: settings.supportedLocales,
    };
  } catch (error) {
    ctx.log.error("Error in handleMcpExport", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

// ===========================================================================
// MCP translate handler
// ===========================================================================

/**
 * GET /mcp/translate — Get strings that need translation
 *
 * Returns source strings that exist in sourceLocale but are missing
 * in targetLocale. The calling AI translates them, then calls
 * POST /mcp/bulk-set to save.
 *
 * Query params:
 *   targetLocale (required) — locale to translate into
 *   sourceLocale (optional, default: settings.defaultLocale)
 *   namespace (optional) — filter to one namespace
 *
 * Response: { items: [{ key, namespace, sourceLocale, sourceValue, targetLocale }] }
 */
export async function handleMcpTranslate(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const url = new URL(routeCtx.request.url);
    const targetLocale = url.searchParams.get("targetLocale") || url.searchParams.get("target") || "";
    const namespace = url.searchParams.get("namespace") || undefined;

    if (!targetLocale) {
      return { success: false, error: "Missing required param: targetLocale" };
    }

    const settings = await getSettings(ctx);
    const sourceLocale = url.searchParams.get("sourceLocale") || url.searchParams.get("source") || settings.defaultLocale;

    const items = await getMissingTranslations(ctx, targetLocale, sourceLocale, namespace);

    return {
      success: true,
      sourceLocale,
      targetLocale,
      namespace: namespace || "all",
      count: items.length,
      items,
      hint: "Translate each sourceValue into the targetLocale, then POST the results to /mcp/bulk-set as { items: [{ locale, namespace, key, value }] }",
    };
  } catch (error) {
    ctx.log.error("Error in handleMcpTranslate", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

// ===========================================================================
// Namespace management handlers
// ===========================================================================

/**
 * GET /mcp/namespaces — List all known namespaces
 */
export async function handleMcpGetNamespaces(
  _routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const namespaces = await getRegisteredNamespaces(ctx);
    return { success: true, namespaces };
  } catch (error) {
    ctx.log.error("Error in handleMcpGetNamespaces", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}

/**
 * POST /mcp/namespaces — Register a new namespace
 *
 * Body: { namespace: "blog" } or { namespaces: ["blog", "projects"] }
 */
export async function handleMcpAddNamespace(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<ApiResponse> {
  try {
    const input = (routeCtx.input || {}) as Record<string, unknown>;

    if (input.namespace) {
      await registerNamespace(ctx, String(input.namespace));
      return { success: true, message: `Namespace "${input.namespace}" registered` };
    }

    if (Array.isArray(input.namespaces)) {
      const names = (input.namespaces as string[]).map(String);
      for (const ns of names) {
        await registerNamespace(ctx, ns);
      }
      return { success: true, message: `Registered ${names.length} namespaces` };
    }

    return { success: false, error: "Provide 'namespace' or 'namespaces' array" };
  } catch (error) {
    ctx.log.error("Error in handleMcpAddNamespace", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}
