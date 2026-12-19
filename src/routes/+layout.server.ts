import languages from 'virtual:languages';

export function load({ locals }) {
	return { lang: locals.lang, languages };
}
