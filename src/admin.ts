/**
 * Admin UI handler using EmDash Block Kit
 *
 * Single Responsibility: Renders the admin pages and handles admin interactions.
 * Returns Block Kit JSON that EmDash renders in the browser.
 *
 * Interaction flow:
 *   page_load → dashboard (stats + search + table)
 *   form_submit:search → filtered dashboard
 *   button:edit:<id> → edit form
 *   button:add → add form
 *   form_submit:save_translation → save + dashboard
 *   button:delete:<id> (with confirm) → delete + dashboard
 *   button:export_csv → code block with CSV
 *   button:show_import → import form
 *   form_submit:import_csv → import + dashboard
 *   widget:translation-stats → coverage widget
 */

import type { PluginContext } from "emdash";
import type {
  RouteContext,
  AdminInteraction,
  TranslationEntry,
  TranslationStats,
} from "./types";
import {
  getTranslationStats,
  getTranslationPage,
  getTranslation,
  getNamespaces,
  getAllEntries,
  saveTranslation,
  deleteTranslation,
  bulkSaveTranslations,
  getSettings,
  parseTranslationId,
} from "./storage";
import { invalidateRelatedCache, makeCacheKey, deleteFromCache } from "./cache";
import { generateCsv, parseCsv } from "./csv";
import {
  ADMIN_PAGE_TRANSLATIONS,
  ADMIN_PAGE_SIZE,
  ERRORS,
  SUCCESS,
} from "./constants";

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function handleAdmin(
  routeCtx: RouteContext,
  ctx: PluginContext
): Promise<Record<string, unknown>> {
  try {
    const interaction = (routeCtx.input || {}) as unknown as AdminInteraction;

    // Page loads
    if (interaction.type === "page_load") {
      if (interaction.page === ADMIN_PAGE_TRANSLATIONS) {
        return await renderDashboard(ctx);
      }
      // Widget render
      if (interaction.page === "widget:translation-stats") {
        return await renderWidget(ctx);
      }
    }

    // Form submissions
    if (interaction.type === "form_submit") {
      const actionId = interaction.action_id || "";
      const values = interaction.values || {};

      if (actionId === "search_translations") {
        return await renderDashboard(ctx, values);
      }
      if (actionId === "save_translation") {
        return await handleSave(ctx, values);
      }
      if (actionId === "import_csv") {
        return await handleImport(ctx, values);
      }
    }

    // Button clicks
    if (interaction.type === "button_click") {
      const actionId = interaction.action_id || "";

      if (actionId === "add_translation") {
        return await renderEditForm(ctx);
      }
      if (actionId.startsWith("edit:")) {
        return await renderEditForm(ctx, actionId.slice(5));
      }
      if (actionId.startsWith("delete:")) {
        return await handleDelete(ctx, actionId.slice(7));
      }
      if (actionId === "export_csv") {
        return await renderExport(ctx);
      }
      if (actionId === "show_import") {
        return renderImportForm();
      }
      if (actionId === "back_to_dashboard") {
        return await renderDashboard(ctx);
      }
      // Pagination
      if (actionId.startsWith("page:")) {
        const cursor = actionId.slice(5) || undefined;
        return await renderDashboard(ctx, {}, cursor);
      }
    }

    return { blocks: [] };
  } catch (error) {
    ctx.log.error("Admin handler error", { error: String(error) });
    return {
      blocks: [
        { type: "banner", title: "Error", description: "Failed to load. Please try again.", variant: "error" },
      ],
    };
  }
}

// ---------------------------------------------------------------------------
// Dashboard view
// ---------------------------------------------------------------------------

