import { error } from '@sveltejs/kit';
import languages from 'virtual:languages';
import { getDictionary } from '#lib/server/fetch.js';

export async function GET({ params }) {
	if (!Object.hasOwn(languages, params.lang)) {
		error(404, 'Language not found');
	}

	return Response.json(await getDictionary(params.lang), {
		headers: {
			'Cache-Control':
				'private, max-age=3600, stale-while-revalidate=604800'
		}
	});
}
