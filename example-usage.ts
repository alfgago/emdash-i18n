/**
 * Example: Using the i18n plugin in an Astro component
 */

// src/lib/i18n-helper.ts
export async function getTranslation(
  key: string,
  locale: string = "en",
  namespace: string = "common",
  fallback: string = key
): Promise<string> {
  try {
    const response = await fetch(
      `/_emdash/api/plugins/emdash-i18n/get?locale=${encodeURIComponent(
        locale
      )}&namespace=${encodeURIComponent(namespace)}&key=${encodeURIComponent(
        key
      )}`
    );

    if (!response.ok) {
      return fallback;
    }

    const data = await response.json();
    if (data.success) {
      return data.value;
    }
    return fallback;
  } catch (error) {
    console.error(`Failed to fetch translation: ${key}`, error);
    return fallback;
  }
}

export async function getTranslations(
  locale: string = "en",
  namespace: string = "common"
): Promise<Record<string, string>> {
  try {
    const response = await fetch(
      `/_emdash/api/plugins/emdash-i18n/getAll?locale=${encodeURIComponent(
        locale
      )}&namespace=${encodeURIComponent(namespace)}`
    );

    if (!response.ok) {
      return {};
    }

    const data = await response.json();
    if (data.success) {
      return data.data;
    }
    return {};
  } catch (error) {
    console.error(`Failed to fetch translations for ${namespace}`, error);
    return {};
  }
}

// ---

// src/pages/[locale]/example.astro
import { getTranslation, getTranslations } from "@/lib/i18n-helper";

export async function getStaticPaths() {
  return [
    { params: { locale: "en" } },
    { params: { locale: "es" } },
    { params: { locale: "fr" } },
  ];
}

const { locale } = Astro.params;

// Single translation
const welcome = await getTranslation("welcome", locale, "common");

// All translations for a namespace
const commonTranslations = await getTranslations(locale, "common");
const pages = commonTranslations.pages || "Pages";

---

<html lang={locale}>
  <head>
    <title>{welcome}</title>
  </head>
  <body>
    <h1>{welcome}</h1>
    <nav>
      <a href={`/${locale}/`}>Home</a>
      <a href={`/${locale}/about`}>{pages}</a>
    </nav>
  </body>
</html>

// ---

// src/components/Header.astro (with React island)
import { getTranslations } from "@/lib/i18n-helper";

interface Props {
  locale: string;
}

const { locale } = Astro.props;
const navTranslations = await getTranslations(locale, "navigation");

---

<header>
  <nav>
    {
      Object.entries(navTranslations).map(([key, label]) => (
        <a href={`/${locale}/${key}`}>{label}</a>
      ))
    }
  </nav>
</header>

// ---

// src/components/LanguageSwitcher.tsx (React component with client:load)
import { useEffect, useState } from "react";

interface Props {
  currentLocale: string;
}

export function LanguageSwitcher({ currentLocale }: Props) {
  const [locales] = useState(["en", "es", "fr", "de"]);

  return (
    <select
      value={currentLocale}
      onChange={(e) => {
        const newLocale = e.target.value;
        const path = window.location.pathname.replace(
          new RegExp(`^/${currentLocale}`),
          `/${newLocale}`
        );
        window.location.href = path || `/${newLocale}/`;
      }}
    >
      {locales.map((locale) => (
        <option key={locale} value={locale}>
          {locale.toUpperCase()}
        </option>
      ))}
    </select>
  );
}
