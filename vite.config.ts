import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// fetched at build time because every request needs them
function bundledLanguages(): Plugin {
	const id = 'virtual:languages';
	let baseUrl: string;

	return {
		name: 'bundled-languages',
		configResolved({ mode, root }) {
			baseUrl = loadEnv(mode, root, 'PUBLIC_').PUBLIC_BASE_URL;
		},
		resolveId(source) {
			if (source === id) return `\0${id}`;
		},
		async load(resolved) {
			if (resolved !== `\0${id}`) return;

			const res = await fetch(new URL('/v2/languages', baseUrl));
			if (!res.ok) {
				throw new Error(`failed to fetch languages: ${res.status}`);
			}
			return `export default ${JSON.stringify(await res.json())}`;
		}
	};
}

export default defineConfig({
	plugins: [
		tailwindcss(),
		bundledLanguages(),
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter({
				routes: {
					include: ['/*'],
					// wildcard instead of a new rule because otherwise we run out of exclude rules on Cloudflare
					exclude: [
						'<build>',
						'<files>',
						'/',
						'/sandbox',
						'/internal/api/ss/*',
						'/internal/api/glyph/*',
						'/internal/api/words/*'
					]
				}
			})
		})
	],
	optimizeDeps: {
		// prevent reload during tests with dev server
		include: ['bits-ui']
	}
});
