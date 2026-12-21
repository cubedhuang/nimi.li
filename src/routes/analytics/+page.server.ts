import { dev } from '$app/env';
import { env } from 'cloudflare:workers';
import { dayKey } from '#lib/server/analytics.js';

export async function load({ url }) {
	const range = url.searchParams.get('days') ?? '7';
	const days = ['1', '7', '30', 'all'].includes(range) ? range : '7';

	if (dev) {
		const { sampleGroups } = await import('./sample.server.js');
		return { days, groups: sampleGroups(days) };
	}

	const start = new Date();
	start.setUTCDate(
		start.getUTCDate() - Number(days === 'all' ? 1 : days) + 1
	);

	const db = env.ANALYTICS;
	if (!db) return { days, groups: null };

	try {
		const { results } = await db
			.prepare(
				`SELECT setting, option_value, SUM(visits) AS count
					FROM settings_counts WHERE day >= ? GROUP BY setting, option_value
					ORDER BY setting, count DESC, option_value`
			)
			.bind(days === 'all' ? '' : dayKey(start))
			.all<{ setting: string; option_value: string; count: number }>();

		const groups = Object.groupBy(results, (row) => row.setting);

		return { days, groups };
	} catch (error) {
		console.error('Could not load settings counts', error);
		return { days, groups: null };
	}
}
