import languages from 'virtual:languages';
import { SETTINGS_COOKIE } from '#lib/settings/index.js';

export function load({ cookies, locals }) {
	return {
		lang: locals.lang,
		languages,
		settingsCookie: cookies.get(SETTINGS_COOKIE)
	};
}
