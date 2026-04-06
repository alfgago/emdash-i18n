/**
 * Caching utilities using EmDash KV storage
 *
 * Single Responsibility: This module only handles caching logic.
 * It provides a clean abstraction over the KV API so caching can be
 * changed globally without modifying other modules.
 */

import type { PluginContext } from "emdash";
import { KV_CACHE_PREFIX, DEFAULT_CACHE_TTL } from "./constants";

/**
 * Generate a cache key with the standard prefix
 *
 * @param parts - Key parts to join with colons
 * @returns Full cache key with prefix
 *
 * @example
 * const key = makeCacheKey("es", "common", "hello");
 * // Returns "i18n:es:common:hello"
 */
export function makeCacheKey(...parts: string[]): string {
  return `${KV_CACHE_PREFIX}${parts.join(":")}`;
}

/**
 * Get a value from cache
 *
 * @param ctx - EmDash plugin context (has kv property)
 * @param key - Cache key
 * @returns The cached value, or null if not found
 *
 * @example
 * const cached = await getFromCache(ctx, makeCacheKey("es", "common", "hello"));
 */
export async function getFromCache<T>(
  ctx: PluginContext,
  key: string
): Promise<T | null> {
  try {
    const value = await ctx.kv.get<T>(key);
    return value || null;
  } catch (error) {
    ctx.log.warn(`Failed to read cache key: ${key}`, { error: String(error) });
    return null;
  }
}

/**
 * Store a value in cache
 *
 * @param ctx - EmDash plugin context (has kv property)
 * @param key - Cache key
 * @param value - Value to cache
 * @param ttlSeconds - Time to live in seconds (default: 1 hour)
 *
 * @example
 * await setInCache(ctx, cacheKey, "Hello", 3600);
 */
export async function setInCache<T>(
  ctx: PluginContext,
  key: string,
  value: T,
  ttlSeconds: number = DEFAULT_CACHE_TTL
): Promise<void> {
  try {
    await ctx.kv.set(key, value, { expirationTtl: ttlSeconds });
  } catch (error) {
    ctx.log.warn(`Failed to write cache key: ${key}`, { error: String(error) });
    // Don't throw; caching is optional. The plugin still works without it.
  }
}

/**
 * Delete a cache entry
 *
 * @param ctx - EmDash plugin context (has kv property)
 * @param key - Cache key to delete
 *
 * @example
 * await deleteFromCache(ctx, cacheKey);
 */
export async function deleteFromCache(
  ctx: PluginContext,
  key: string
): Promise<void> {
  try {
    await ctx.kv.delete(key);
  } catch (error) {
    ctx.log.warn(`Failed to delete cache key: ${key}`, { error: String(error) });
    // Don't throw; cache errors shouldn't crash the plugin
  }
}

/**
 * Delete multiple cache entries at once
 *
 * @param ctx - EmDash plugin context (has kv property)
 * @param keys - Array of cache keys to delete
 *
 * @example
 * await deleteFromCacheBatch(ctx, [key1, key2, key3]);
 */
export async function deleteFromCacheBatch(
  ctx: PluginContext,
  keys: string[]
): Promise<void> {
  for (const key of keys) {
    await deleteFromCache(ctx, key);
  }
}

/**
 * Invalidate all cache entries related to a translation
 *
 * When a translation is created/updated/deleted, we need to invalidate:
 * - The specific translation cache (locale:namespace:key)
 * - The namespace cache (locale:namespace:*)
 * - The stats cache
 *
 * @param ctx - EmDash plugin context
 * @param locale - Locale of the translation
 * @param namespace - Namespace of the translation
 * @param key - Key of the translation
 *
 * @example
 * await invalidateRelatedCache(ctx, "es", "common", "hello");
 */
export async function invalidateRelatedCache(
  ctx: PluginContext,
  locale: string,
  namespace: string,
  key: string
): Promise<void> {
  const keysToDelete = [
    makeCacheKey(locale, namespace, key), // Single translation
    makeCacheKey(locale, namespace, "*"), // All translations in namespace
    makeCacheKey("stats"), // Statistics
  ];

  await deleteFromCacheBatch(ctx, keysToDelete);
  ctx.log.debug(`Invalidated cache for ${locale}:${namespace}:${key}`);
}
