<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';

	import { focusFirstElement } from '#lib/actions/focusFirstElement.js';
	import { flyAndScale } from '#lib/transitions.js';

	interface Props {
		value: T | null;
		key: (value: T) => string;
		onclose?: (previous: ReturnType<typeof $state.snapshot<T>>) => void;
		padding?: boolean;
		header?: Snippet<[T]>;
		children: Snippet<[T]>;
	}

	let {
		value = $bindable(),
		key,
		onclose,
		padding = true,
		header,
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
			{let scrolled = $state(false)}

			<div
				use:focusFirstElement
				transition:flyAndScale={{ y: 16, start: 0.975 }}
				class="absolute right-0 bottom-0 left-0 flex max-h-[75vh] flex-col overflow-hidden border-t-2 border-contrast bg-card shadow-[0_-8px_24px_rgb(0_0_0/0.15)]
					md:right-4 md:bottom-4 md:left-auto md:max-h-[min(40rem,100vh-2rem)] md:w-xl md:rounded-lg md:border-2 md:shadow-xl"
			>
				{#if header}
					<div
						class={[
							'z-10 -mb-2 shrink-0 border-b-2 px-6 pt-6 pb-1.5',
							scrolled ? 'bg-card' : 'border-transparent'
						]}
					>
						{@render header(value)}
					</div>
				{/if}

				<div
					class={[
						'min-h-0 overflow-y-auto overscroll-contain',
						padding && (header ? 'px-6 pb-6' : 'p-6')
					]}
					onscroll={(e) => (scrolled = e.currentTarget.scrollTop > 0)}
				>
					{@render children(value)}
				</div>
			</div>
		{/key}
	</div>
{/if}
