<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	import { isModifiedClick } from '#lib/util.js';

	const {
		children,
		href,
		class: className,
		...props
	}: HTMLAnchorAttributes & { href: string } = $props();
</script>

<a
	{href}
	data-sveltekit-preload-data="false"
	class={[
		'relative interactable overflow-hidden p-4 text-left transition',
		className ?? 'hover:scale-[1.02]'
	]}
	{...props}
	onclick={(e) => {
		if (isModifiedClick(e)) return;
		e.preventDefault();
		if (props.onclick) {
			props.onclick(e);
		}
	}}
	tabindex="0"
>
	{@render children?.()}
</a>
