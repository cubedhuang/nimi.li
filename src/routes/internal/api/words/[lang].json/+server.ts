import { buildDictionary } from '#lib/server/dictionary.js';

export const prerender = true;

export const entries = () => [{ lang: 'en' }];

export async function GET({ params }) {
	return Response.json(await buildDictionary(params.lang));
}
