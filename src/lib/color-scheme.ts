import { createColorScheme, createLocalStorage } from '@ui-sdk/core';

/**
 * The app's color scheme: 'system', 'light' or 'dark'. <Preferences> in the root layout
 * puts it on <html> as `data-color-scheme` before the page paints. Stored under the same
 * `theme` key (with the same 'light' / 'dark' values) as the previous implementation, so
 * existing choices carry over.
 */
export const colorScheme = createColorScheme({
	storage: createLocalStorage('theme'),
	global: true
});

/** Flips what's on screen, and goes back to following the system when that matches it */
export function toggleColorScheme(event?: Event) {
	const { system, resolved } = colorScheme.get();
	const next = resolved === 'dark' ? 'light' : 'dark';
	colorScheme.set(next === system ? 'system' : next, { reason: 'toggle-press', event });
}
