<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';

	import { focusFirstElement } from '#lib/actions/focusFirstElement.js';
	import { flyAndScale } from '#lib/transitions.js';

	interface Props {
		value: T | null;
		key: (value: T) => string;
		onclose?: (previous: ReturnType<typeof $state.snapshot<T>>) => void;
		padding?: boolean;
		children: Snippet<[T]>;
	}

	let {
		value = $bindable(),
		key,
		onclose,
		padding = true,
		children
	}: Props = $props();

	let previous: ReturnType<typeof $state.snapshot<T>> | null = null;
	$effect(() => {
		const current = $state.snapshot(value);
		if (previous && !current) {
			onclose?.(previous);
		}
		previous = current;
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') value = null;
	}}
/>

{#if value}
	<div
		class="fixed right-0 bottom-0 z-20 w-full md:top-0 md:w-0"
		transition:flyAndScale={{ y: 16, start: 0.975 }}
	>
		{#key key(value)}
			<div
				use:focusFirstElement
				transition:flyAndScale={{ y: 16, start: 0.975 }}
				class="absolute right-0 bottom-0 left-0 max-h-[75vh] overflow-y-auto overscroll-contain border-t-2 border-contrast bg-card shadow-[0_-8px_24px_rgb(0_0_0/0.15)]
					md:right-4 md:bottom-4 md:left-auto md:max-h-[min(40rem,100vh-2rem)] md:w-xl md:rounded-lg md:border-2 md:shadow-xl"
				class:p-6={padding}
			>
				{@render children(value)}
			</div>
		{/key}
	</div>
{/if}
