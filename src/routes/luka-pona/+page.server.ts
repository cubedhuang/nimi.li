import { getDictionary, getLukaPonaSigns } from '#lib/server/fetch.js';
import type { SignData } from '#lib/types.js';

export async function load({ locals }) {
	const [words, lukaPona] = await Promise.all([
		getDictionary(locals.lang),
		getLukaPonaSigns(locals.lang)
	]);

	const lukaPonaData = Object.values(lukaPona);
	const signs: Record<string, SignData> = {};

	for (const sign of Object.values(lukaPonaData)) {
		if (signs[sign.definition]) {
			signs[sign.definition].signs.push(sign);
		} else {
			signs[sign.definition] = {
				id: sign.definition,
				words: sign.definition.split(', ').map((w) => {
					// reduce page size
					// eslint-disable-next-line @typescript-eslint/no-unused-vars
					const { glyphs, lipamanka, ...word } = words[w];
					return word;
				}),
				signs: [sign]
			};
		}
	}

	return {
		signs: Object.values(signs).sort((a, b) =>
			a.words[0].id.localeCompare(b.words[0].id)
		)
	};
}
