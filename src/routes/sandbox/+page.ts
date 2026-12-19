import { getDictionary } from '#lib/dictionary.js';

export const prerender = true;

export async function load({ fetch }) {
	return { lang: 'en', words: await getDictionary(fetch, 'en') };
}
