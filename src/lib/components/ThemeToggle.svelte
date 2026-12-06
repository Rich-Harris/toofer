<script lang="ts">
	import { Toggle } from '@ui-sdk/svelte/toggle';
	import { usePreference } from '@ui-sdk/svelte/preferences';
	import { colorScheme, toggleColorScheme } from '#lib/color-scheme.ts';
	import Sun from '@lucide/svelte/icons/sun';
	import Moon from '@lucide/svelte/icons/moon';

	const scheme = usePreference(colorScheme);
	let dark = $derived(scheme.current.resolved === 'dark');
</script>

<Toggle
	class="icon"
	aria-label="Dark mode"
	pressed={dark}
	onPressedChange={(_pressed, details) => toggleColorScheme(details.event)}
>
	{#if dark}
		<Sun size={20} aria-hidden="true" />
	{:else}
		<Moon size={20} aria-hidden="true" />
	{/if}
</Toggle>
