# Plugin Architecture

This document explains how the i18n plugin is structured and designed. It's written for both humans and LLMs who need to understand the codebase.

## Design Philosophy

**DRY (Don't Repeat Yourself)**
- Common logic is extracted into modules
- Cache operations use a single `cache.ts` module
- Storage operations use a single `storage.ts` module
- All error messages are constants in `constants.ts`

**SOLID Principles**
- **Single Responsibility**: Each module has one job
  - `storage.ts` — database operations only
  - `cache.ts` — caching only
  - `validation.ts` — validation only
  - `api.ts` — route handlers only
- **Open/Closed**: New routes can be added without modifying existing code
- **Liskov Substitution**: All handlers return the same `ApiResponse` format
- **Interface Segregation**: Each module exports only what it needs to
- **Dependency Inversion**: Modules depend on abstractions (`PluginContext`) not concrete implementations

## File Structure

```
src/
  index.ts              — Plugin descriptor (build-time, runs in Vite)
  sandbox-entry.ts      — Route definitions and lifecycle hooks
  admin.tsx             — React admin UI component
  
  # Modular utilities (each with a single responsibility)
  api.ts                — Request handlers for each route
  storage.ts            — Database operations (get, put, delete, query)
  cache.ts              — KV cache operations
  validation.ts         — Input validation functions
  constants.ts          — Magic strings and numbers
  types.ts              — TypeScript interfaces

README.md               — User guide
ARCHITECTURE.md         — This file
CONTRIBUTING.md         — Development guide
QUICK-START.md          — 3-minute setup
```

## Data Flow

### Fetching a translation (GET /get)

```
Browser/Frontend
    ↓
GET /_emdash/api/plugins/emdash-i18n/get?locale=es&key=hello
    ↓
sandbox-entry.ts (handleGet route)
    ↓
api.ts (handleGet function)
    ├→ validation.ts (validateRequired)
    ├→ cache.ts (getFromCache) ← Check cache first
    └→ storage.ts (getTranslation) ← If not cached
        └→ ctx.storage.translations.query()
    ↓
cache.ts (setInCache) ← Cache the result
    ↓
Return { success: true, value: "Hola" }
```

### Saving a translation (POST /set)

```
Admin Dashboard
    ↓
POST /_emdash/api/plugins/emdash-i18n/set
    ↓ Body: { locale: "es", namespace: "common", key: "hello", value: "Hola" }
    ↓
sandbox-entry.ts (set route)
    ↓
api.ts (handleSet function)
    ├→ validation.ts (validateRequired)
    ├→ storage.ts (saveTranslation)
    │   └→ ctx.storage.translations.put()
    └→ cache.ts (invalidateRelatedCache) ← Clear related caches
        ├→ Delete cache key "i18n:es:common:hello"
        ├→ Delete cache key "i18n:es:common:*"
        └→ Delete cache key "i18n:stats"
    ↓
Return { success: true, id: "es:common:hello", message: "Translation saved" }
```

## Module Responsibilities

### `types.ts`
**Single Responsibility:** Define all data structures

**What goes here:** TypeScript interfaces, types, enums
**What doesn't:** Business logic, utilities

**Key types:**
- `TranslationEntry` — A single translation in storage
- `ApiResponse` — Standard format all routes return
- `RouteContext` — What EmDash passes to route handlers
- `ValidationResult` — Result of input validation

### `constants.ts`
**Single Responsibility:** Store all magic strings and numbers

**What goes here:**
- Cache key prefixes
- Default values (namespace, locale, ttl)
- Error messages
- Success messages
- Log messages

**Why:** Makes numbers/strings easy to change globally without grep

### `validation.ts`
**Single Responsibility:** Validate user input

**Exported functions:**
- `validateRequired(data, fields)` — Check required fields exist
- `isValidLocale(locale)` — Check locale format (e.g., "en", "es")
- `isValidKey(key)` — Check key format (lowercase, dots allowed)
- `isValidNamespace(namespace)` — Check namespace format

**Why:** Input validation logic is reusable and testable

### `cache.ts`
**Single Responsibility:** Manage KV cache operations

**Exported functions:**
- `makeCacheKey(...parts)` — Build a cache key from parts
- `getFromCache(ctx, key)` — Retrieve from cache
- `setInCache(ctx, key, value, ttl)` — Store in cache
- `deleteFromCache(ctx, key)` — Remove from cache
- `invalidateRelatedCache(ctx, locale, namespace, key)` — Clear related entries

**Key design decisions:**
- All cache operations wrap with try/catch and log warnings (caching is optional)
- Cache doesn't throw errors; the plugin works without it
- Related caches are invalidated together (single translation, namespace, stats)

### `storage.ts`
**Single Responsibility:** Query and mutate the translation database

**Exported functions:**
- `makeTranslationId(locale, namespace, key)` — Build composite ID
- `getTranslation(ctx, locale, namespace, key)` — Fetch one
- `getAllTranslations(ctx, locale, namespace)` — Fetch all in namespace
- `saveTranslation(ctx, locale, namespace, key, value)` — Create/update
- `deleteTranslation(ctx, locale, namespace, key)` — Remove
- `getTranslationStats(ctx)` — Calculate coverage statistics

**Key design decisions:**
- All functions use the same `ctx.storage.translations` collection
- IDs are composite strings (locale:namespace:key) to avoid collisions
- Stats calculation happens here, not in the route handler

### `api.ts`
**Single Responsibility:** Implement each API route

**Exported handlers:**
- `handleGet(ctx)` — GET /get
- `handleGetAll(ctx)` — GET /getAll
- `handleSet(ctx)` — POST /set
- `handleDelete(ctx)` — POST /delete
- `handleStats(ctx)` — GET /stats
- `handleAdmin(ctx)` — Admin page handler

**Pattern for each handler:**
```typescript
export async function handleGet(routeCtx, ctx) {
  try {
    // 1. Parse input
    // 2. Validate
    // 3. Try cache
    // 4. Fall back to storage
    // 5. Cache result
    // 6. Return response
  } catch (error) {
    ctx.log.error(...);
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}
```

Each handler:
- Validates input using `validation.ts`
- Checks cache using `cache.ts`
- Queries storage using `storage.ts`
- Returns standard `ApiResponse` format
- Logs errors (never throws; returns error response instead)

### `sandbox-entry.ts`
**Single Responsibility:** Wire up routes and hooks

**What goes here:**
- `definePlugin()` call with route definitions
- Lifecycle hooks (install, uninstall)
- Inline comments explaining each route

**What doesn't:** Business logic (that's in `api.ts`)

