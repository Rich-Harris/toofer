<script lang="ts">
	import type { Account } from '#lib/types.ts';
	import { saveVault, loadVault, createVault } from '#lib/storage.ts';
	import { vault } from '#lib/stores/accounts.svelte.ts';
	import UnlockScreen from '#lib/components/UnlockScreen.svelte';
	import OTPList from '#lib/components/OTPList.svelte';
	import Logo from '#lib/components/Logo.svelte';

	// Initialize as null to indicate "checking" state, preventing layout shift
	let ready = $state<boolean>(false);

	$effect(() => {
		ready = true;
	});

	async function handleUnlock(vaultId: string, passphrase: string) {
		const loadedAccounts = await loadVault(vaultId, passphrase);
		vault.accounts = loadedAccounts;
		vault.passphrase = passphrase;
		vault.currentId = vaultId;
		vault.unlocked = true;
	}

	async function handleCreateVault(name: string, passphrase: string) {
		const vaultId = await createVault(name, [], passphrase);
		vault.accounts = [];
		vault.passphrase = passphrase;
		vault.currentId = vaultId;
		vault.unlocked = true;
	}

	function findDuplicate(account: Account): Account | undefined {
		return vault.accounts.find((a) => a.secret === account.secret);
	}

	async function handleAddAccount(
		account: Account
	): Promise<{ added: boolean; duplicate: boolean; id: string }> {
		const existing = findDuplicate(account);
		if (existing) {
			return { added: false, duplicate: true, id: existing.id };
		}
		const updated = [...vault.accounts, account];
		await saveVault(vault.currentId, updated, vault.passphrase);
		vault.accounts = updated;
		return { added: true, duplicate: false, id: account.id };
	}

	async function handleReorderAccounts(reordered: Account[]) {
		await saveVault(vault.currentId, reordered, vault.passphrase);
		vault.accounts = reordered;
	}
</script>

<svelte:head>
	<title>Toofer - 2FA Authenticator</title>
	<meta name="description" content="Secure two-factor authentication app" />
</svelte:head>

{#if vault.unlocked}
	<OTPList
		accounts={vault.accounts}
		onAddAccount={handleAddAccount}
		onReorderAccounts={handleReorderAccounts}
	/>
{:else if !ready}
	<!-- Loading state while checking vault status -->
	<div class="loading-screen">
		<div class="loading-card panel brackets">
			<div class="logo">
				<Logo size={48} />
				<h1 class="glitch" data-text="Toofer">Toofer</h1>
			</div>
			<div class="loading-spinner" aria-hidden="true"></div>
			<p class="loading-text">Initializing</p>
		</div>
	</div>
{:else}
	<UnlockScreen onUnlock={handleUnlock} onCreateVault={handleCreateVault} />
{/if}

<style>
	.loading-screen {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
	}

	.loading-card {
		padding: 2rem;
		width: 100%;
		max-width: 400px;
		border-radius: var(--radius-xl);
		text-align: center;
	}

	.logo {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin-bottom: 1.5rem;
	}

	h1 {
		margin: 0;
		font-size: 2rem;
	}

	/* With beveled corners, a 50% radius makes a diamond */
	.loading-spinner {
		width: 28px;
		height: 28px;
		margin: 0 auto;
		border: 2px solid var(--border);
		border-top-color: var(--accent);
		border-right-color: var(--accent-secondary);
		border-radius: 50%;
		animation: spin 1.2s cubic-bezier(0.6, 0, 0.4, 1) infinite;
	}

	.loading-text {
		margin: var(--space-lg) 0 0;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--neon-green);
		text-shadow: var(--text-glow);
	}

	.loading-text::after {
		content: '...';
		animation: cursor-blink 1s steps(1) infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.loading-spinner {
			animation: none;
		}
	}
</style>
