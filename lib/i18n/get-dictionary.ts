import 'server-only';
import { cache } from 'react';
import type { Locale } from './config';

const dictionaries = {
  en: () => import('./dictionaries/en.json').then((module) => module.default),
  sk: () => import('./dictionaries/sk.json').then((module) => module.default),
};

export const getDictionary = cache(async (locale: Locale) => {
  return dictionaries[locale]();
});