**Why:** This is the "glue" that ties EmDash to our handlers

### `index.ts`
**Single Responsibility:** Declare plugin metadata

**What goes here:**
- Plugin ID, version, format
- Capabilities (what permissions the plugin needs)
- Storage schema definitions
- Admin pages / widgets

**What doesn't:** Any business logic or routes (those are in sandbox-entry.ts)

**Why:** This runs at build time in Vite; runtime code goes in sandbox-entry.ts

## Design Patterns

### Error Handling Pattern

All handlers follow this pattern:
```typescript
export async function handleX(routeCtx, ctx) {
  try {
    // Validate
    const validation = validateRequired(input, ["field1", "field2"]);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }
    // Logic...
    return { success: true, data };
  } catch (error) {
    ctx.log.error("Error in handleX", { error: String(error) });
    return { success: false, error: ERRORS.INTERNAL_SERVER_ERROR };
  }
}
```

**Key principles:**
- Validate input immediately
- Return error response (don't throw)
- Always log the actual error
- Users see generic "Internal server error" (don't leak stack traces)

### Cache Invalidation Pattern

When a translation is saved or deleted:
```typescript
await invalidateRelatedCache(ctx, locale, namespace, key);
```

This clears three caches in one function:
1. `i18n:es:common:hello` — The specific translation
2. `i18n:es:common:*` — All translations in that namespace
3. `i18n:stats` — Statistics (coverage changed)

One function call, three cache entries cleared. Avoids duplication and makes it harder to miss an invalidation.

### Composite ID Pattern

Translations are stored with composite IDs: `es:common:hello`

**Why?**
- Single string key (EmDash storage works with strings)
- No risk of collisions (combining three parts)
- Easy to debug (ID directly maps to data)
- Easy to parse back (`parseTranslationId(id)`)

## Adding a New Route

To add a new GET /my-route endpoint:

1. **Add the handler** in `api.ts`:
   ```typescript
   export async function handleMyRoute(routeCtx, ctx) {
     // ... implementation
     return { success: true, data };
   }
   ```

2. **Add the route** in `sandbox-entry.ts`:
   ```typescript
   myRoute: {
     public: true, // or remove this line for admin-only
     handler: async (routeCtx, ctx) => {
       return handleMyRoute(routeCtx, ctx);
     },
   }
   ```

3. **Document it** in `README.md`

That's it. No duplication, clean separation of concerns.

## Testing (Future)

Once a test framework is added, tests would follow this structure:
```
tests/
  unit/
    storage.test.ts    — Storage operations
    cache.test.ts      — Cache operations
    validation.test.ts — Input validation
    api.test.ts        — Route handlers
  integration/
    routes.test.ts     — Full request/response cycle
```

Each unit test would be isolated:
- Storage tests use a mock ctx
- Cache tests use a mock ctx
- API tests use real validation/storage/cache modules

## Deployment Considerations

### Trusted Mode (In-Process)
The plugin runs in your main server process.
- Full database access
- No isolation
- Faster (no network overhead)
- Use for self-hosted deployments

### Sandboxed Mode (Cloudflare Workers)
The plugin runs in an isolated V8 isolate on Cloudflare.
- Limited to declared capabilities
- Requests to storage/cache go through RPC
- Slower but safer
- Required for marketplace publishing

**Code compatibility:** Same code runs in both modes. No changes needed.

The modular design ensures the plugin can run securely in both contexts without code duplication.

## For LLMs

If you're an LLM reading this to understand or modify the codebase:

1. **Start with README.md** — User perspective of what the plugin does
2. **Read this file** — Architecture and design decisions
3. **Look at types.ts** — Understand the data structures
4. **Look at constants.ts** — Understand the configuration
5. **Look at a route handler in api.ts** — Understand the pattern
6. **Look at sandbox-entry.ts** — See how it all wires together

When adding features:
- Add types to `types.ts` first
- Add constants to `constants.ts` if needed
- Implement the handler in `api.ts` (reuse validation, storage, cache utilities)
- Wire it up in `sandbox-entry.ts`
- Document in `README.md`

The modular structure means you'll touch multiple files, but each change is small and focused.
