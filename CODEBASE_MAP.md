# Codebase Map for LLMs

This file helps LLMs (and humans) quickly navigate and understand the codebase structure.

## Quick Reference

**Need to...** → **Go to...**

| Task | File | Key Functions |
|------|------|----------------|
| Add a new API route | `src/api.ts` + `src/sandbox-entry.ts` | `handleX()` + route definition |
| Change caching logic | `src/cache.ts` | `getFromCache()`, `setInCache()`, `invalidateRelatedCache()` |
| Change data storage | `src/storage.ts` | `saveTranslation()`, `getTranslation()`, `deleteTranslation()` |
| Add validation | `src/validation.ts` | `validateRequired()`, `isValidKey()`, etc. |
| Fix an error message | `src/constants.ts` | `ERRORS` object |
| Change default values | `src/constants.ts` | `DEFAULT_*` constants |
| Understand the types | `src/types.ts` | `TranslationEntry`, `ApiResponse`, etc. |
| Admin UI | `src/admin.tsx` | React component |
| Plugin metadata | `src/index.ts` | `i18nPlugin()` function |

## File-by-File Breakdown

### Core Plugin Files

#### `src/index.ts` (170 lines)
**Purpose:** Plugin descriptor that runs at build time

**Key exports:**
- `i18nPlugin()` — Returns plugin metadata

**What it defines:**
- Plugin id, version, capabilities
- Storage schema
- Admin pages/widgets

**Rarely changes.** Only touch when adding new capabilities, storage collections, or admin pages.

---

#### `src/sandbox-entry.ts` (120 lines)
**Purpose:** Main plugin runtime entry point

**Key exports:**
- Default export: `definePlugin()` with hooks and routes

**What it defines:**
- `plugin:install` hook
- `plugin:uninstall` hook
- All route definitions (get, set, delete, stats, admin)

**Rarely changes significantly.** If adding routes, import handler from `api.ts` and add route definition here.

---

### Modular Utilities

#### `src/types.ts` (40 lines)
**Purpose:** Central TypeScript interfaces

**Key types:**
```typescript
TranslationEntry      // { id, locale, namespace, key, value, ... }
TranslationStats      // { locale, total, translated, coverage }
ApiResponse          // { success, error?, ... }
RouteContext         // { request, input? }
ValidationResult     // { valid, error? }
```

**When to edit:** Adding a new data structure to the system

---

#### `src/constants.ts` (65 lines)
**Purpose:** Single source of truth for all magic strings and numbers

**Key constants:**
- `KV_CACHE_PREFIX` — Prefix for all cache keys
- `DEFAULT_CACHE_TTL` — How long to cache (3600 seconds)
- `DEFAULT_NAMESPACE` — Default namespace ("common")
- `ERRORS` — Error messages
- `SUCCESS` — Success messages
- `LOG` — Log message templates

**When to edit:** Changing defaults, error messages, or adding new error types

**Rule:** If you write a string or number in code that might appear elsewhere, make it a constant.

---

#### `src/validation.ts` (70 lines)
**Purpose:** Input validation logic

**Key functions:**
- `validateRequired(data, fields)` — Check required fields
- `isValidLocale(locale)` — Validate locale format
- `isValidKey(key)` — Validate translation key format
- `isValidNamespace(namespace)` — Validate namespace format

**When to edit:** Adding new validation rules or formats

**Pattern:**
```typescript
export function isValid*(input: string): boolean {
  return /^[pattern]$/.test(input);
}
```

---

#### `src/cache.ts` (130 lines)
**Purpose:** All KV cache operations

**Key functions:**
- `makeCacheKey(...parts)` — Build cache key from parts
- `getFromCache(ctx, key)` — Retrieve from cache
- `setInCache(ctx, key, value, ttl)` — Store in cache
- `deleteFromCache(ctx, key)` — Remove from cache
- `invalidateRelatedCache(ctx, locale, namespace, key)` — Clear related entries

**When to edit:** Changing cache strategy, TTL, key format, or invalidation logic

**Design detail:** All cache errors are caught and logged; caching is optional. The plugin works without cache (slower but functional).

---

#### `src/storage.ts` (140 lines)
**Purpose:** Database query and mutation layer

**Key functions:**
- `makeTranslationId(locale, namespace, key)` — Build composite ID
- `getTranslation(ctx, locale, namespace, key)` — Fetch one
- `getAllTranslations(ctx, locale, namespace)` — Fetch all in namespace
- `saveTranslation(ctx, locale, namespace, key, value)` — Create/update
- `deleteTranslation(ctx, locale, namespace, key)` — Delete
- `getTranslationStats(ctx)` — Calculate coverage

**When to edit:** Changing data model, query logic, or adding new query types

**Design detail:** All storage operations go through `ctx.storage.translations` collection. No raw database access.

---

#### `src/api.ts` (220 lines)
**Purpose:** Implementation of each API route

**Key functions:**
- `handleGet(routeCtx, ctx)` → GET /get
- `handleGetAll(routeCtx, ctx)` → GET /getAll
- `handleSet(routeCtx, ctx)` → POST /set
- `handleDelete(routeCtx, ctx)` → POST /delete
- `handleStats(routeCtx, ctx)` → GET /stats
- `handleAdmin(routeCtx, ctx)` → Admin page

