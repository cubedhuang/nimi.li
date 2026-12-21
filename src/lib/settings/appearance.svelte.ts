import { untrack } from 'svelte';
import { MediaQuery } from 'svelte/reactivity';

import type { Settings } from './settings.svelte';

export const themes = [
	'light',
	'contrast-light',
	'orange',
	'riso',
	'amoled',
	'dark',
	'stone',
	'pink',
	'purple',
	'blue',
	'green',
	'red',
	'emerald',
	'dim',
	'contrast-dark',
	'indigo'
] as const;
export type Theme = (typeof themes)[number];

const darkThemes: Theme[] = [
	'amoled',
	'dark',
	'stone',
	'red',
	'emerald',
	'dim',
	'contrast-dark',
	'indigo'
];

export function isDarkTheme(theme: Theme): boolean {
	return darkThemes.includes(theme);
}

export const fonts = [
	'font-sans',
	'font-system',
	'font-serif',
	'font-iosevka',
	'font-mono',
	'font-dyslexic',
	'font-atkinson'
] as const;
export type Font = (typeof fonts)[number];

function viewTransition(fn: () => void) {
	if (
		document.startViewTransition as
			undefined | typeof document.startViewTransition
	) {
		document.startViewTransition(() => {
			fn();
		});
	} else {
		fn();
	}
}

// crazy hack:
// - the browser UI color can't read CSS variables
// - theme colors are oklch, and the browser requires hex/rgb string
// - solution: use a canvas to do the conversion
//    - https://stackoverflow.com/a/79318603
// NOTE: sync with the inline script in app.html
function syncThemeColor() {
	const ctx = new OffscreenCanvas(1, 1).getContext('2d');
	if (!ctx) return;

	ctx.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
	ctx.fillRect(0, 0, 1, 1);
	const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;

	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute('content', `rgb(${r}, ${g}, ${b})`);
}

function changeTheme(value: Theme) {
	if (document.documentElement.classList.contains(value)) {
		return;
	}

	viewTransition(() => {
		document.documentElement.classList.add('no-transition');

		for (const theme of themes) {
			document.documentElement.classList.toggle(theme, value === theme);
		}

		syncThemeColor();

		// Force a reflow to make sure no element-specific transitions are triggered
		// eslint-disable-next-line @typescript-eslint/no-unused-expressions
		document.documentElement.offsetWidth;

		document.documentElement.classList.remove('no-transition');
	});
}

export function applyAppearance(settings: Settings) {
	const prefersDark = new MediaQuery('(prefers-color-scheme: dark)');

	$effect(() => {
		const system = settings.systemTheme;

		untrack(() => {
			if (system) {
				if (isDarkTheme(settings.baseTheme)) {
					settings.darkTheme = settings.baseTheme;
				} else {
					settings.lightTheme = settings.baseTheme;
				}
			} else if (
				settings.baseTheme !== settings.darkTheme &&
				settings.baseTheme !== settings.lightTheme
			) {
				settings.baseTheme = prefersDark.current
					? settings.darkTheme
					: settings.lightTheme;
			}
		});
	});

	$effect(() => {
		changeTheme(
			settings.systemTheme
				? prefersDark.current
					? settings.darkTheme
					: settings.lightTheme
				: settings.baseTheme
		);
	});

	$effect(() => {
		for (const font of fonts) {
			document.documentElement.classList.toggle(
				font,
				settings.font === font
			);
		}
	});
}

export function htmlAppearanceAttributes(settings: Settings): string {
	if (settings.systemTheme) {
		return `class="${settings.font}" data-light-theme="${settings.lightTheme}" data-dark-theme="${settings.darkTheme}"`;
	}
	return `class="${settings.font} ${settings.baseTheme}"`;
}
