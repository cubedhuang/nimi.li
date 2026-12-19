import type { DictionaryWord } from './types';

export const dictionaryUrl = (lang: string) =>
	`/internal/api/words/${lang}.json`;

export async function getDictionary(
	fetch: typeof globalThis.fetch,
	lang: string
): Promise<Record<string, DictionaryWord>> {
	// using fetch while prerendering would embed the dictionary in the page
	if (import.meta.env.SSR) {
		const { buildDictionary } = await import('./server/dictionary');
		return buildDictionary(lang);
	}

	const res = await fetch(dictionaryUrl(lang));
	return res.json();
}
