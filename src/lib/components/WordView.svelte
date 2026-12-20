<script lang="ts">
	import { getAbortSignal, tick } from 'svelte';
	import { page } from '$app/state';
	import type { ListGlyph, ListWord, WordDetail } from '#lib/types.js';

	import { focusFirstElement } from '#lib/actions/focusFirstElement.js';
	import { filter } from '#lib/search.js';
	import { getSettings, type SortingMethod } from '#lib/settings/index.js';
	import {
		azWordSort,
		recognitionWordSort,
		combinedWordSort
	} from '#lib/util.js';

	import Select from './Select.svelte';

	import WordGlyphEntry from './word-view/WordGlyphEntry.svelte';
	import WordEntry from './word-view/WordEntry.svelte';
	import WordSpace from './word-view/WordSpace.svelte';
	import WordSpaceDetailed from './word-view/WordSpaceDetailed.svelte';
	import Search from './Search.svelte';
	import WordDetails from './WordDetails.svelte';
	import { outclick } from '#lib/actions/outclick.js';
	import type { Book } from '@kulupu-linku/sona/utils';
	import { flyAndScale } from '#lib/transitions.js';
	import { slide } from 'svelte/transition';
	import PillToggle from './PillToggle.svelte';
	import EllipsisHorizontalIconMicro from './icons/EllipsisHorizontalIconMicro.svelte';
	import ViewColumnsIconMicro from './icons/ViewColumnsIconMicro.svelte';
	import BarsArrowDownIconMicro from './icons/BarsArrowDownIconMicro.svelte';
	import PencilIconMicro from './icons/PencilIconMicro.svelte';

	interface Props {
		words: ListWord[];
		glyphs: Record<string, ListGlyph[]>;
		books?: { name: Book; shown: boolean }[];
		sortingMethod?: SortingMethod;
		revealWord: (word: string) => void;
		isSandbox?: boolean;
	}

	let {
		words,
		glyphs,
		books = $bindable(),
		sortingMethod = $bindable('alphabetical'),
		revealWord,
		isSandbox
	}: Props = $props();
	const settings = getSettings();

	let search = $state(page.url.searchParams.get('q') ?? '');

	const shownCategories = $derived(
		settings.categories
			.filter((category) => category.shown)
			.map((category) => category.name)
	);

	const shownBooks = $derived(
		books?.filter((book) => book.shown).map((book) => book.name)
	);

	function genericFilter(word: ListWord) {
		return (
			shownCategories.includes(word.usage_category) &&
			(!shownBooks || shownBooks.includes(word.book))
		);
	}

	const genericFilteredWords = $derived(
		isSandbox ? words : words.filter(genericFilter)
	);

	let moreOptions = $state(false);
	let selectedWord = $state<ListWord | null>(null);

	const EAGER_WORDS = 24;

	function selectWord(word: ListWord) {
		selectedWord = selectedWord?.id === word.id ? null : word;
	}

	const lang = $derived(page.data.lang);
	let details = $state.raw<Record<string, WordDetail>>({});

	$effect(() => {
		fetch(`/internal/api/words/${lang}`, {
			priority: 'low',
			credentials: 'omit',
			signal: getAbortSignal()
		})
			.then((res) => res.json() as Promise<typeof details>)
			.then((data) => (details = data))
			.catch(() => {});
	});

	const genericSorter = $derived(
		sortingMethod === 'alphabetical'
			? azWordSort
			: sortingMethod === 'recognition'
				? recognitionWordSort
				: combinedWordSort
	);

	// TODO: restore missing definitions alert

	const sortedWords = $derived(genericFilteredWords.toSorted(genericSorter));
	const filteredWords = $derived(filter(sortedWords, search, details, lang));
</script>

<Search
	placeholder="o alasa..."
	bind:value={search}
	count={filteredWords.length}
	total={genericFilteredWords.length}
/>

