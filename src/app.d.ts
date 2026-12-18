// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
// and what to do when importing types
declare namespace App {
	interface Locals {
		lang: string;
		languages: import('@kulupu-linku/sona').Languages;
		serverTimings: string[];
	}

	// interface PageData {}

	interface Error {
		closest?: string[];
	}
}
