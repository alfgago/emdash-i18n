# EmDash i18n Translations

Stop managing translations in spreadsheets. Keep your multilingual content in the CMS where it belongs.

This plugin gives EmDash sites everything they need to run in multiple languages: a REST API for fetching translations, a full admin dashboard for editing them, CSV import/export for bulk workflows, and MCP endpoints so AI tools can help translate. Drop it in, configure your locales, and start translating.

**What this solves:** Your translations shouldn't live in YAML files, scattered JSON, or a Google Sheet that five people are editing at once. This plugin keeps them in the CMS, makes them easy to edit without touching code, and serves them to your frontend with zero latency thanks to built-in caching.

> **Status:** v0.1.0 beta — actively developed, not yet published to npm.

---

## Features

- **REST API** — fetch translations by key, locale, and namespace
- **Admin dashboard** — search, filter, edit, and manage translations from the CMS
- **CSV import/export** — edit translations in Google Sheets, then import back
- **MCP-ready API** — let Claude, Cursor, or any external tool manage translations
- **Locale routing** — path-based (`/en`), query-based (`?lang=en`), or both
- **Fallback chains** — missing Spanish? Falls back to English automatically
- **Coverage tracking** — visual progress meters per locale
- **Automatic caching** — KV storage with smart invalidation, zero config
- **Unlimited locales** — English, Spanish, Japanese, whatever you need
- **Marketplace-ready** — standard plugin format, works trusted or sandboxed

---

## Quick Start

### 1. Install

```bash
npm install emdash-i18n-translations
```

### 2. Add to your EmDash config

```typescript
// astro.config.mjs
import { i18nPlugin } from "emdash-i18n-translations";

export default defineConfig({
  integrations: [
    emdash({
      plugins: [i18nPlugin()],
      // Or sandboxed on Cloudflare Workers:
      // sandboxed: [i18nPlugin()],
    }),
  ],
});
```

### 3. Configure locales (optional)

Defaults to `en`, `es`, `fr`, `de`. Customize if needed:

```typescript
i18nPlugin({
  locales: ["en", "es", "fr", "de", "ja", "zh"],
  defaultLocale: "en",
  fallbackChain: {
    es: "en",
    fr: "en",
    de: "en",
    ja: "en",
    zh: "en",
  },
  cacheTtl: 3600, // 1 hour (default)
})
```

### 4. Fetch translations in your frontend

```typescript
// src/lib/i18n.ts
const API = "/_emdash/api/plugins/emdash-i18n";

export async function t(key: string, locale = "en", namespace = "common") {
  const res = await fetch(`${API}/get?locale=${locale}&namespace=${namespace}&key=${key}`);
  const { success, value } = await res.json();
  return success ? value : key;
}

// In any Astro component:
const greeting = await t("hero.title", "es");
```

Or load all translations at once:

```typescript
export async function loadTranslations(locale: string, namespace = "common") {
  const res = await fetch(`${API}/getAll?locale=${locale}&namespace=${namespace}`);
  const { data } = await res.json();
  return data; // { hero.title: "Bienvenido", hero.cta: "Comenzar", ... }
}
```

### 5. Manage from the admin

Go to **Translations** in the EmDash sidebar. From there you can:

- View coverage stats per locale (with progress meters)
- Search and filter by key, locale, or namespace
- Edit any translation inline
- Add new translations
- Export all translations as CSV
- Import translations from CSV (paste from Google Sheets)

---

## Locale Routing

Configure how your site detects the user's locale. Set this in the plugin settings page in the admin UI.

| Mode | URL Example | When to use |
|------|-------------|-------------|
| **Path** (default) | `/en/about`, `/es/about` | SEO-friendly, most common |
| **Query** | `/about?lang=en` | Single-page apps, simpler routing |
| **Both** | Either works (path takes precedence) | Maximum flexibility |

The plugin API itself always accepts `?locale=` as a query param. The routing mode setting tells your Astro frontend how to detect the locale from incoming URLs.

Read the current setting programmatically:

```bash
curl /_emdash/api/plugins/emdash-i18n/mcp/settings
```

---

## CSV Workflow

Ideal for bulk translation updates or working with external translators.

### Export

```bash
curl /_emdash/api/plugins/emdash-i18n/export
```

Returns CSV in this format:

```csv
key,namespace,en,es,fr
hero.title,common,Welcome,Bienvenido,Bienvenue
hero.cta,common,Get Started,Comenzar,Commencer
footer.copy,common,All rights reserved,Todos los derechos reservados,
```

Open it in Google Sheets or Excel. Empty cells = missing translations.

### Import

```bash
curl -X POST /_emdash/api/plugins/emdash-i18n/import \
  -H "Content-Type: application/json" \
  -d '{ "csv": "key,namespace,en,es\nhero.title,common,Welcome,Bienvenido" }'
```

Or paste CSV directly in the admin dashboard via **Import CSV**.

---

## MCP Integration

These endpoints let AI tools (Claude, Cursor, Windsurf, etc.) manage translations programmatically. All routes are under `/_emdash/api/plugins/emdash-i18n/mcp/`.

| Route | Method | Auth | Description |
|-------|--------|------|-------------|
| `/mcp/search` | GET | Public | Search by query, locale, namespace |
| `/mcp/bulk-set` | POST | Admin | Bulk create or update translations |
| `/mcp/bulk-delete` | POST | Admin | Bulk delete translations |
| `/mcp/export` | GET | Public | Export as JSON or CSV |
| `/mcp/settings` | GET | Public | Read plugin settings |
| `/mcp/settings` | POST | Admin | Update plugin settings |

### Search

