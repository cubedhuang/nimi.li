const visits: Record<string, Record<string, number>> = {
	autoplay: { off: 83, on: 17 },
	'base theme': { dark: 57, light: 32, stone: 11 },
	'dark theme': { dark: 72, amoled: 19, dim: 9 },
	'follow system theme': { on: 65, off: 35 },
	font: { 'font-sans': 79, 'font-system': 15, 'font-serif': 6 },
	language: { en: 61, tok: 20, es: 10, fr: 6, ja: 3 },
	'light theme': { light: 91, orange: 9 },
	'show common': { on: 94, off: 6 },
	'show core': { on: 99, off: 1 },
	'show obscure': { off: 76, on: 24 },
	'show uncommon': { on: 58, off: 42 },
	sitelen: { pona: 80, sitelen: 12, jelo: 5, emosi: 3 },
	sorting: { alphabetical: 68, recognition: 23, combined: 9 },
	view: { normal: 64, compact: 22, detailed: 11, glyphs: 3 },
	width: { large: 73, full: 27 }
};

export function sampleGroups(days: string) {
	const multiplier = days === 'all' ? 180 : Number(days);
	return Object.fromEntries(
		Object.entries(visits).map(([setting, options]) => [
			setting,
			Object.entries(options).map(([option_value, count]) => ({
				setting,
				option_value,
				count: count * multiplier
			}))
		])
	);
}
