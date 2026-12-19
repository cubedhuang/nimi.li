import { loadDictionary } from '#lib/dictionary.js';

export async function load({ fetch, parent }) {
	const { lang } = await parent();

	return { words: await loadDictionary(fetch, lang) };
}
