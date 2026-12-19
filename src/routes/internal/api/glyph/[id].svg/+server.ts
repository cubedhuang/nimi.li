import { error } from '@sveltejs/kit';
import { getDictionary } from '#lib/server/fetch.js';

export const prerender = true;

export async function entries() {
	const dictionary = await getDictionary('en');

	return Object.values(dictionary)
		.flatMap((word) => word.glyphs)
		.map(({ id }) => ({ id }));
}

export async function GET({ fetch, params }) {
	const response = await fetch(
		`https://raw.githubusercontent.com/lipu-linku/ijo/main/sitelenpona/static/${params.id}.svg`
	);

	if (!response.ok) {
		error(404, 'Glyph not found');
	}

	return new Response(await response.text(), {
		headers: { 'Content-Type': 'image/svg+xml' }
	});
}
