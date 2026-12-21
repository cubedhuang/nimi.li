import { env, waitUntil } from 'cloudflare:workers';
import { building } from '$app/env';
import type { RequestEvent } from '@sveltejs/kit';

import type { Settings } from '#lib/settings/index.js';
import { usageCategories } from '#lib/util.js';

export const dayKey = (date: Date) => date.toISOString().slice(0, 10);

export function trackSettings(
	event: RequestEvent,
	response: Response,
	settings: Settings
) {
	const db = building ? undefined : env.ANALYTICS;
	const now = new Date();
	const day = dayKey(now);
	if (
		db &&
		// nthTime set by saved cookie updated with JS so this should be
		// a pretty good filter for bots
		settings.nthTime >= 1 &&
		event.request.method === 'GET' &&
		response.ok &&
		response.headers.get('content-type')?.startsWith('text/html') &&
		!event.request.headers.get('sec-purpose')?.includes('prefetch') &&
		event.cookies.get('analytics') !== day
	) {
		try {
			waitUntil(
				countSettings(db, day, event.locals.lang, settings).catch(
					(error) => {
						console.error('Could not count settings', error);
					}
				)
			);
			now.setUTCHours(24, 0, 0, 0);
			response.headers.append(
				'set-cookie',
				event.cookies.serialize('analytics', day, {
					path: '/',
					expires: now,
					httpOnly: true,
					sameSite: 'lax'
				})
			);
		} catch (error) {
			console.error('Could not schedule settings analytics', error);
		}
	}
}

async function countSettings(
	db: D1Database,
	day: string,
	language: string,
	settings: Settings
) {
	const counters: Record<string, string | boolean> = {
		language,
		'follow system theme': settings.systemTheme,
		'base theme': settings.baseTheme,
		'light theme': settings.lightTheme,
		'dark theme': settings.darkTheme,
		font: settings.font,
		sorting: settings.sortingMethod,
		sitelen: settings.sitelenMode,
		view: settings.viewMode,
		width: settings.screenWidth,
		autoplay: settings.autoplay
	};
	for (const name of usageCategories) {
		if (name !== 'sandbox')
			counters[`show ${name}`] = settings.categories.some(
				(c) => c.name === name && c.shown
			);
	}
	const values = Object.fromEntries(
		Object.entries(counters).map(([key, value]) => [
			key,
			typeof value === 'boolean' ? (value ? 'on' : 'off') : value
		])
	);
	await db
		.prepare(
			`INSERT INTO settings_counts(day, setting, option_value)
				SELECT ?, key, value FROM json_each(?) WHERE true
				ON CONFLICT(day, setting, option_value) DO UPDATE SET visits = visits + 1`
		)
		.bind(day, JSON.stringify(values))
		.run();
}
