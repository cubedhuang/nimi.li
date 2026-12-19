import type { Dictionary } from './types';

export async function loadDictionary(
	fetch: typeof globalThis.fetch,
	lang: string
): Promise<Dictionary> {
	// using fetch on the server would embed the whole dictionary in the page
	if (import.meta.env.SSR) {
		const { getDictionary } = await import('./server/fetch');
		return getDictionary(lang);
	}

	const res = await fetch(`/internal/api/words/${lang}`);
	return res.json();
}
