/**
 * Минимальный движок i18n.
 *
 * Намеренно без лишних зависимостей: нужен только словарь и функция
 * подстановки с поддержкой переменных {name}.
 */
import { ru } from './locales/ru.js';
import { en } from './locales/en.js';
import { zh } from './locales/zh.js';

export const dictionaries = { ru, en, zh };

export const languages = [
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
];

export function translate(lang, key, vars) {
  const dict = dictionaries[lang] || dictionaries.ru;
  let text = dict[key] ?? dictionaries.ru[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}
