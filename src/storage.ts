/**
 * Storage utilities for managing translations in EmDash
 *
 * Single Responsibility: This module only handles database operations.
 * All queries, inserts, updates, and deletes go through these functions.
 */

import type { PluginContext } from "emdash";
import type { TranslationEntry, TranslationStats, PluginSettings, TranslateItem } from "./types";
import {
  ID_SEPARATOR,
  KV_SETTINGS_PREFIX,
  KV_NAMESPACES,
  DEFAULT_SETTINGS,
  DEFAULT_LOCALES,
  DEFAULT_NAMESPACES,
} from "./constants";

// ---------------------------------------------------------------------------
// ID helpers
// ---------------------------------------------------------------------------

/** Construct a composite ID: "locale:namespace:key" */
export function makeTranslationId(
  locale: string,
  namespace: string,
  key: string
): string {
  return [locale, namespace, key].join(ID_SEPARATOR);
}

/** Parse a composite ID back into its parts */
export function parseTranslationId(
  id: string
): { locale: string; namespace: string; key: string } {
  const [locale, namespace, ...keyParts] = id.split(ID_SEPARATOR);
  return { locale, namespace, key: keyParts.join(ID_SEPARATOR) };
}

// ---------------------------------------------------------------------------
// Single-entry CRUD
// ---------------------------------------------------------------------------

/** Fetch a single translation from storage */
export async function getTranslation(
  ctx: PluginContext,
  locale: string,
  namespace: string,
  key: string
): Promise<TranslationEntry | null> {
  const id = makeTranslationId(locale, namespace, key);
  const result = await ctx.storage.translations.get(id);
  return (result as TranslationEntry) || null;
}

/** Fetch all translations for a locale + namespace as a key→value map */
export async function getAllTranslations(
  ctx: PluginContext,
  locale: string,
  namespace: string
): Promise<Record<string, string>> {
  const result = await ctx.storage.translations.query({
    where: { locale, namespace },
  });

  const translations: Record<string, string> = {};
  for (const item of result.items) {
    const entry = item.data as TranslationEntry;
    translations[entry.key] = entry.value;
  }
  return translations;
}

/** Save (upsert) a translation */
export async function saveTranslation(
  ctx: PluginContext,
  locale: string,
  namespace: string,
  key: string,
  value: string
): Promise<string> {
  const id = makeTranslationId(locale, namespace, key);
  const now = new Date().toISOString();

  // Check if existing to preserve createdAt
  const existing = await ctx.storage.translations.get(id);
  const createdAt = existing
    ? (existing as TranslationEntry).createdAt
    : now;

  await ctx.storage.translations.put(id, {
    id,
    locale,
    namespace,
    key,
    value,
    createdAt,
    updatedAt: now,
  });

  return id;
}

/** Delete a translation */
export async function deleteTranslation(
  ctx: PluginContext,
  locale: string,
  namespace: string,
  key: string
): Promise<void> {
  const id = makeTranslationId(locale, namespace, key);
  await ctx.storage.translations.delete(id);
}

// ---------------------------------------------------------------------------
// Bulk operations
// ---------------------------------------------------------------------------

/** Save multiple translations at once. Returns count of saved items. */
export async function bulkSaveTranslations(
  ctx: PluginContext,
  items: Array<{ locale: string; namespace: string; key: string; value: string }>
): Promise<number> {
  const now = new Date().toISOString();
  const batch = items.map((item) => {
    const id = makeTranslationId(item.locale, item.namespace, item.key);
    return {
      id,
      data: {
        id,
        locale: item.locale,
        namespace: item.namespace,
        key: item.key,
        value: item.value,
        createdAt: now,
        updatedAt: now,
      },
    };
  });

  await ctx.storage.translations.putMany(batch);
  return batch.length;
}

// ---------------------------------------------------------------------------
// Query helpers
// ---------------------------------------------------------------------------

/** Fetch all translation entries (for CSV export, stats, etc.) */
export async function getAllEntries(
  ctx: PluginContext
): Promise<TranslationEntry[]> {
  const entries: TranslationEntry[] = [];
  let cursor: string | undefined;

  do {
    const result = await ctx.storage.translations.query({
      orderBy: { updatedAt: "desc" },
      limit: 500,
      cursor,
    });
    for (const item of result.items) {
      entries.push(item.data as TranslationEntry);
    }
    cursor = result.cursor;
  } while (cursor);

  return entries;
}

/** Search translations by key or value substring */
export async function searchTranslations(
  ctx: PluginContext,
  opts: {
    query?: string;
    locale?: string;
    namespace?: string;
    limit?: number;
  }
): Promise<TranslationEntry[]> {
  // Build where clause from filters
  const where: Record<string, string> = {};
  if (opts.locale) where.locale = opts.locale;
  if (opts.namespace) where.namespace = opts.namespace;

  const result = await ctx.storage.translations.query({
    where: Object.keys(where).length > 0 ? where : undefined,
    orderBy: { updatedAt: "desc" },
    limit: opts.limit || 100,
  });

  let entries = result.items.map((item) => item.data as TranslationEntry);

  // Client-side text search (storage doesn't support LIKE queries)
  if (opts.query) {
    const q = opts.query.toLowerCase();
    entries = entries.filter(
      (e) =>
        e.key.toLowerCase().includes(q) ||
        e.value.toLowerCase().includes(q)
    );
  }

  return entries;
}

