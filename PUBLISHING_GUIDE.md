# Publishing Guide

Complete step-by-step guide to publish the plugin to npm and open-source it on GitHub.

## Pre-Publishing Checklist

Before you publish, make sure everything is ready:

- [ ] npm account created at [npmjs.com](https://www.npmjs.com/signup)
- [ ] GitHub account (for open source)
- [ ] Git installed locally
- [ ] Logged in locally: `npm login` (do this once)
- [ ] All tests passing
- [ ] Documentation is complete and accurate
- [ ] Version number updated in `package.json`
- [ ] CHANGELOG.md is up to date

## Step 1: Update Package Metadata

Edit `package.json` with your actual information:

```json
{
  "author": {
    "name": "Your Name",
    "url": "https://github.com/yourusername"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/yourusername/emdash-i18n-translations.git"
  },
  "bugs": {
    "url": "https://github.com/yourusername/emdash-i18n-translations/issues"
  },
  "homepage": "https://github.com/yourusername/emdash-i18n-translations#readme"
}
```

Replace `yourusername` with your actual GitHub username.

## Step 2: Prepare for GitHub (Optional but Recommended)

If you want to open-source on GitHub (which makes the plugin easier to find and contribute to):

### Create a GitHub repository

1. Go to [github.com/new](https://github.com/new)
2. Name it: `emdash-i18n-translations`
3. **Don't** add a README or license (you already have them)
4. Click "Create repository"

### Push to GitHub

```bash
# Add GitHub as remote
git remote add origin https://github.com/yourusername/emdash-i18n-translations.git

# Set main as default branch
git branch -M main

# Push code
git push -u origin main
```

### Create first release tag

```bash
git tag -a v1.0.0 -m "Initial release"
git push origin v1.0.0
```

GitHub will automatically create a Release from this tag.

## Step 3: Update Version Number

Decide what version you're releasing:

- **1.0.0** — Initial release (what this is)
- **1.0.1** — Bug fix
- **1.1.0** — New features, no breaking changes
- **2.0.0** — Breaking changes

Update in `package.json`:

```json
{
  "version": "1.0.0"
}
```

Also update `README.md` if it mentions a version number.

## Step 4: Update CHANGELOG.md

Document what's in this release:

```markdown
## [1.0.0] - 2026-04-06

### Added
- Initial release of EmDash i18n Translations plugin
- REST API for fetching and managing translations
- Admin dashboard for managing translations
- KV caching with automatic invalidation
- Support for unlimited locales and namespaces
- Comprehensive documentation

### Features
- Zero configuration
- Multi-locale support
- Built-in coverage tracking
- ...
```

## Step 5: Build

```bash
npm run build
```

This compiles TypeScript to JavaScript. Check that `dist/` folder was created with compiled files.

## Step 6: Test the Package Locally (Optional)

Create a test tarball to make sure everything packages correctly:

```bash
npm pack
```

This creates `emdash-i18n-translations-1.0.0.tgz`. You can install it locally to test:

```bash
cd /path/to/test-emdash-project
npm install /path/to/emdash-i18n-translations/emdash-i18n-translations-1.0.0.tgz
```

If it works, delete the tarball:

```bash
rm emdash-i18n-translations-1.0.0.tgz
```

## Step 7: Commit and Tag

```bash
# Stage all changes
git add .

# Commit
git commit -m "Release v1.0.0

- Initial release of i18n plugin
- REST API for translation management
- Admin dashboard with coverage tracking
- Full documentation and examples"

# Create tag
git tag -a v1.0.0 -m "Release v1.0.0"

# Push to GitHub
git push origin main
git push origin v1.0.0
```

## Step 8: Publish to npm

```bash
npm publish
```

You'll be prompted for your npm password. Enter it.

Wait a few seconds...

Done! Your package is now on npm.

### Verify on npm

Check [npmjs.com/package/emdash-i18n-translations](https://www.npmjs.com/package/emdash-i18n-translations) (replace with your actual package name).

You should see:
- Your package name and description
- Latest version
- Install instructions
- Link to GitHub repository
- ReadMe preview

## Step 9: Create GitHub Release (if using GitHub)

```bash
# GitHub automatically creates a release from the tag
# But you can enhance it with release notes

# Go to https://github.com/yourusername/emdash-i18n-translations/releases
# Click on the v1.0.0 tag to edit it
# Add description from CHANGELOG.md
```

Or use GitHub CLI:

```bash
gh release create v1.0.0 --title "Release v1.0.0" --notes "See CHANGELOG.md"
```

## Publishing Updates

When you release version 1.0.1, 1.1.0, etc.:

1. **Update version in `package.json`**
   ```json
   {
     "version": "1.0.1"
   }
   ```

2. **Update CHANGELOG.md** with new section

3. **Build**
   ```bash
   npm run build
   ```

4. **Commit and tag**
   ```bash
   git add .
   git commit -m "Release v1.0.1

   - Bug fix: cache invalidation
   - Improvement: better error messages"
   git tag v1.0.1
   git push origin main
   git push origin v1.0.1
   ```

5. **Publish**
   ```bash
   npm publish
   ```

That's it. npm automatically uses the version from `package.json`.

## Sharing Your Plugin

Once published, share it:

### On Twitter/X

> "Just published my i18n plugin for EmDash CMS. Manage translations from the admin UI with zero config. Built for scalability. 📦
> 
> https://npmjs.com/package/emdash-i18n-translations
> #EmDash #OpenSource #i18n"

### On Dev.to

Write a blog post: "How I Built an i18n Plugin for EmDash CMS"
- Explain the problem it solves
- Show example usage
- Link to npm and GitHub

### In Communities

- EmDash Discord (if exists)
- Dev.to community
- Hashnode
- Reddit r/typescript, r/webdev
- LinkedIn

### In the EmDash Marketplace

Once the EmDash marketplace is ready, you can publish there too:

```bash
emdash plugin publish
```

It will guide you through marketplace publishing (same plugin code, easier discovery for users).

## Troubleshooting

### "npm ERR! 404 Not Found"

You're not logged in to npm. Run:
```bash
npm login
```

### "npm ERR! You do not have permission to publish"

Package name already taken. Choose a different name or use a scoped package:

```json
{
  "name": "@yourname/emdash-i18n-translations"
}
```

Then publish as scoped:
```bash
npm publish --access public
```

### "npm ERR! code ETOOMANYREQ"

Rate limiting. Wait a few minutes and try again.

### Files not showing up after publish

Make sure files are in the `"files"` array in `package.json`:

```json
{
  "files": [
    "dist",
    "src",
    "package.json",
    "README.md",
    "CHANGELOG.md",
    "LICENSE"
  ]
}
```

After adding, republish (you can publish multiple times to the same version if files are missing in earlier attempts).

### Need to unpublish?

```bash
npm unpublish emdash-i18n-translations@1.0.0
```

Only works within 72 hours of publish. After that, contact npm support.

---

## Semantic Versioning Quick Reference

```
1.0.0
│ │ │
│ │ └─ Patch: Bug fixes (1.0.1, 1.0.2, ...)
│ └──── Minor: New features, backwards compatible (1.1.0, 1.2.0, ...)
└────── Major: Breaking changes (2.0.0, 3.0.0, ...)
```

**Examples:**
- `1.0.0 → 1.0.1` — You fixed a cache bug
- `1.0.1 → 1.1.0` — You added a new API endpoint (backwards compatible)
- `1.1.0 → 2.0.0` — You changed the API format (breaking)

---

## Next Steps

After publishing:

1. **Update the plugin on your own site** to use it from npm:
   ```bash
   npm install emdash-i18n-translations
   ```

2. **Add to EmDash plugin registry** (when marketplace opens)

3. **Get feedback** from real users
   - Monitor GitHub issues
   - Respond to questions
   - Plan improvements based on usage

4. **Plan v1.1.0**
   - Fallback chains
   - Bulk import/export
   - Better UI

Happy publishing! 🚀
