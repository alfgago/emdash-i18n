/**
 * EmDash i18n Translations Plugin — Runtime Entry Point
 *
 * Routes and hooks that run at request time on the deployed server.
 * All logic lives in dedicated modules:
 *   api.ts     — Core translation API + CSV + MCP handlers
 *   admin.ts   — Block Kit admin UI
 *   storage.ts — Database operations
 *   cache.ts   — KV caching
 */

import { definePlugin } from "emdash";
import type { PluginContext } from "emdash";
import type { RouteContext } from "./types";
import {
  handleGet,
  handleGetAll,
  handleSet,
  handleDelete,
  handleStats,
  handleExport,
  handleImport,
  handleMcpSearch,
  handleMcpBulkSet,
  handleMcpBulkDelete,
  handleMcpGetSettings,
  handleMcpSaveSettings,
  handleMcpExport,
  handleMcpTranslate,
  handleMcpGetNamespaces,
  handleMcpAddNamespace,
} from "./api";
import { handleAdmin } from "./admin";
import { registerNamespace } from "./storage";
import {
  KV_CACHE_PREFIX,
  KV_NAMESPACES,
  SUCCESS,
  DEFAULT_SETTINGS,
  DEFAULT_NAMESPACES,
  KV_SETTINGS_PREFIX,
} from "./constants";

export default definePlugin({
  // -----------------------------------------------------------------------
  // Lifecycle hooks
  // -----------------------------------------------------------------------
  hooks: {
    /** First install: persist default settings and seed namespaces */
    "plugin:install": {
      handler: async (_event: unknown, ctx: PluginContext) => {
        ctx.log.info(SUCCESS.PLUGIN_INSTALLED);
        await ctx.kv.set(`${KV_CACHE_PREFIX}initialized`, "true");
        await ctx.kv.set(`${KV_SETTINGS_PREFIX}i18n`, DEFAULT_SETTINGS);
        await ctx.kv.set(KV_NAMESPACES, DEFAULT_NAMESPACES);
        // Namespaces auto-grow via content:afterSave hook and /mcp/namespaces API
      },
    },

    /** Auto-register collection names as namespaces when content is saved */
    "content:afterSave": {
      handler: async (event: unknown, ctx: PluginContext) => {
        const ev = event as Record<string, unknown>;
        const collection = ev.collection as string | undefined;
        if (collection) {
          await registerNamespace(ctx, collection);
        }
      },
    },

    /** Uninstall: clean up all KV keys */
    "plugin:uninstall": {
      handler: async (_event: unknown, ctx: PluginContext) => {
        ctx.log.info(SUCCESS.PLUGIN_UNINSTALLED);
        const keys = await ctx.kv.list(KV_CACHE_PREFIX);
        for (const entry of keys) {
          await ctx.kv.delete(entry.key);
        }
        const settingsKeys = await ctx.kv.list(KV_SETTINGS_PREFIX);
        for (const entry of settingsKeys) {
          await ctx.kv.delete(entry.key);
        }
      },
    },
  },

  // -----------------------------------------------------------------------
  // API routes — public translation endpoints
  // -----------------------------------------------------------------------
  routes: {
    /** GET /get — Single translation by locale+namespace+key */
    get: {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleGet(routeCtx, ctx),
    },

    /** GET /getAll — All translations for a locale+namespace */
    getAll: {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleGetAll(routeCtx, ctx),
    },

    /** POST /set — Create or update a translation (admin only) */
    set: {
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleSet(routeCtx, ctx),
    },

    /** POST /delete — Remove a translation (admin only) */
    delete: {
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleDelete(routeCtx, ctx),
    },

    /** GET /stats — Coverage statistics */
    stats: {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleStats(routeCtx, ctx),
    },

    // ---------------------------------------------------------------------
    // CSV routes
    // ---------------------------------------------------------------------

    /** GET /export — Export all translations as CSV */
    export: {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleExport(routeCtx, ctx),
    },

    /** POST /import — Import translations from CSV (admin only) */
    import: {
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleImport(routeCtx, ctx),
    },

    // ---------------------------------------------------------------------
    // MCP routes (for Claude, Cursor, external tools)
    // ---------------------------------------------------------------------

    /** GET /mcp/search — Search translations by query, locale, namespace */
    "mcp/search": {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleMcpSearch(routeCtx, ctx),
    },

    /** POST /mcp/bulk-set — Bulk create/update translations */
    "mcp/bulk-set": {
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleMcpBulkSet(routeCtx, ctx),
    },

    /** POST /mcp/bulk-delete — Bulk delete translations */
    "mcp/bulk-delete": {
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleMcpBulkDelete(routeCtx, ctx),
    },

    /** GET /mcp/settings — Read plugin settings */
    "mcp/settings": {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) => {
        if (routeCtx.request.method === "POST") {
          return handleMcpSaveSettings(routeCtx, ctx);
        }
        return handleMcpGetSettings(routeCtx, ctx);
      },
    },

    /** GET /mcp/export — Export translations as JSON or CSV */
    "mcp/export": {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleMcpExport(routeCtx, ctx),
    },

    /** GET /mcp/translate — Get strings that need translation for a target locale */
    "mcp/translate": {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleMcpTranslate(routeCtx, ctx),
    },

    /** GET/POST /mcp/namespaces — List or register namespaces */
    "mcp/namespaces": {
      public: true,
      handler: async (routeCtx: RouteContext, ctx: PluginContext) => {
        if (routeCtx.request.method === "POST") {
          return handleMcpAddNamespace(routeCtx, ctx);
        }
        return handleMcpGetNamespaces(routeCtx, ctx);
      },
    },

    // ---------------------------------------------------------------------
    // Admin Block Kit handler
    // ---------------------------------------------------------------------

    /** Admin page and widget interactions */
    admin: {
      handler: async (routeCtx: RouteContext, ctx: PluginContext) =>
        handleAdmin(routeCtx, ctx),
    },
  },
});
