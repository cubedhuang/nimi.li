import { error } from '@sveltejs/kit';
import { getDictionary, getLukaPonaSigns } from '#lib/server/fetch.js';
import { combinedWordSort, getOwn } from '#lib/util.js';
import { distance } from 'fastest-levenshtein';

export async function load({ locals, params }) {
	const [dictionary, lukaPona] = await Promise.all([
		getDictionary(locals.lang),
		getLukaPonaSigns(locals.lang)
	]);

	const word = getOwn(dictionary, params.nimi);
	const isSandbox = word?.usage_category === 'sandbox';
	const words = Object.values(dictionary).filter(
		(other) => (other.usage_category === 'sandbox') === isSandbox
	);

	if (!word) {
		const closest = words
			.map(({ word }) => ({
				word,
				distance: distance(word, params.nimi)
			}))
			.filter(
				({ word, distance }) =>
					distance < 3 || word.startsWith(params.nimi)
			)
			.sort((a, b) => a.distance - b.distance)
			.slice(0, 10)
			.map(({ word }) => word);

		if (params.nimi.length >= 10) {
			if (params.nimi.length >= 10) closest.pop();
			closest.push('kijetesantakalu');
		}

		error(404, 'Not found', { closest });
	}

	if (!isSandbox) words.sort(combinedWordSort);
	const index = words.indexOf(word);

	return {
		word,
		signs: Object.values(lukaPona).filter(
			(sign) => params.nimi === sign.definition
		),
		next: words[index + 1]?.id,
		previous: words[index - 1]?.id
	};
}
