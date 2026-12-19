import { client } from '@kulupu-linku/sona/client';
import { PUBLIC_BASE_URL } from '$app/env/public';
import { getRequestEvent } from '$app/server';
import type {
	CacheStorage as CfCacheStorage,
	Response as CfResponse
} from '@cloudflare/workers-types';
import { waitUntil } from 'cloudflare:workers';

import type { Dictionary } from '#lib/types.js';
import { getWordRecognition } from '#lib/util.js';

// NOTE: bump if the cache shape ever changes
const CACHE_PREFIX = 'https://nimi.li/_cache/v3/';

// stale while revalidate
const EDGE_FRESH_MS = 60 * 60 * 1000;
const EDGE_TTL_SECONDS = 7 * 24 * 60 * 60;

type Cached<T> = { data: T; lastUpdated: number };

const MEMORY_TTL = 5 * 60 * 1000;
const MEMORY_MAX_ENTRIES = 20;

const memory = new Map<string, { data: unknown; expires: number }>();

function getMemory(key: string) {
	const entry = memory.get(key);
	if (!entry) return undefined;

	memory.delete(key);
	if (entry.expires <= Date.now()) return undefined;

	// change map order
	memory.set(key, entry);
	return entry;
}

function putMemory(key: string, data: unknown) {
	memory.delete(key);
	memory.set(key, { data, expires: Date.now() + MEMORY_TTL });

	if (memory.size > MEMORY_MAX_ENTRIES) {
		memory.delete(memory.keys().next().value!);
	}
}

type CacheSource = 'memory' | 'edge' | 'edge-stale' | 'origin';

function startTiming(key: string) {
	let timings: string[];
	try {
		timings = getRequestEvent().locals.serverTimings;
	} catch {
		// prerender entries run outside of a request
		return () => {};
	}

	const [name] = key.split(':');
	const start = performance.now();

	return (source: CacheSource) => {
		const duration = (performance.now() - start).toFixed(1);
		timings.push(`${name};desc=${source};dur=${duration}`);
	};
}

function getEdgeCache() {
	return (caches as unknown as CfCacheStorage).default;
}

async function putCache<T>(cacheKey: string, data: T) {
	const entry: Cached<T> = { data, lastUpdated: Date.now() };
	const response = new Response(JSON.stringify(entry), {
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': `s-maxage=${EDGE_TTL_SECONDS}`
		}
	}) as unknown as CfResponse;
	await getEdgeCache().put(cacheKey, response);
}

export function ensureOk<
	R extends { ok: boolean; status: number; statusText: string; url: string }
>(res: R) {
	if (!res.ok) {
		throw new Error(
			`request to ${res.url} failed: ${res.status} ${res.statusText}`
		);
	}

	return res;
}

async function makeCachedRequest<T>(key: string, fetchData: () => Promise<T>) {
	// not available while building
	if (typeof caches === 'undefined') {
		return await fetchData();
	}

	const endTiming = startTiming(key);

	const remembered = getMemory(key);
	if (remembered) {
		endTiming('memory');
		return remembered.data as T;
	}

	const cacheKey = `${CACHE_PREFIX}${key}`;

	async function refresh() {
		const data = await fetchData();
		putMemory(key, data);
		waitUntil(
			putCache(cacheKey, data).catch((e) =>
				console.error('cache write failed', key, e)
			)
		);
		return data;
	}

	const response = await getEdgeCache().match(cacheKey);
	if (response) {
		const { data, lastUpdated } = (await response.json()) as Cached<T>;
		// also keeps this isolate from starting another refresh while one runs
		putMemory(key, data);

		if (Date.now() - lastUpdated <= EDGE_FRESH_MS) {
			endTiming('edge');
			return data;
		}

		waitUntil(
			refresh().catch((e) => console.error('refresh failed', key, e))
		);
		endTiming('edge-stale');
		return data;
	}

	const data = await refresh();
	endTiming('origin');
	return data;
}

const api = client({ baseUrl: PUBLIC_BASE_URL });

async function json<T>(
	request: Promise<Parameters<typeof ensureOk>[0] & { json(): Promise<T> }>
) {
	return ensureOk(await request).json();
}

export function getDictionary(lang: string) {
	return makeCachedRequest(`dictionary:${lang}`, async () => {
		const query = { lang };
		const [words, sandboxWords, glyphs, sandboxGlyphs, lipamanka] =
			await Promise.all([
				json(api.v2.words.$get({ query })),
				json(api.v2.sandbox.words.$get({ query })),
				json(api.v2.glyphs.$get({ query })),
				json(api.v2.sandbox.glyphs.$get({ query })),
				getLipamanka().catch((e) => {
					console.error('lipamanka failed', e);
					return {} as Record<string, string>;
				})
			]);

		const wordGlyphs = Object.groupBy(
			Object.values({ ...glyphs, ...sandboxGlyphs }).sort(
				(a, b) => getWordRecognition(b) - getWordRecognition(a)
			),
			(glyph) => glyph.word_id
		);

		const dictionary: Dictionary = {};

		for (const word of Object.values({ ...words, ...sandboxWords })) {
			dictionary[word.id] = {
				...word,
				glyphs: wordGlyphs[word.id] ?? [],
				lipamanka: lipamanka[word.id]
			};
		}

		return dictionary;
	});
}

export function getLukaPonaSigns(lang: string) {
	return makeCachedRequest(`luka_pona_signs:${lang}`, () =>
		json(api.v2.luka_pona.signs.$get({ query: { lang } }))
	);
}

async function getLipamanka() {
	const rawText = await fetch('https://lipamanka.gay/essays/dictionary')
		.then(ensureOk)
		.then((res) => res.text());

	const re =
		/<details(?: open)?>\s*?<summary id="([^"]+)">.*?<\/summary>\s*([\s\S]*?)\s*<\/details>/g;

	const words: Record<string, string> = {};

	let match: RegExpExecArray | null;
	while ((match = re.exec(rawText))) {
		const [, word, definition] = match;

		if (word === 'mije-and-meli') {
			words['mije'] = words['meli'] = definition;
		}

		words[word] = definition;
	}

	return words;
}
