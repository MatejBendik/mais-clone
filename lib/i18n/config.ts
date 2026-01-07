export const defaultLocale = 'en' as const;
export const locales = ['en', 'sk'] as const;

export type Locale = (typeof locales)[number];

export const localeNames: Record<Locale, string> = {
  en: 'English',
  sk: 'Slovenčina',
};
