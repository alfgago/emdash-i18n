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
          ["locale", "namespace"],
          ["locale", "updatedAt"],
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

    // Auto-generated settings form in admin
    admin: {
      settingsSchema: {
        routingMode: {
          type: "select",
          label: "Locale Routing Mode",
          description:
            "How locales are detected from URLs. Path: /en/about. Query: /about?lang=en. Both: path takes precedence, query as fallback.",
          options: [
            { value: "path", label: "Path prefix (/en, /es)" },
            { value: "query", label: "Query parameter (?lang=en)" },
            { value: "both", label: "Both (path + query fallback)" },
          ],
          default: "path",
        },
        defaultLocale: {
          type: "string",
          label: "Default Locale",
          description: "Locale used when none is specified in the URL",
          default: "en",
        },
        supportedLocales: {
          type: "string",
          label: "Supported Locales",
          description: "Comma-separated list of locale codes (e.g. en,es,fr)",
          default: "en,es",
        },
        fallbackEnabled: {
          type: "boolean",
          label: "Enable Fallback Chain",
          description:
            "When a translation is missing, fall back to the parent locale (e.g. es → en)",
          default: true,
        },
      },
    },
  };
}
