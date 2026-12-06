<script lang="ts">
	import { goto } from '$app/navigation';
	import ThemeToggle from './ThemeToggle.svelte';
	import Logo from './Logo.svelte';
	import { vault } from '#lib/stores/accounts.svelte.ts';
	import { SettingsTrigger } from './settings-disclosure.ts';
	import { Button } from '@ui-sdk/svelte/button';
	import Settings from '@lucide/svelte/icons/settings';
	import Lock from '@lucide/svelte/icons/lock';

	function handleLock() {
		vault.lock();
		goto('/');
	}
</script>

{#if vault.unlocked}
	<header>
		<div class="header-content">
			<a href="/" class="logo">
				<Logo size={32} />
				<h1>Toofer</h1>
			</a>
			<div class="header-actions">
				<ThemeToggle />
				<SettingsTrigger class="icon" aria-label="Settings">
					<Settings size={20} aria-hidden="true" />
				</SettingsTrigger>
				<Button class="secondary" onclick={handleLock}>
					<Lock size={20} aria-hidden="true" />
					Lock
				</Button>
			</div>
		</div>
	</header>
{/if}

<style>
	header {
		background: var(--card-bg);
		border-bottom: 1px solid var(--border);
		padding: var(--space-lg);
		position: sticky;
		top: 0;
		z-index: 10;
	}

	.header-content {
		max-width: 600px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		gap: var(--space-lg);
	}

	.logo {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		text-decoration: none;
		margin-right: auto;
	}

	h1 {
		margin: 0;
		font-size: var(--text-xl);
		color: var(--text-primary);
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
	}
</style>
