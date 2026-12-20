<script lang="ts">
	import { onMount } from 'svelte';

	import { resolve } from '$app/paths';

	import { getSettings } from '#lib/settings/index.js';
	import type { SignData } from '#lib/types.js';
	import { isModifiedClick } from '#lib/util.js';

	interface Props {
		signData: SignData;
		onclick?: () => void;
	}

	const { signData, onclick }: Props = $props();
	const settings = getSettings();

	const displayWord = $derived(
		signData.words
			.map((w) => w.word)
			.join('/')
			.toUpperCase()
	);

	let img: HTMLImageElement;
	let canvas: HTMLCanvasElement;
	let ctx: CanvasRenderingContext2D | null = null;

	$effect(() => {
		if (settings.autoplay) {
			img.setAttribute('src', img.src);
		}
	});

	function handleLoaded() {
		if (!ctx) {
			ctx = canvas.getContext('2d');
		}

		canvas.width = img.width;
		canvas.height = img.height;
		ctx?.drawImage(img, 0, 0, img.width, img.height);
	}

	function handleEnter() {
		if (settings.autoplay) {
			return;
		}

		// reset animation
		img.setAttribute('src', img.src);
		img.classList.remove('opacity-0');
	}

	function handleLeave() {
		if (settings.autoplay) {
			return;
		}

		img.classList.add('opacity-0');
	}

	onMount(() => {
		if (img.complete) {
			handleLoaded();
		}
	});
</script>

<a
	id={signData.id}
	href={resolve('/[nimi]', { nimi: signData.words[0].id })}
	data-sveltekit-preload-data="false"
	onclick={(e) => {
		if (isModifiedClick(e)) return;
		e.preventDefault();
		onclick?.();
	}}
	class="group rounded-lg text-left outline-offset-2 outline-accent focus-visible:outline-2"
	onmouseenter={handleEnter}
	onmouseleave={handleLeave}
	onfocus={handleEnter}
	onblur={handleLeave}
	ontouchstart={handleEnter}
	ontouchend={handleLeave}
>
	<div class="relative isolate">
		<canvas
			aria-hidden="true"
			bind:this={canvas}
			class="aspect-video w-full rounded-lg bg-secondary"
		></canvas>

		<!-- TODO: look for all video?. and make it conditionally do something -->
		<img
			src={signData.signs[0].video?.gif}
			alt="{displayWord} luka pona"
			class="absolute top-0 left-0 z-10 aspect-video w-full rounded-lg bg-secondary noscript:opacity-100"
			class:opacity-0={!settings.autoplay}
			loading="lazy"
			bind:this={img}
			onload={handleLoaded}
		/>
	</div>

	<b class="mt-1 block transition group-hover:text-accent">
		{displayWord}
	</b>
</a>
