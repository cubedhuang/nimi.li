<script lang="ts">
	import type { ListGlyph, ListWord } from '#lib/types.js';

	import {
		categoryTextColors,
		getWordDisplayRecognition,
		getWordRecognition,
		isModifiedClick
	} from '#lib/util.js';
	import { getSettings } from '#lib/settings/index.js';
	import { resolve } from '$app/paths';

	interface Props {
		word: ListWord;
		glyphs: ListGlyph[] | undefined;
		eager?: boolean;
		onclick?: () => void;
	}

	const { word, glyphs, eager, onclick }: Props = $props();
	const settings = getSettings();
</script>

<a
	href={resolve('/[nimi]', { nimi: word.id })}
	data-sveltekit-preload-data="false"
	onclick={(e) => {
		if (isModifiedClick(e)) return;
		e.preventDefault();
		if (onclick) {
			onclick();
		}
	}}
	id={word.id}
	class="group flex gap-1 px-2 py-0.5 outline-offset-2 outline-accent transition first:rounded-t-md last:rounded-b-md focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-solid hv:bg-secondary hv:text-secondary-foreground"
>
	{#if settings.sitelenMode === 'pona'}
		{#if glyphs?.length}
			<img
				src="/internal/api/glyph/{glyphs[0].id}.svg"
				alt={glyphs[0].id}
				width="24"
				height="24"
				loading={eager ? 'eager' : 'lazy'}
				decoding="async"
				class="my-0.5 h-6 w-6 shrink-0 invertible"
			/>
		{:else if word.representations?.ligatures?.length}
			<span class="h-6 w-6 shrink-0 text-center font-pona text-2xl">
				{word.representations.ligatures[0]}
			</span>
		{:else}
			<span class="h-6 w-6 shrink-0"></span>
		{/if}
	{:else if settings.sitelenMode === 'sitelen'}
		{#if word.representations?.sitelen_sitelen}
			<img
				src="/internal/api/ss/{word.word}"
				alt="{word.word} sitelen sitelen"
				width="24"
				height="24"
				loading={eager ? 'eager' : 'lazy'}
				decoding="async"
				class="my-0.5 h-6 w-6 shrink-0 invertible"
			/>
		{:else}
			<span class="h-6 w-6 shrink-0"></span>
		{/if}
	{:else if settings.sitelenMode === 'jelo'}
		{#if word.representations?.sitelen_jelo}
			<span class="h-6 w-6 shrink-0 text-right text-xl">
				{word.representations.sitelen_jelo[0]}
			</span>
		{:else}
			<span class="h-6 w-6 shrink-0"></span>
		{/if}
	{:else if word.representations?.sitelen_emosi}
		<span class="h-6 w-6 shrink-0 text-right text-xl">
			{word.representations.sitelen_emosi}
		</span>
	{:else}
		<span class="h-6 w-6 shrink-0"></span>
	{/if}

	<span class="mt-0.5 ml-0.5">
		<span lang="tok" class="font-bold transition group-hv:text-accent">
			{word.word}
		</span>

		<span class="text-xs text-muted group-hv:text-secondary-muted">
			{#if getWordRecognition(word) !== -1}
				<span
					class="font-bold {categoryTextColors[word.usage_category]}"
				>
					{getWordDisplayRecognition(word)}
				</span>
			{/if}

			{#if word.usage_category !== 'sandbox'}
				{word.usage_category}
			{/if}
		</span>

		<span dir="auto">{word.translations.definition}</span>
	</span>
</a>
