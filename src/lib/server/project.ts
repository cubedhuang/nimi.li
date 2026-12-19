import type { Glyph, Word } from '@kulupu-linku/sona';

import { RECOGNITION_PERIOD } from '#lib/util.js';
import type { ListGlyph, ListWord } from '#lib/types.js';

export function toListWord(word: Word): ListWord {
	const recognition = word.usage[RECOGNITION_PERIOD];

	return {
		id: word.id,
		word: word.word,
		author: word.author,
		book: word.book,
		coined_era: word.coined_era,
		creation_date: word.creation_date,
		deprecated: word.deprecated,
		representations: word.representations,
		see_also: word.see_also,
		source_language: word.source_language,
		translations: word.translations,
		usage_category: word.usage_category,
		usage:
			recognition === undefined
				? {}
				: { [RECOGNITION_PERIOD]: recognition }
	};
}

export function toListGlyph(glyph: Glyph): ListGlyph {
	return {
		id: glyph.id,
		word_id: glyph.word_id,
		usage_category: glyph.usage_category
	};
}
