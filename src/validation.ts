/**
 * Request validation utilities
 *
 * Single Responsibility: This file only handles validation logic.
 */

import type { ValidationResult, McpBulkItem } from "./types";
import { ERRORS } from "./constants";

/**
 * Validate that required fields are present
 */
export function validateRequired(
  data: Record<string, unknown>,
  required: string[]
): ValidationResult {
  const missing = required.filter((field) => !data[field]);

  if (missing.length === 0) {
    return { valid: true };
  }

  return {
    valid: false,
    error:
      missing.length === 1
        ? ERRORS.MISSING_REQUIRED_FIELD(missing[0])
        : ERRORS.MISSING_REQUIRED_FIELDS(missing),
  };
}

/**
 * Validate locale code format (e.g. "en", "es", "zh-CN")
 */
export function isValidLocale(locale: string): boolean {
  return /^[a-z]{2}(?:-[A-Z]{2})?$/.test(locale);
}

/**
 * Validate translation key format (lowercase alphanumeric, dots, underscores, hyphens)
 */
export function isValidKey(key: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(key);
}

/**
 * Validate namespace format (alphanumeric, underscores, hyphens)
 */
export function isValidNamespace(namespace: string): boolean {
  return /^[a-zA-Z0-9_-]+$/.test(namespace);
}

/**
 * Validate a bulk operation item has required fields
 */
export function validateBulkItem(
  item: Record<string, unknown>
): ValidationResult {
  return validateRequired(item, ["locale", "namespace", "key", "value"]);
}

/**
 * Validate an array of bulk items, returning the first error found
 */
export function validateBulkItems(
  items: unknown[]
): { valid: boolean; error?: string; validItems: McpBulkItem[] } {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, error: "Items must be a non-empty array", validItems: [] };
  }

  const validItems: McpBulkItem[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i] as Record<string, unknown>;
    const validation = validateBulkItem(item);
    if (!validation.valid) {
      return {
        valid: false,
        error: `Item ${i}: ${validation.error}`,
        validItems: [],
      };
    }
    validItems.push({
      locale: String(item.locale),
      namespace: String(item.namespace),
      key: String(item.key),
      value: String(item.value),
    });
  }

  return { valid: true, validItems };
}
