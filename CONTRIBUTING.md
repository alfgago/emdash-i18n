# Contributing to EmDash i18n Translations

Thanks for your interest in contributing! This document will guide you through the process.

## Development Setup

1. Clone the repository
2. Install dependencies: `pnpm install`
3. Start development: `pnpm dev`

## Project Structure

```
src/
  index.ts          # Plugin descriptor (runs at build time)
  sandbox-entry.ts  # Plugin runtime logic
  admin.tsx         # Admin React component
```

## Making Changes

### Plugin Logic (`sandbox-entry.ts`)

The plugin runs in two contexts:
- **Vite (build)**: The descriptor in `index.ts`
- **Runtime (server)**: The plugin definition in `sandbox-entry.ts`

When adding features:
1. Declare capabilities in `index.ts`
2. Implement handlers in `sandbox-entry.ts`
3. Add admin pages/widgets in the descriptor
4. Test with the example usage in `example-usage.ts`

### Admin UI (`admin.tsx`)

The React component can be enhanced with:
- Additional stats views
- Bulk import/export
- Translation search
- Advanced filtering

### Documentation

Keep README.md and examples up to date with any new features.

## Testing

Manual testing in a local EmDash instance:

```bash
npm link
# In your EmDash project
npm link emdash-i18n-translations
pnpm dev
```

Visit `http://localhost:3000/admin` to test the admin UI.

## Versioning

We use semantic versioning:
- **Patch**: Bug fixes
- **Minor**: New features
- **Major**: Breaking changes

Update `package.json` version before publishing.

## Publishing

To publish to the EmDash marketplace:

```bash
npm run bundle
npm run publish
```

This will create a tarball and submit it to the marketplace. Users can then install it directly from the admin UI.

## Common Tasks

### Add a new API endpoint

1. Add the route to `definePlugin({ routes })` in `sandbox-entry.ts`
2. Update the README with new endpoint documentation
3. Test from frontend using the public flag if needed

### Add a new admin page

1. Update `adminPages` in `index.ts`
2. Handle the page load in the `admin` route handler
3. Return Block Kit formatted response

### Add storage queries

1. Define indexes in `storage` in `index.ts`
2. Use `ctx.storage.<collection>.query()` in `sandbox-entry.ts`

## Code Style

- TypeScript strict mode
- No Node.js built-ins (for sandbox compatibility)
- Use Web APIs (fetch, URL, etc.)
- Clear error messages with context

## Getting Help

- Check existing issues on GitHub
- Review the [EmDash plugin docs](https://github.com/emdash-cms/emdash/docs)
- Ask in the EmDash Discord community

---

Thank you for contributing! 🙏
