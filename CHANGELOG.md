# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-04-06

### Added
- **BETA Release** of EmDash i18n Translations plugin
- REST API for fetching and managing translations
  - `GET /get` — Fetch single translation
  - `GET /getAll` — Fetch all translations for namespace
  - `POST /set` — Create/update translation
  - `POST /delete` — Delete translation
  - `GET /stats` — Get coverage statistics
- Admin dashboard for managing translations
  - View coverage statistics by locale
  - Edit translations directly in CMS
  - No coding required for content editors
- KV caching with automatic cache invalidation
- Support for unlimited locales and namespaces
- Fallback chain configuration (upcoming in v1.1)
- Works in both trusted (in-process) and sandboxed (Cloudflare Workers) modes

### Features
- Zero configuration (works out of the box)
- Multi-locale support (en, es, fr, de by default)
- Namespace organization for scalability
- Built-in coverage tracking
- Automatic cache management
- Comprehensive error handling

### Documentation
- Complete README with API reference
- Quick start guide
- Architecture documentation for developers
- Contributing guidelines
- Examples for integration with Astro

---

## Planned

### [1.1.0]
- Fallback chain support (es → en when translation missing)
- Bulk import/export from CSV/JSON
- Translation search in admin UI
- Advanced filtering and sorting

### [1.2.0]
- Integration with translation services (Google Translate, DeepL)
- Admin page for managing locales and namespaces
- Translation history and rollback
- Key management (mark as deprecated, etc.)

### [2.0.0]
- Custom content block types in editor
- Workflow approvals for translations
- Analytics on translation usage
- GraphQL API alongside REST

---

## Release Process

1. Update version in `package.json`
2. Update this file with changes
3. Commit: `git commit -am "Release v1.x.x"`
4. Tag: `git tag v1.x.x`
5. Push: `git push origin main --follow-tags`
6. Publish: `npm publish`