**When to edit:** Most changes go here. Adding routes? Add handler here first, then wire it up in `sandbox-entry.ts`.

**Pattern in every handler:**
```typescript
export async function handleX(routeCtx, ctx) {
  try {
    // 1. Parse input from query params or body
    // 2. Validate using validation.ts
    // 3. Check cache using cache.ts
    // 4. Fall back to storage using storage.ts
    // 5. Update cache
    // 6. Return success response
  } catch (error) {
    ctx.log.error("Error in handleX", { error });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}
```

Each handler is a self-contained function (no side effects on the handler itself).

---

#### `src/admin.tsx` (200 lines)
**Purpose:** React admin UI component

**Key component:**
- `TranslationsAdmin()` — Main admin interface

**Features:**
- Coverage stats display
- Translation table with filtering
- Edit/delete buttons
- Inline editing with save/cancel

**When to edit:** Improving admin UI, adding features like import/export, better filtering

---

### Configuration & Documentation

#### `package.json`
**What it defines:**
- Package metadata for npm publishing
- Build scripts
- Dependencies and peer dependencies
- Export paths for different entry points

**When to edit:**
- Releasing a new version (bump `version`)
- Adding npm scripts
- Updating dependencies

**Note:** Before publishing, ensure `repository.url`, `author.name`, and other metadata are correct.

---

#### `tsconfig.json`
**TypeScript configuration**

**Key settings:**
- `target: "ES2022"` — Modern JavaScript
- `module: "ES2022"` — ES modules
- `strict: true` — Strict type checking
- `skipLibCheck: true` — Skip checking node_modules

**Rarely changes.**

---

#### `README.md`
**User documentation**

**Sections:**
- What the plugin does (top)
- Installation steps
- Usage examples
- API reference
- Troubleshooting
- Publishing to npm

**When to edit:** Adding features, changing defaults, fixing errors, improving examples

---

#### `ARCHITECTURE.md`
**Developer documentation**

**Sections:**
- Design philosophy (DRY, SOLID)
- File structure
- Data flow diagrams
- Module responsibilities
- Design patterns

**When to edit:** Making architectural changes, explaining new patterns

---

#### `CONTRIBUTING.md`
**Contribution guidelines**

**Sections:**
- Development setup
- Making changes
- Testing
- Code style
- Publishing

**When to edit:** Changing development workflow

---

#### `CHANGELOG.md`
**Release history**

**Format:** Keep a Changelog format

**When to edit:** Every release, document what changed

---

## Common Tasks

### Adding a New Route

1. **Implement handler in `src/api.ts`:**
   ```typescript
   export async function handleMyRoute(routeCtx, ctx) {
     // ... implementation
     return { success: true, data };
   }
   ```

2. **Add route in `src/sandbox-entry.ts`:**
   ```typescript
   myRoute: {
     public: true, // or remove for admin-only
     handler: async (routeCtx, ctx) => {
       return handleMyRoute(routeCtx, ctx);
     },
   }
   ```

3. **Document in `README.md` API section**

### Changing an Error Message

1. Update `src/constants.ts` in `ERRORS` object
2. Uses are automatically updated (thanks to constants!)

### Modifying Cache Strategy

1. Edit `src/cache.ts`
2. All cache operations go through these functions
3. Changes propagate automatically

### Understanding a Bug

1. Read the relevant handler in `src/api.ts`
2. Trace calls to `storage.ts`, `cache.ts`, `validation.ts`
3. Check error messages in `constants.ts`
4. Add debug logs to `ctx.log`

---

## Dependencies Map

```
sandbox-entry.ts
├── api.ts
│   ├── validation.ts
│   ├── storage.ts
│   │   └── types.ts
│   ├── cache.ts
│   │   └── constants.ts
│   └── constants.ts
├── constants.ts
└── types.ts

admin.tsx (React component, standalone)

index.ts (descriptor, no runtime dependencies)
```

**Key insight:** Higher-level modules import lower-level modules. Lower-level modules never import higher-level modules. This creates a clear dependency flow.

---

## Testing (Future)

When tests are added, they'll follow this structure:

```
tests/
  unit/
    cache.test.ts        # Mock storage, test cache logic
    storage.test.ts      # Mock ctx, test queries
    validation.test.ts   # Pure functions
    api.test.ts          # Mock cache/storage, test handlers
  integration/
    routes.test.ts       # Real flow: request → response
  fixtures/
    translations.json    # Test data
```

Each test imports modules and mocks their dependencies.

---

## For LLMs: How to Use This Map

When you're asked to modify the codebase:

1. **Find your task** in the "Quick Reference" table
2. **Read the file breakdown** for that file
3. **Check "Dependencies Map"** to understand what gets imported
4. **Follow "Common Tasks"** pattern if it matches your work
5. **Read ARCHITECTURE.md** if you need to understand design decisions

Example: "Add a webhook integration for when translations change"
- Task: "Adding a new feature"
- Go to: `src/api.ts` and `src/sandbox-entry.ts`
- Also consider: `src/constants.ts` (for webhook URLs), `src/cache.ts` (for cache invalidation)
- Pattern: Follow the existing handler pattern in `api.ts`
