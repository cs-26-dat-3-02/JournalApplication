import { useSyncExternalStore } from "react";
import da from "./da.json";
import de from "./de.json";
import en from "./en.json";

/** Every text key, taken from `da.json`, so a missing or misspelt key fails in `tsc`. */
export type TextKey = keyof typeof da;

/** `K` without `_one`, or `never` if `K` does not end in `_one`. */
type WithoutOne<K> = K extends `${infer B}_one` ? B : never;

/** The keys that have a `_one` and an `_other` form, without the suffix. */
export type PluralKey = WithoutOne<TextKey>;

export type TextParams = Record<string, string | number>;

export type Language = "da" | "en" | "de";

type Listener = (language: Language) => void;

const dictionaries: Record<Language, Record<TextKey, string>> = {
	da,
	en,
	de,
};

let currentLanguage: Language = "da";
const listeners = new Set<Listener>();

/**
 * Gets the language the app is shown in.
 *
 * @returns The language code, e.g. `da`.
 */
export function getLanguage(): Language {
	return currentLanguage;
}

/**
 * Changes the language of the app and tells every subscriber about it.
 *
 * @param language - The new language.
 */
export function setLanguage(language: Language): void {
	if (language === currentLanguage) return;
	currentLanguage = language;
	for (const listener of listeners) listener(currentLanguage);
}

/**
 * Calls `listener` every time the language changes.
 *
 * @param listener - The function to call with the new language.
 * @returns A function that stops the calls again.
 */
export function subscribeLanguage(listener: Listener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/**
 * Gets the current language and re-renders the component when it changes.
 *
 * @returns The current language.
 */
export function useLanguage() {
	return useSyncExternalStore(subscribeLanguage, getLanguage);
}

/**
 * Looks up a text shown in the app using the currently selected language.
 *
 * @param key - The text's key in `da.json`, e.g. `"note.save"`.
 * @param params - Values for the `{name}` placeholders in the text.
 * @param language - The language to look up, defaulting to the active UI language.
 * @returns The text with the placeholders filled in.
 */
export function t(
	key: TextKey,
	params: TextParams = {},
	language: Language = currentLanguage,
): string {
	const template = dictionaries[language]?.[key] ?? dictionaries.da[key] ?? key;
	return template.replace(/\{(\w+)\}/g, (match, name: string) =>
		name in params ? String(params[name]) : match,
	);
}

/**
 * Looks up a text that depends on a count, e.g. `1 notering` or `3 noteringer`.
 *
 * @param key - The key without `_one` or `_other`, e.g. `"combined.count"`.
 * @param count - The count, also put into the text as `{count}`.
 * @param params - Values for the other placeholders in the text.
 * @returns The `_one` text when `count` is 1, otherwise the `_other` text.
 */
export function tn(
	key: PluralKey,
	count: number,
	params: TextParams = {},
): string {
	const form = count === 1 ? "one" : "other";
	return t(`${key}_${form}` as TextKey, { ...params, count });
}
