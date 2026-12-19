<script lang="ts">
	import { getSettings } from '#lib/settings/index.js';
	import { bookNames } from '#lib/util.js';

	import Link from '#lib/components/Link.svelte';
	import Meta from '#lib/components/Meta.svelte';
	import WordView from '#lib/components/WordView.svelte';

	const { data } = $props();
	const settings = getSettings();

	const words = $derived(
		Object.values(data.words).filter(
			(word) => word.usage_category !== 'sandbox'
		)
	);

	let search = $state('');

	let books = $state(
		bookNames.map((book) => ({
			name: book,
			shown: true
		}))
	);
</script>

<Meta
	title="nimi.li | Toki Pona Dictionary"
	description="Comprehensive Toki Pona dictionary with interactive search, detailed word information, and multiple writing systems."
	url="https://nimi.li/"
/>

<h1 class="text-2xl">dictionary</h1>

<p class="mt-2 mb-4">
	<b>nimi.li</b> is an interactive dictionary for <Link
		href="https://tokipona.net"
	>
		Toki Pona
	</Link>. Click on a word to read more!
</p>

<WordView
	bind:search
	{words}
	bind:books
	bind:sortingMethod={settings.sortingMethod}
	revealWord={(referred) => {
		settings.categories = settings.categories.map((category) => ({
			...category,
			shown:
				category.shown ||
				category.name === data.words[referred].usage_category
		}));
		books = books.map((book) => ({
			...book,
			shown: book.shown || book.name === data.words[referred].book
		}));
	}}
/>
