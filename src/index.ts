import type { PluginDescriptor } from "emdash";

/**
 * EmDash i18n Translations Plugin — Descriptor
 *
 * Runs at build time in Vite. Declares metadata, capabilities, storage,
 * admin pages, and the auto-generated settings form.
 */
export function i18nPlugin(): PluginDescriptor {
  return {
    id: "emdash-i18n",
    version: "0.1.0",
    format: "standard",
    entrypoint: "emdash-i18n-translations/sandbox",

    capabilities: [
      "read:content",
      "write:content",
      "network:fetch",
    ],

    options: {
      locales: ["en", "es", "fr", "de"],
      defaultLocale: "en",
      fallbackChain: { es: "en", fr: "en", de: "en" },
      cacheTtl: 3600,
    },

    // Document collections with indexed fields
    storage: {
      translations: {
        indexes: [
          "locale",
          "namespace",
          "updatedAt",
        ],
      },
    },

    // Admin pages (rendered via Block Kit)
    adminPages: [
      {
        path: "/translations",
        label: "Translations",
        icon: "globe",
      },
    ],

    // Dashboard widgets
    adminWidgets: [
      {
        id: "translation-stats",
        title: "Translation Coverage",
        size: "half",
      },
    ],

    // Settings are managed via KV store + admin Block Kit UI + MCP endpoints
    // See: /mcp/settings (GET/POST), storage.ts getSettings/saveSettings
  };
}
