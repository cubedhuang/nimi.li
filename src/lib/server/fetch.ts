import { client } from '@kulupu-linku/sona/client';
import { PUBLIC_BASE_URL } from '$app/env/public';
import { getRequestEvent } from '$app/server';
import type {
	CacheStorage as CfCacheStorage,
	Response as CfResponse
} from '@cloudflare/workers-types';
import { waitUntil } from 'cloudflare:workers';

// NOTE: bump if the cache shape ever changes
const CACHE_PREFIX = 'https://nimi.li/_cache/v2/';

// stale while revalidate
const EDGE_FRESH_MS = 60 * 60 * 1000;
const EDGE_TTL_SECONDS = 7 * 24 * 60 * 60;

type Cached<T> = { data: T; lastUpdated: number };

const MEMORY_TTL = 5 * 60 * 1000;
const MEMORY_MAX_ENTRIES = 40;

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

type RequestEvent = {
	fetch: typeof globalThis.fetch;
};

export async function getWords({
	fetch,
	lang
}: RequestEvent & { lang: string }) {
	return makeCachedRequest(`words:${lang}`, () =>
		client({ fetch, baseUrl: PUBLIC_BASE_URL })
			.v2.words.$get({ query: { lang } })
			.then(ensureOk)
			.then((res) => res.json())
	);
}

export async function getGlyphs({
	fetch,
	lang
}: RequestEvent & { lang: string }) {
	return makeCachedRequest(`glyphs:${lang}`, () =>
		client({ fetch, baseUrl: PUBLIC_BASE_URL })
			.v2.glyphs.$get({ query: { lang } })
			.then(ensureOk)
			.then((res) => res.json())
	);
}

export async function getSandboxWords({
	fetch,
	lang
}: RequestEvent & { lang: string }) {
	return makeCachedRequest(`sandbox_words:${lang}`, () =>
		client({ fetch, baseUrl: PUBLIC_BASE_URL })
			.v2.sandbox.words.$get({ query: { lang } })
			.then(ensureOk)
			.then((res) => res.json())
	);
}

export async function getSandboxGlyphs({
	fetch,
	lang
}: RequestEvent & { lang: string }) {
	return makeCachedRequest(`sandbox_glyphs:${lang}`, () =>
		client({ fetch, baseUrl: PUBLIC_BASE_URL })
			.v2.sandbox.glyphs.$get({ query: { lang } })
			.then(ensureOk)
			.then((res) => res.json())
	);
}

export async function getLukaPonaSigns({
	fetch,
	lang
}: RequestEvent & { lang: string }) {
	return makeCachedRequest(`luka_pona_signs:${lang}`, () =>
		client({ fetch, baseUrl: PUBLIC_BASE_URL })
			.v2.luka_pona.signs.$get({
				query: { lang }
			})
			.then(ensureOk)
			.then((res) => res.json())
	);
}

export async function getLipamanka({ fetch }: RequestEvent) {
	return makeCachedRequest('lipamanka', async () => {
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
	}).catch((e) => {
		console.error('lipamanka failed', e);
		return {} as Record<string, string>;
	});
}
