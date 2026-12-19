import { error } from '@sveltejs/kit';
import languages from 'virtual:languages';
import {
	getGlyphs,
	getLipamanka,
	getSandboxGlyphs,
	getSandboxWords,
	getWords
} from '#lib/server/fetch.js';
import { getWordRecognition } from '#lib/util.js';
import type { WordDetail } from '#lib/types.js';

export async function GET({ fetch, params }) {
	const { lang } = params;

	if (!Object.hasOwn(languages, lang)) {
		error(404, 'Language not found');
	}

	const [words, sandboxWords, glyphs, sandboxGlyphs, lipamanka] =
		await Promise.all([
			getWords({ fetch, lang }),
			getSandboxWords({ fetch, lang }),
			getGlyphs({ fetch, lang }),
			getSandboxGlyphs({ fetch, lang }),
			getLipamanka({ fetch })
		]);

	const wordGlyphs = Object.groupBy(
		Object.values(glyphs)
			.concat(Object.values(sandboxGlyphs))
			.sort((a, b) => getWordRecognition(b) - getWordRecognition(a)),
		(glyph) => glyph.word_id
	);

	const details: Record<string, WordDetail> = {};

	for (const word of Object.values({ ...sandboxWords, ...words })) {
		details[word.id] = {
			audio: word.audio,
			ku_data: word.ku_data,
			pu_verbatim: word.pu_verbatim,
			resources: word.resources,
			glyphs: wordGlyphs[word.id] ?? [],
			lipamanka: lipamanka[word.id]
		};
	}

	return Response.json(details, {
		headers: {
			'Cache-Control':
				'private, max-age=3600, stale-while-revalidate=604800'
		}
	});
}
