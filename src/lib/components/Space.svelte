<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	const {
		children,
		href,
		class: className,
		...props
	}: HTMLAnchorAttributes & { href: string } = $props();
</script>

<a
	{href}
	data-sveltekit-preload-data="off"
	class={[
		'relative interactable overflow-hidden p-4 text-left transition',
		className ?? 'hover:scale-[1.02]'
	]}
	{...props}
	onclick={(e) => {
		e.preventDefault();
		if (props.onclick) {
			props.onclick(e);
		}
	}}
	tabindex="0"
>
	{@render children?.()}
</a>
