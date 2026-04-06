# START HERE

Welcome to the EmDash i18n Translations Plugin codebase.

Choose what you need based on your role:

## 👤 I'm a User (Want to install the plugin)

**Start here:** [QUICK-START.md](./QUICK-START.md)

Five minutes to get translations working in your EmDash site.

## 🧑‍💻 I'm a Developer (Want to understand the code)

**Read in this order:**

1. [README.md](./README.md) — What the plugin does
2. [ARCHITECTURE.md](./ARCHITECTURE.md) — How it's designed
3. [CODEBASE_MAP.md](./CODEBASE_MAP.md) — Where everything is
4. [CONTRIBUTING.md](./CONTRIBUTING.md) — How to develop locally

## 🤖 I'm an LLM (Reading this to understand the codebase)

**Read CODEBASE_MAP.md** — It has a special section for you with:
- Quick reference table for common tasks
- File-by-file breakdown
- Dependencies map
- Pattern explanations

**Use ARCHITECTURE.md** when you need to understand design decisions.

## 🚀 I'm Publishing This (Want to release to npm)

**Follow:** [PUBLISHING_GUIDE.md](./PUBLISHING_GUIDE.md)

Step-by-step instructions for publishing to npm and GitHub.

## 📝 I'm Maintaining This (Reviewing the code)

**Check:** [SUMMARY.md](./SUMMARY.md)

Complete overview of the project structure, design principles, and implementation details.

---

## Quick Commands

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Watch mode (rebuild on changes)
npm run dev

# Test locally (from an EmDash project)
npm link
cd /path/to/emdash-project
npm link emdash-i18n-translations
```

---

## File Directory

| File | Purpose |
|------|---------|
| `README.md` | User guide & API docs |
| `QUICK-START.md` | 3-minute setup |
| `ARCHITECTURE.md` | Design & principles (for developers & LLMs) |
| `CODEBASE_MAP.md` | Code navigation guide (optimized for LLMs) |
| `CONTRIBUTING.md` | Development guidelines |
| `PUBLISHING_GUIDE.md` | How to publish to npm/GitHub |
| `SUMMARY.md` | Complete project overview |
| `CHANGELOG.md` | Release history |
| `src/` | Source code (modular, well-documented) |
| `package.json` | npm metadata |

---

## What This Plugin Does (30 seconds)

- Manages translations for multi-language sites
- Provides a REST API to fetch translations (`/get`, `/getAll`, `/stats`)
- Admin dashboard to edit translations in the CMS
- Automatic caching so sites don't slow down
- Shows coverage (which locales need work)
- Works with unlimited locales and namespaces

---

## Key Design Features

✅ **DRY** — No repeated code; centralized constants and modules  
✅ **SOLID** — Each module has one job; easy to extend  
✅ **Documented** — Every file, function, and decision explained  
✅ **LLM-friendly** — CODEBASE_MAP.md helps AI understand the code  
✅ **Production-ready** — Error handling, validation, security  
✅ **Open-source** — MIT licensed, easy to publish  

---

## Next Steps

1. **If installing:** → [QUICK-START.md](./QUICK-START.md)
2. **If developing:** → [ARCHITECTURE.md](./ARCHITECTURE.md)
3. **If publishing:** → [PUBLISHING_GUIDE.md](./PUBLISHING_GUIDE.md)
4. **If exploring:** → [CODEBASE_MAP.md](./CODEBASE_MAP.md)

---

## Questions?

- **How do I use this?** → README.md
- **How does this work?** → ARCHITECTURE.md
- **Where's the code for X?** → CODEBASE_MAP.md
- **How do I contribute?** → CONTRIBUTING.md
- **How do I publish?** → PUBLISHING_GUIDE.md

---

**Last updated:** April 2026  
**License:** MIT  
**Status:** Production Ready
