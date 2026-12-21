<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	import Meta from '#lib/components/Meta.svelte';

	let { data }: PageProps = $props();

	const ranges = [
		['1', 'Today'],
		['7', '7 days'],
		['30', '30 days'],
		['all', 'All time']
	];

	const groups = {
		categories: [
			'show core',
			'show common',
			'show uncommon',
			'show obscure'
		],
		appearance: [
			'follow system theme',
			'base theme',
			'light theme',
			'dark theme',
			'font',
			'width'
		],
		dictionary: ['sorting', 'view', 'sitelen']
	};

	const assigned = new Set(Object.values(groups).flat());
	const sections = $derived.by(() => {
		const available = Object.keys(data.groups ?? {});
		const other = available.filter((name) => !assigned.has(name));
		return Object.entries({ ...groups, other })
			.map(([title, names]) => ({
				title,
				settings: names.filter((name) => available.includes(name))
			}))
			.filter(({ settings }) => settings.length);
	});

	const total = $derived(
		data.groups?.language?.reduce((sum, row) => sum + row.count, 0) ?? 0
	);
</script>

<Meta
	title="analytics – nimi.li | Toki Pona Dictionary"
	description="Settings statistics for nimi.li."
	url="https://nimi.li/analytics"
/>

<h1 class="text-2xl">settings analytics</h1>

<nav aria-label="date range" class="mt-4 flex flex-wrap gap-1">
	{#each ranges as [days, label] (days)}
		<a
			href={resolve('/analytics') + '?days=' + days}
			aria-current={days === data.days ? 'page' : undefined}
			class="nav-icon-button border-2 border-transparent px-3 py-1 text-sm
			    aria-[current=page]:border-secondary-border aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground"
		>
			{label}
		</a>
	{/each}
</nav>

{#if !data.groups}
	<p class="my-4">Analytics are currently unavailable.</p>
{:else if !total}
	<p class="my-4">No visits recorded for this period yet.</p>
{:else}
	<p class="mt-4">
		{total.toLocaleString('en')} counted {total === 1 ? 'visit' : 'visits'}
	</p>

	{#each sections as { title, settings } (title)}
		<h2 class="mt-4 mb-2 text-xl font-bold">{title}</h2>

		<div class="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
			{#each settings as setting (setting)}
				<section class="box p-4">
					<h3 class="text-lg font-bold">{setting}</h3>

					{#each data.groups[setting] as row (row.option_value)}
						{@const percent = (100 * row.count) / total}
						<div class="mt-2 flex justify-between gap-2 text-sm">
							<span>{row.option_value}</span>
							<span class="tabular-nums">
								{row.count.toLocaleString('en')} · {percent.toFixed(
									1
								)}%
							</span>
						</div>
						<div
							class="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"
						>
							<div
								class="h-full bg-accent"
								style:width={percent + '%'}
							></div>
						</div>
					{/each}
				</section>
			{/each}
		</div>
	{/each}
{/if}