```bash
curl "/_emdash/api/plugins/emdash-i18n/mcp/search?q=welcome&locale=es&limit=10"
```

### Bulk translate with AI

```bash
curl -X POST /_emdash/api/plugins/emdash-i18n/mcp/bulk-set \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      { "locale": "es", "namespace": "common", "key": "hero.title", "value": "Bienvenido a 5e Labs" },
      { "locale": "fr", "namespace": "common", "key": "hero.title", "value": "Bienvenue chez 5e Labs" }
    ]
  }'
```

### Export as structured JSON

```bash
curl "/_emdash/api/plugins/emdash-i18n/mcp/export?format=json"
```

Returns translations grouped by `locale > namespace > key`:

```json
{
  "translations": {
    "en": { "common": { "hero.title": "Welcome" } },
    "es": { "common": { "hero.title": "Bienvenido" } }
  }
}
```

---

## API Reference

All endpoints are at `/_emdash/api/plugins/emdash-i18n/<route>`. Responses are JSON.

### Core Endpoints

| Route | Method | Auth | Description |
|-------|--------|------|-------------|
| `/get` | GET | Public | Fetch single translation |
| `/getAll` | GET | Public | Fetch all translations for locale + namespace |
| `/set` | POST | Admin | Create or update a translation |
| `/delete` | POST | Admin | Delete a translation |
| `/stats` | GET | Public | Coverage statistics per locale |
| `/export` | GET | Public | Export all translations as CSV |
| `/import` | POST | Admin | Import translations from CSV |

### GET `/get`

```
?locale=es&namespace=common&key=hero.title
```

```json
{ "success": true, "value": "Bienvenido", "cached": true }
```

If the translation is missing and fallback is enabled:

```json
{ "success": true, "value": "Welcome", "fallback": true, "fallbackLocale": "en" }
```

### GET `/getAll`

```
?locale=es&namespace=common
```

```json
{
  "success": true,
  "data": { "hero.title": "Bienvenido", "hero.cta": "Comenzar" }
}
```

### POST `/set`

```json
{ "locale": "es", "namespace": "common", "key": "hero.title", "value": "Bienvenido" }
```

Cache is automatically invalidated.

### POST `/delete`

```json
{ "locale": "es", "namespace": "common", "key": "hero.title" }
```

### GET `/stats`

```json
{
  "stats": [
    { "locale": "en", "total": 42, "translated": 42, "coverage": 100 },
    { "locale": "es", "total": 42, "translated": 38, "coverage": 90.48 }
  ]
}
```

---

## Organizing Translations

### Namespaces

Group translations by feature or section:

| Namespace | Use for |
|-----------|---------|
| `common` | Shared UI — buttons, nav, headers |
| `pages` | Page titles, hero text, descriptions |
| `forms` | Labels, placeholders, validation messages |
| `errors` | Error messages |
| `emails` | Subject lines, templates |
| `marketing` | Landing pages, campaigns |

### Key naming

Use dot notation: `hero.title`, `cta.primary`, `nav.about`. Keep keys lowercase. One translation per key.

### Fallback chains

When a translation is missing in the requested locale, the plugin checks the fallback chain. For example, if `es` falls back to `en`, requesting a missing Spanish string will return the English version (with `fallback: true` in the response).

Configure in `astro.config.mjs` or update at runtime via the settings API.

---

## Caching

Translations are cached in KV storage with a default 1-hour TTL. Cache is automatically invalidated when you create, update, or delete any translation. You never need to clear it manually.

Customize the TTL:

```typescript
i18nPlugin({ cacheTtl: 7200 }) // 2 hours
```

---

## Architecture

```
src/
  index.ts           # Plugin descriptor (build time)
  sandbox-entry.ts   # Routes and hooks (request time)
  api.ts             # Core + CSV + MCP route handlers
  admin.ts           # Block Kit admin UI
  storage.ts         # Database operations
  cache.ts           # KV caching layer
  csv.ts             # CSV parse/generate
  validation.ts      # Input validation
  constants.ts       # Centralized config
  types.ts           # TypeScript interfaces
```

**Standard format plugin** — works in both trusted (in-process) and sandboxed (Cloudflare Workers) modes. Same code, no changes needed.

**Capabilities declared:** `read:content`, `write:content`, `network:fetch` (future use).

**Storage:** One `translations` collection with composite indexes on `[locale, namespace]` and `[locale, updatedAt]`.

**Settings:** Auto-generated admin settings page via EmDash `settingsSchema`. Routing mode, default locale, supported locales, and fallback toggle are all configurable from the admin UI.

---

## Development

```bash
git clone https://github.com/alfgago/emdash-i18n.git
cd emdash-i18n
npm install
npm run build
```

Link to a local EmDash project:

```bash
npm link
cd ../your-emdash-site
npm link emdash-i18n-translations
pnpm dev
```

Watch mode for development:

```bash
npm run dev   # tsc --watch
```

---

## Roadmap

### v0.2.0
- Translation memory (suggest similar existing translations)
- Improved admin search with keyboard shortcuts
- Translation notes / context for translators

### v0.3.0
- Google Translate / DeepL auto-translation
- Translation approval workflow (translator > reviewer > publish)
- Change history with rollback

### v1.0.0
- Stable API (no breaking changes)
- Full test suite
- Published to EmDash marketplace

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for development setup, code style, and PR guidelines.

---

## License

MIT

---

## Links

- [GitHub](https://github.com/alfgago/emdash-i18n)
- [Issues](https://github.com/alfgago/emdash-i18n/issues)
- [EmDash CMS](https://github.com/nicholasgriffintn/emdash)
- [EmDash Plugin Docs](https://github.com/nicholasgriffintn/emdash/tree/main/docs)