<div class="mb-4 flex flex-wrap gap-2">
	{#if !isSandbox}
		<div
			use:outclick
			onoutclick={() => {
				moreOptions = false;
			}}
			class="mr-auto"
		>
			<div class="flex flex-wrap gap-1">
				{#each settings.categories as category (category.name)}
					<PillToggle
						bind:checked={category.shown}
						label={category.name}
						category={category.name}
					/>
				{/each}

				<div class="relative flex justify-center">
					<button
						onclick={() => {
							moreOptions = !moreOptions;
						}}
						class="interactable p-1 sm:block"
						class:hidden={moreOptions}
						aria-label="more options"
					>
						<EllipsisHorizontalIconMicro />
					</button>

					{#if moreOptions}
						<div
							transition:flyAndScale={{ y: -4 }}
							class="absolute top-full z-10 mt-2 hidden w-max flex-wrap gap-1 popover p-2
								sm:flex"
						>
							{#each books as book (book.name)}
								<PillToggle
									bind:checked={book.shown}
									label={book.name === 'none'
										? 'no book'
										: `nimi ${book.name}`}
									category={book.name}
								/>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			{#if moreOptions}
				<div
					class="mt-2 flex items-start justify-between gap-1 rounded-lg border-2 bg-card p-2
						sm:hidden"
					transition:slide
				>
					<div class="flex flex-wrap gap-1">
						{#each books as book (book.name)}
							<PillToggle
								bind:checked={book.shown}
								label={book.name === 'none'
									? 'no book'
									: `nimi ${book.name}`}
								category={book.name}
							/>
						{/each}
					</div>

					<button
						onclick={() => {
							moreOptions = false;
						}}
						class="shrink-0 interactable p-0.5"
						aria-label="close options"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							fill="none"
							viewBox="0 0 24 24"
							stroke-width="1.5"
							stroke="currentColor"
							class="h-6 w-6"
						>
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								d="M6 18L18 6M6 6l12 12"
							/>
						</svg>
					</button>
				</div>
			{/if}
		</div>
	{/if}

	<div class="flex flex-wrap gap-1">
		<Select
			name="View"
			Icon={ViewColumnsIconMicro}
			options={[
				{ label: 'Grid', value: 'normal' },
				{ label: 'Detailed', value: 'detailed' },
				{ label: 'List', value: 'compact' },
				{ label: 'Glyphs', value: 'glyphs' }
			]}
			bind:value={settings.viewMode}
			class="w-36 shrink-0"
		/>

		<Select
			name="Sorting Method"
			Icon={BarsArrowDownIconMicro}
			options={[
				!isSandbox
					? { label: 'A-Z by Usage', value: 'combined' }
					: null,
				{ label: 'Alphabetical', value: 'alphabetical' },
				{ label: 'Usage', value: 'recognition' }
			].filter((o) => o !== null)}
			bind:value={sortingMethod}
			class="w-44 shrink-0"
		/>

		<Select
			name="sitelen type"
			Icon={PencilIconMicro}
			options={[
				{ label: 'sitelen pona', value: 'pona' },
				{ label: 'sitelen sitelen', value: 'sitelen' },
				{ label: 'sitelen jelo', value: 'jelo' },
				{ label: 'sitelen Emosi', value: 'emosi' }
			]}
			bind:value={settings.sitelenMode}
			class="w-44 shrink-0"
		/>
	</div>
</div>

<!-- {#if missingDefinitions}
	<p class="mt-2">
		<strong>o sona a!</strong>
		{languages[$language].name.tok ?? languages[$language].name.en}
		la sona pi nimi ale li lon ala. toki Inli li lon nimi ni.
	</p>
	<p>
		<strong>Warning!</strong>
		Some words are missing {languages[$language].name.en} translations. These
		are replaced with English translations.
	</p>
{/if} -->

{#if settings.viewMode === 'compact'}
	<div
		class="grid divide-y rounded-lg border-2 bg-card"
		class:hidden={!filteredWords.length}
	>
		{#each filteredWords as word, i (word.id)}
			<WordEntry
				{word}
				glyphs={glyphs[word.id]}
				eager={i < EAGER_WORDS}
				onclick={() => selectWord(word)}
			/>
		{/each}
	</div>
{:else if settings.viewMode === 'glyphs'}
	<div
		class="overflow-hidden rounded-lg border-2 bg-card has-focus-visible:overflow-visible"
		class:hidden={!filteredWords.length}
	>
		<div class="-mr-px -mb-px grid grid-cols-fill-40">
			{#each filteredWords as word, i (word.id)}
				<WordGlyphEntry
					{word}
					glyphs={glyphs[word.id]}
					eager={i < EAGER_WORDS}
					onclick={() => selectWord(word)}
				/>
			{/each}
		</div>
	</div>
{:else if settings.viewMode === 'detailed'}
	<div class="grid grid-cols-fill-144 gap-2">
		{#each filteredWords as word, i (word.id)}
			<WordSpaceDetailed
				{word}
				glyphs={glyphs[word.id]}
				eager={i < EAGER_WORDS}
				onclick={() => selectWord(word)}
			/>
		{/each}
	</div>
{:else}
	<div class="grid grid-cols-fill-64 gap-2">
		{#each filteredWords as word, i (word.id)}
			<WordSpace
				{word}
				glyphs={glyphs[word.id]}
				eager={i < EAGER_WORDS}
				onclick={() => selectWord(word)}
			/>
		{/each}
	</div>
{/if}

{#if !filteredWords.length}
	<p>wile sina la, nimi li lon ala!</p>
	<p class="text-muted">Your query didn't match any words!</p>
{/if}

<WordDetails
	bind:word={selectedWord}
	glyphs={glyphs[selectedWord?.id ?? '']}
	{details}
	onrefer={(referred) => {
		if (!filteredWords.some((word) => word.id === referred)) {
			search = '';

			revealWord(referred);
		}
	}}
	onclose={async (id) => {
		if (!filteredWords.some((word) => word.id === id)) {
			search = '';
			revealWord(id);
			await tick();
		}
		let element = document.getElementById(id);
		if (element) {
			focusFirstElement(element);
		}
	}}
/>
