import type { DictionaryWord } from '#lib/types.js';

export function getShownGlyphs({ usage_category, glyphs }: DictionaryWord) {
	const showAll =
		usage_category === 'sandbox' ||
		glyphs[0]?.usage_category === 'obscure' ||
		glyphs[0]?.usage_category === 'sandbox';

	return glyphs
		.filter(
			(glyph) =>
				showAll ||
				glyph.usage_category === 'core' ||
				glyph.usage_category === 'common' ||
				glyph.usage_category === 'uncommon'
		)
		.slice(0, 3);
}
