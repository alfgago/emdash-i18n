# Quick Start Guide

Get the EmDash i18n Translations plugin up and running in 3 minutes.

## 1. Install

```bash
npm install emdash-i18n-translations
```

## 2. Configure

In your `astro.config.mjs`:

```typescript
import { i18nPlugin } from "emdash-i18n-translations";

export default defineConfig({
  integrations: [
    emdash({
      plugins: [i18nPlugin()],
    }),
  ],
});
```

## 3. Create a Helper

Create `src/lib/i18n.ts`:

```typescript
export async function t(
  key: string,
  locale: string = "en",
  namespace: string = "common"
) {
  const response = await fetch(
    `/_emdash/api/plugins/emdash-i18n/get?locale=${locale}&namespace=${namespace}&key=${key}`
  );
  const { success, value } = await response.json();
  return success ? value : key;
}
```

## 4. Use in Components

```astro
---
import { t } from "@/lib/i18n";

const locale = Astro.params.locale;
const title = await t("page_title", locale);
---

<h1>{title}</h1>
```

## 5. Manage Translations

Go to **Translations** in the EmDash admin dashboard to add and edit translations.

## That's it! 🎉

Your site now has full i18n support with translations managed from the CMS.

---

### Next Steps

- Read the [full API documentation](./README.md)
- Check out [example usage](./example-usage.ts)
- Explore [locales and namespacing](#locales--namespacing)

### Need help?

See [Troubleshooting](./README.md#troubleshooting) in the README.
