<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	import WordView from '#lib/components/WordView.svelte';
	import Meta from '#lib/components/Meta.svelte';

	const { data } = $props();

	const words = $derived(
		Object.values(data.words).filter(
			(word) => word.usage_category === 'sandbox'
		)
	);
</script>

<Meta
	title="sandbox – nimi.li | Toki Pona Dictionary"
	description="Explore Linku's sandbox, a collection of experimental Toki Pona words."
	url="https://nimi.li/sandbox"
	keywords={['sandbox']}
/>

<h1 class="text-2xl">sandbox</h1>

<p class="mt-2 leading-relaxed">
	Explore Linku's <b>sandbox</b>, a collection of proposed words which are
	<em>not actively in use</em>. Some of these words are of value to the
	community as pieces of culture, essentially memes. Some reflect early drafts
	of Toki Pona. Many are one-off jokes, created and abandoned immediately.
</p>

<p class="my-4 alert p-4 leading-relaxed">
	<strong>Warning!</strong>
	If you are a learner, <em>stick to the main dictionary</em>. These words
	will not help you speak the language.
</p>

<WordView
	{words}
	revealWord={(referred) => {
		if (!words.some((word) => word.word === referred)) {
			goto(resolve('/[nimi]', { nimi: referred }));
		}
	}}
	isSandbox
/>
