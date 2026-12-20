import type { Language } from '@kulupu-linku/sona';
import type { Book, UsageCategory } from '@kulupu-linku/sona/utils';

import type { ListWord } from './types';

/** use whenever getting a user-defined string on an object to prevent bad stuff */
export function getOwn<T>(
	record: Record<string, T>,
	key: string
): T | undefined {
	return Object.hasOwn(record, key) ? record[key] : undefined;
}

export const isModifiedClick = (e: MouseEvent) =>
	e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

export const normalize = (str: string) =>
	str
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.trim();

export const bookNames = [
	'pu',
	'ku suli',
	'ku lili',
	'none'
] as const satisfies Book[];

export const usageCategories = [
	'core',
	'common',
	'uncommon',
	'obscure',
	'sandbox'
] as const satisfies UsageCategory[];

export const categoryBackgroundColors: Record<UsageCategory, string> = {
	core: 'bg-emerald-400 darkish:bg-emerald-600 contrast-light:bg-emerald-700 contrast-dark:bg-emerald-400',
	common: 'bg-sky-400 darkish:bg-sky-600 contrast-light:bg-sky-700 contrast-dark:bg-sky-400',
	uncommon:
		'bg-yellow-400 darkish:bg-yellow-600 contrast-light:bg-yellow-700 contrast-dark:bg-yellow-400',
	obscure:
		'bg-fuchsia-400 darkish:bg-fuchsia-600 contrast-light:bg-fuchsia-700 contrast-dark:bg-fuchsia-400',
	sandbox:
		'bg-gray-400 darkish:bg-gray-600 contrast-light:bg-gray-700 contrast-dark:bg-gray-300'
};

export const categoryTextColors: Record<UsageCategory, string> = {
	core: 'text-emerald-700 darkish:text-emerald-400 contrast-light:text-emerald-800 contrast-dark:text-emerald-300',
	common: 'text-sky-700 darkish:text-sky-400 contrast-light:text-sky-800 contrast-dark:text-sky-300',
	uncommon:
		'text-yellow-700 darkish:text-yellow-400 contrast-light:text-yellow-900 contrast-dark:text-yellow-300',
	obscure:
		'text-fuchsia-700 darkish:text-fuchsia-400 contrast-light:text-fuchsia-800 contrast-dark:text-fuchsia-300',
	sandbox:
		'text-gray-600 darkish:text-gray-300 contrast-light:text-gray-800 contrast-dark:text-gray-200'
};

export const categoryIndex = Object.fromEntries(
	usageCategories.map((category, index) => [category, index] as const)
) as Record<UsageCategory, number>;

export function azWordSort(a: ListWord, b: ListWord) {
	return a.word.toLowerCase().localeCompare(b.word.toLowerCase());
}

export function recognitionWordSort(a: ListWord, b: ListWord) {
	const result = getWordRecognition(b) - getWordRecognition(a);

	if (result === 0) return azWordSort(a, b);
	return result;
}

export function combinedWordSort(a: ListWord, b: ListWord) {
	if (a.usage_category === b.usage_category) return azWordSort(a, b);
	return categoryIndex[a.usage_category] - categoryIndex[b.usage_category];
}

export function sortLanguages(languages: Record<string, Language>) {
	return Object.entries(languages).map(([id, language]) => ({
		...language,
		id
	}));
}

export const RECOGNITION_PERIOD = '2026-09';

export function getWordRecognition(word: { usage: Record<string, number> }) {
	return word.usage[RECOGNITION_PERIOD] ?? -1;
}

export function getWordDisplayRecognition(word: {
	usage: Record<string, number>;
}) {
	const recognition = getWordRecognition(word);
	if (recognition === -1) return 'unknown';
	return `${recognition}%`;
}

const CORE_85_PERIOD = '2026-09';

export function getUsageCategoryFromPercent(
	percent: number,
	period: string = RECOGNITION_PERIOD
): UsageCategory {
	if (percent >= (period >= CORE_85_PERIOD ? 85 : 90)) return 'core';
	if (percent >= 60) return 'common';
	if (percent >= 30) return 'uncommon';
	if (percent >= 2) return 'obscure';
	return 'sandbox';
}

export function getUcsur(word: ListWord) {
	if (!word.representations?.ucsur) return '';

	return String.fromCodePoint(
		parseInt(word.representations.ucsur?.slice(2) ?? '', 16)
	);
}