async function renderDashboard(
  ctx: PluginContext,
  filters: Record<string, unknown> = {},
  cursor?: string
): Promise<Record<string, unknown>> {
  const [stats, namespaces, settings, page] = await Promise.all([
    getTranslationStats(ctx),
    getNamespaces(ctx),
    getSettings(ctx),
    getTranslationPage(ctx, {
      locale: filters.locale as string | undefined,
      namespace: filters.namespace as string | undefined,
      search: filters.search as string | undefined,
      limit: ADMIN_PAGE_SIZE,
      cursor,
    }),
  ]);

  const locales = settings.supportedLocales;
  const hasFilters = filters.locale || filters.namespace || filters.search;

  return {
    blocks: [
      // Header
      { type: "header", text: "Translations" },
      {
        type: "section",
        text: "Manage translations across all locales. Use the search and filters to find specific strings.",
      },
      { type: "divider" },

      // Coverage stats
      ...buildStatsBlocks(stats),
      { type: "divider" },

      // Search & filter form
      {
        type: "form",
        block_id: "search_form",
        fields: [
          {
            type: "text_input",
            action_id: "search",
            label: "Search",
            placeholder: "Search by key or value...",
            initial_value: (filters.search as string) || "",
          },
          {
            type: "select",
            action_id: "locale",
            label: "Locale",
            options: [
              { label: "All locales", value: "" },
              ...locales.map((l: string) => ({ label: l.toUpperCase(), value: l })),
            ],
            initial_value: (filters.locale as string) || "",
          },
          {
            type: "select",
            action_id: "namespace",
            label: "Namespace",
            options: [
              { label: "All namespaces", value: "" },
              ...namespaces.map((ns) => ({ label: ns, value: ns })),
            ],
            initial_value: (filters.namespace as string) || "",
          },
        ],
        submit: { label: "Search", action_id: "search_translations" },
      },

      // Results info
      ...(hasFilters
        ? [
            {
              type: "banner",
              description: `Showing filtered results (${page.entries.length} translations)`,
              variant: "default" as const,
            },
          ]
        : []),

      // Translation list
      ...buildTranslationList(page.entries),

      // Pagination
      ...(page.hasMore && page.cursor
        ? [
            {
              type: "actions",
              elements: [
                {
                  type: "button",
                  text: "Load more",
                  action_id: `page:${page.cursor}`,
                },
              ],
            },
          ]
        : []),

      { type: "divider" },

      // Action buttons
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: "+ Add Translation",
            action_id: "add_translation",
            style: "primary",
          },
          {
            type: "button",
            text: "Export CSV",
            action_id: "export_csv",
          },
          {
            type: "button",
            text: "Import CSV",
            action_id: "show_import",
          },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Widget view (dashboard card)
// ---------------------------------------------------------------------------

async function renderWidget(ctx: PluginContext): Promise<Record<string, unknown>> {
  const stats = await getTranslationStats(ctx);

  return {
    blocks: [
      {
        type: "stats",
        stats: stats.map((s) => ({
          label: s.locale.toUpperCase(),
          value: `${s.coverage.toFixed(0)}%`,
          trend: `${s.translated}/${s.total}`,
          trend_direction: s.coverage >= 80 ? "up" : s.coverage >= 50 ? "neutral" : "down",
        })),
      },
      ...stats.map((s) => ({
        type: "meter",
        label: `${s.locale.toUpperCase()} coverage`,
        value: Math.round(s.coverage),
        custom_value: `${s.translated} / ${s.total} keys`,
      })),
    ],
  };
}

// ---------------------------------------------------------------------------
// Edit / Add form
// ---------------------------------------------------------------------------

async function renderEditForm(
  ctx: PluginContext,
  translationId?: string
): Promise<Record<string, unknown>> {
  let existing: TranslationEntry | null = null;
  const settings = await getSettings(ctx);

  if (translationId) {
    const { locale, namespace, key } = parseTranslationId(translationId);
    existing = await getTranslation(ctx, locale, namespace, key);
  }

  const isEdit = !!existing;
  const title = isEdit ? `Edit: ${existing!.key}` : "Add Translation";

  const localeOptions = settings.supportedLocales.map((l) => ({
    label: l.toUpperCase(),
    value: l,
  }));

  return {
    blocks: [
      { type: "header", text: title },
      {
        type: "actions",
        elements: [
          { type: "button", text: "Back to Dashboard", action_id: "back_to_dashboard" },
        ],
      },
      { type: "divider" },
      {
        type: "form",
        block_id: "translation_form",
        fields: [
          {
            type: "select",
            action_id: "locale",
            label: "Locale",
            options: localeOptions,
            initial_value: existing?.locale || settings.defaultLocale,
          },
          {
            type: "text_input",
            action_id: "namespace",
            label: "Namespace",
            placeholder: "e.g. common, hero, footer",
            initial_value: existing?.namespace || "common",
          },
          {
            type: "text_input",
            action_id: "key",
            label: "Key",
            placeholder: "e.g. hero.title, cta.button",
            initial_value: existing?.key || "",
          },
          {
            type: "text_input",
            action_id: "value",
            label: "Translation Value",
            placeholder: "The translated string...",
            multiline: true,
            initial_value: existing?.value || "",
          },
        ],
        submit: { label: isEdit ? "Update" : "Create", action_id: "save_translation" },
      },
      // Delete button (only for existing translations)
      ...(isEdit
        ? [
            { type: "divider" },
            {
              type: "actions",
              elements: [
                {
                  type: "button",
                  text: "Delete Translation",
                  action_id: `delete:${translationId}`,
                  style: "danger",
                  confirm: {
                    title: "Delete this translation?",
                    text: `This will permanently remove "${existing!.key}" (${existing!.locale}).`,
                    confirm: "Delete",
                    deny: "Cancel",
                  },
                },
              ],
            },
          ]
        : []),
    ],
  };
}

// ---------------------------------------------------------------------------
// Save handler
// ---------------------------------------------------------------------------

async function handleSave(
  ctx: PluginContext,
  values: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const locale = String(values.locale || "");
  const namespace = String(values.namespace || "");
  const key = String(values.key || "");
  const value = String(values.value || "");

  if (!locale || !namespace || !key) {
    return {
      blocks: [
        { type: "banner", title: "Missing fields", description: "Locale, namespace, and key are required.", variant: "error" },
      ],
    };
  }

  await saveTranslation(ctx, locale, namespace, key, value);
  await invalidateRelatedCache(ctx, locale, namespace, key);

  const dashboard = await renderDashboard(ctx);
  return {
    ...dashboard,
    toast: { message: SUCCESS.TRANSLATION_SAVED, type: "success" },
  };
}

// ---------------------------------------------------------------------------
// Delete handler
// ---------------------------------------------------------------------------

async function handleDelete(
  ctx: PluginContext,
  translationId: string
): Promise<Record<string, unknown>> {
  const { locale, namespace, key } = parseTranslationId(translationId);

  await deleteTranslation(ctx, locale, namespace, key);
  await invalidateRelatedCache(ctx, locale, namespace, key);

  const dashboard = await renderDashboard(ctx);
  return {
    ...dashboard,
    toast: { message: SUCCESS.TRANSLATION_DELETED, type: "success" },
  };
}

// ---------------------------------------------------------------------------
// CSV Export view
// ---------------------------------------------------------------------------

async function renderExport(ctx: PluginContext): Promise<Record<string, unknown>> {
  const [entries, settings] = await Promise.all([
    getAllEntries(ctx),
    getSettings(ctx),
  ]);

  const csv = generateCsv(entries, settings.supportedLocales);

  return {
    blocks: [
      { type: "header", text: "Export CSV" },
      {
        type: "actions",
        elements: [
          { type: "button", text: "Back to Dashboard", action_id: "back_to_dashboard" },
        ],
      },
      { type: "divider" },
      {
        type: "section",
        text: `Exported ${entries.length} translations across ${settings.supportedLocales.length} locales. Copy the CSV below or use the MCP endpoint for programmatic access.`,
      },
      {
        type: "code",
        code: csv,
        language: "csv",
      },
      {
        type: "context",
        text: "Tip: Paste this into Google Sheets or Excel. Edit values, then use Import CSV to upload changes.",
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// CSV Import form
// ---------------------------------------------------------------------------

function renderImportForm(): Record<string, unknown> {
  return {
    blocks: [
      { type: "header", text: "Import CSV" },
      {
        type: "actions",
        elements: [
          { type: "button", text: "Back to Dashboard", action_id: "back_to_dashboard" },
        ],
      },
      { type: "divider" },
      {
        type: "section",
        text: "Paste CSV content below. Format: `key,namespace,en,es,fr,...` (first row is headers).",
      },
      {
        type: "code",
        code: "key,namespace,en,es\nhero.title,common,Welcome,Bienvenido\nhero.cta,common,Get Started,Comenzar",
        language: "csv",
      },
      {
        type: "form",
        block_id: "import_form",
        fields: [
          {
            type: "text_input",
            action_id: "csv_data",
            label: "CSV Content",
            placeholder: "key,namespace,en,es\nhero.title,common,Welcome,Bienvenido",
            multiline: true,
          },
        ],
        submit: { label: "Import", action_id: "import_csv" },
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// CSV Import handler
// ---------------------------------------------------------------------------

async function handleImport(
  ctx: PluginContext,
  values: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const csvData = String(values.csv_data || "");

  if (!csvData.trim()) {
    return {
      blocks: [
        { type: "banner", title: "Empty CSV", description: "Please paste CSV content.", variant: "error" },
      ],
    };
  }

  const { rows, locales, error } = parseCsv(csvData);

  if (error) {
    return {
      blocks: [
        { type: "banner", title: "Invalid CSV", description: error, variant: "error" },
        ...renderImportForm().blocks as unknown[],
      ],
    };
  }

  // Convert CSV rows to bulk items
  const items: Array<{ locale: string; namespace: string; key: string; value: string }> = [];
  for (const row of rows) {
    for (const locale of locales) {
      if (row[locale]) {
        items.push({
          locale,
          namespace: row.namespace,
          key: row.key,
          value: row[locale],
        });
      }
    }
  }

  const count = await bulkSaveTranslations(ctx, items);

  // Invalidate stats cache
  await deleteFromCache(ctx, makeCacheKey("stats"));

  const dashboard = await renderDashboard(ctx);
  return {
    ...dashboard,
    toast: { message: SUCCESS.CSV_IMPORTED(count), type: "success" },
  };
}

// ---------------------------------------------------------------------------
// Block builders (DRY helpers for repeated UI patterns)
// ---------------------------------------------------------------------------

/** Build stats + meter blocks from TranslationStats */
function buildStatsBlocks(stats: TranslationStats[]): Record<string, unknown>[] {
  if (stats.length === 0) {
    return [
      {
        type: "banner",
        description: "No translations yet. Click \"+ Add Translation\" to get started.",
        variant: "default",
      },
    ];
  }

  return [
    {
      type: "stats",
      stats: stats.map((s) => ({
        label: s.locale.toUpperCase(),
        value: `${s.coverage.toFixed(0)}%`,
        trend: `${s.translated}/${s.total} keys`,
      })),
    },
    ...stats.map((s) => ({
      type: "meter",
      label: `${s.locale.toUpperCase()} translation coverage`,
      value: Math.round(s.coverage),
      custom_value: `${s.translated} / ${s.total} keys translated`,
    })),
  ];
}

/** Build section blocks for each translation entry (with edit buttons) */
function buildTranslationList(entries: TranslationEntry[]): Record<string, unknown>[] {
  if (entries.length === 0) {
    return [
      {
        type: "section",
        text: "No translations found. Try adjusting your search or add a new translation.",
      },
    ];
  }

  return entries.map((entry) => ({
    type: "section",
    text: `**${entry.key}** · \`${entry.namespace}\` · \`${entry.locale.toUpperCase()}\`\n${entry.value || "_(empty)_"}`,
    accessory: {
      type: "button",
      text: "Edit",
      action_id: `edit:${entry.id}`,
    },
  }));
}