/** Fetch a page of translations for admin display */
export async function getTranslationPage(
  ctx: PluginContext,
  opts: {
    locale?: string;
    namespace?: string;
    search?: string;
    limit: number;
    cursor?: string;
  }
): Promise<{ entries: TranslationEntry[]; cursor?: string; hasMore: boolean }> {
  const where: Record<string, string> = {};
  if (opts.locale) where.locale = opts.locale;
  if (opts.namespace) where.namespace = opts.namespace;

  const result = await ctx.storage.translations.query({
    where: Object.keys(where).length > 0 ? where : undefined,
    orderBy: { updatedAt: "desc" },
    limit: opts.limit,
    cursor: opts.cursor,
  });

  let entries = result.items.map((item) => item.data as TranslationEntry);

  // Client-side text search
  if (opts.search) {
    const q = opts.search.toLowerCase();
    entries = entries.filter(
      (e) =>
        e.key.toLowerCase().includes(q) ||
        e.value.toLowerCase().includes(q)
    );
  }

  return {
    entries,
    cursor: result.cursor,
    hasMore: result.hasMore,
  };
}

/** Get all known namespaces (from KV registry + any in storage) */
export async function getNamespaces(ctx: PluginContext): Promise<string[]> {
  // Merge registered namespaces with any found in storage
  const registered = await ctx.kv.get<string[]>(KV_NAMESPACES) || DEFAULT_NAMESPACES;
  const result = await ctx.storage.translations.query({ limit: 10000 });

  const namespaces = new Set<string>(registered);
  for (const item of result.items) {
    namespaces.add((item.data as TranslationEntry).namespace);
  }
  return Array.from(namespaces).sort();
}

/** Register a namespace (idempotent) */
export async function registerNamespace(ctx: PluginContext, namespace: string): Promise<void> {
  const current = await ctx.kv.get<string[]>(KV_NAMESPACES) || DEFAULT_NAMESPACES;
  if (!current.includes(namespace)) {
    await ctx.kv.set(KV_NAMESPACES, [...current, namespace]);
  }
}

/** Register multiple namespaces at once */
export async function registerNamespaces(ctx: PluginContext, namespaces: string[]): Promise<void> {
  const current = await ctx.kv.get<string[]>(KV_NAMESPACES) || DEFAULT_NAMESPACES;
  const merged = new Set([...current, ...namespaces]);
  await ctx.kv.set(KV_NAMESPACES, Array.from(merged));
}

/** Get the registered namespaces list from KV */
export async function getRegisteredNamespaces(ctx: PluginContext): Promise<string[]> {
  return await ctx.kv.get<string[]>(KV_NAMESPACES) || DEFAULT_NAMESPACES;
}

// ---------------------------------------------------------------------------
// Translate helpers
// ---------------------------------------------------------------------------

/**
 * Find translations that exist in sourceLocale but are missing in targetLocale.
 * Returns items ready for an AI to translate.
 */
export async function getMissingTranslations(
  ctx: PluginContext,
  targetLocale: string,
  sourceLocale: string,
  namespace?: string
): Promise<TranslateItem[]> {
  const entries = await getAllEntries(ctx);

  // Index source translations
  const sourceMap = new Map<string, TranslationEntry>();
  // Track what exists in target
  const targetKeys = new Set<string>();

  for (const entry of entries) {
    if (namespace && entry.namespace !== namespace) continue;

    const compositeKey = `${entry.namespace}:${entry.key}`;
    if (entry.locale === sourceLocale && entry.value.trim()) {
      sourceMap.set(compositeKey, entry);
    }
    if (entry.locale === targetLocale && entry.value.trim()) {
      targetKeys.add(compositeKey);
    }
  }

  // Return source entries that have no target equivalent
  const missing: TranslateItem[] = [];
  for (const [compositeKey, source] of sourceMap) {
    if (!targetKeys.has(compositeKey)) {
      missing.push({
        key: source.key,
        namespace: source.namespace,
        sourceLocale,
        sourceValue: source.value,
        targetLocale,
      });
    }
  }

  return missing;
}

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

/** Calculate translation coverage statistics by locale */
export async function getTranslationStats(
  ctx: PluginContext
): Promise<TranslationStats[]> {
  const entries = await getAllEntries(ctx);

  // Collect all unique keys (across all locales)
  const allKeys = new Set<string>();
  const byLocale: Record<string, number> = {};

  for (const entry of entries) {
    allKeys.add(`${entry.namespace}:${entry.key}`);
    if (entry.value && entry.value.trim()) {
      byLocale[entry.locale] = (byLocale[entry.locale] || 0) + 1;
    }
  }

  const totalKeys = allKeys.size;

  // Get configured locales
  const settings = await getSettings(ctx);
  const locales = settings.supportedLocales.length > 0
    ? settings.supportedLocales
    : DEFAULT_LOCALES;

  return locales.map((locale) => {
    const translated = byLocale[locale] || 0;
    return {
      locale,
      total: totalKeys,
      translated,
      coverage: totalKeys > 0 ? (translated / totalKeys) * 100 : 0,
    };
  });
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** Read plugin settings from KV (merged with defaults) */
export async function getSettings(ctx: PluginContext): Promise<PluginSettings> {
  const stored = await ctx.kv.get<Partial<PluginSettings>>(
    `${KV_SETTINGS_PREFIX}i18n`
  );
  return { ...DEFAULT_SETTINGS, ...stored };
}

/** Persist plugin settings to KV */
export async function saveSettings(
  ctx: PluginContext,
  settings: Partial<PluginSettings>
): Promise<void> {
  const current = await getSettings(ctx);
  await ctx.kv.set(`${KV_SETTINGS_PREFIX}i18n`, { ...current, ...settings });
}
