<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.png';
	import Header from '#lib/components/Header.svelte';
	import SettingsPanel from '#lib/components/SettingsPanel.svelte';
	import { SettingsDisclosure } from '#lib/components/settings-disclosure.ts';
	import { colorScheme } from '#lib/color-scheme.ts';
	import { settings } from '#lib/stores/accounts.svelte.ts';
	import { Preferences } from '@ui-sdk/svelte/preferences';
	import { Toast, ToastRegion, ToastTitle } from '@ui-sdk/svelte/toast';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="theme-color" content="#0f0f0f" />
</svelte:head>

<Preferences preferences={[colorScheme]}>
	<SettingsDisclosure bind:open={settings.open}>
		<Header />
		<SettingsPanel />
	</SettingsDisclosure>
	{@render children()}

	<ToastRegion side="bottom" align="center">
		<Toast>
			<ToastTitle />
		</Toast>
	</ToastRegion>
</Preferences>
