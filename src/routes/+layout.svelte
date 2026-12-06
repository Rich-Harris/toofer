<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import faviconPng from '#lib/assets/favicon.png';
	import Header from '#lib/components/Header.svelte';
	import SettingsPanel from '#lib/components/SettingsPanel.svelte';
	import CircuitBoard from '#lib/components/CircuitBoard.svelte';
	import { SettingsDisclosure } from '#lib/components/settings-disclosure.ts';
	import { colorScheme } from '#lib/color-scheme.ts';
	import { settings } from '#lib/stores/accounts.svelte.ts';
	import { Preferences } from '@ui-sdk/svelte/preferences';
	import { Toast, ToastRegion, ToastTitle } from '@ui-sdk/svelte/toast';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} type="image/svg+xml" />
	<link rel="icon" href={faviconPng} type="image/png" sizes="192x192" />
</svelte:head>

<Preferences preferences={[colorScheme]}>
	<CircuitBoard />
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
