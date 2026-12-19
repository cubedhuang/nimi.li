import type { DictionaryWord } from '#lib/types.js';
import { getWordRecognition } from '#lib/util.js';

import {
	getGlyphs,
	getLipamanka,
	getSandboxGlyphs,
	getSandboxWords,
	getWords
} from './fetch';

export async function buildDictionary(
	lang: string
): Promise<Record<string, DictionaryWord>> {
	const [words, sandboxWords, glyphs, sandboxGlyphs, lipamanka] =
		await Promise.all([
			getWords({ fetch, lang }),
			getSandboxWords({ fetch, lang }),
			getGlyphs({ fetch, lang }),
			getSandboxGlyphs({ fetch, lang }),
			getLipamanka({ fetch })
		]);

	const wordGlyphs = Object.groupBy(
		Object.values({ ...glyphs, ...sandboxGlyphs }).sort(
			(a, b) => getWordRecognition(b) - getWordRecognition(a)
		),
		(glyph) => glyph.word_id
	);

	return Object.fromEntries(
		Object.values({ ...words, ...sandboxWords }).map((word) => [
			word.id,
			{
				...word,
				glyphs: wordGlyphs[word.id] ?? [],
				lipamanka: lipamanka[word.id]
			}
		])
	);
}
