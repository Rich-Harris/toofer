<script lang="ts">
	import {
		isPlatformAuthenticatorAvailable,
		hasBiometricCredential,
		authenticateWithBiometric
	} from '#lib/webauthn.ts';
	import { getVaultList } from '#lib/storage.ts';
	import type { VaultInfo } from '#lib/types.ts';
	import Logo from './Logo.svelte';
	import { DEMO, DEMO_PASSPHRASE, DEMO_VAULT_NAME, seedDemoVault } from '#lib/demo.ts';
	import PassphraseInput from './PassphraseInput.svelte';
	import { Button } from '@ui-sdk/svelte/button';
	import { Field, FieldLabel } from '@ui-sdk/svelte/field';
	import { Input } from '@ui-sdk/svelte/input';
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectItemIndicator,
		SelectSeparator,
		SelectTrigger,
		SelectValue,
		type ListData
	} from '@ui-sdk/svelte/select';
	import Fingerprint from '@lucide/svelte/icons/fingerprint';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Check from '@lucide/svelte/icons/check';
	import Plus from '@lucide/svelte/icons/plus';

	let {
		onUnlock,
		onCreateVault
	}: {
		onUnlock: (vaultId: string, passphrase: string) => Promise<void>;
		onCreateVault: (name: string, passphrase: string) => Promise<void>;
	} = $props();

	// Preview deployments start with a demo vault (see #lib/demo.ts)
	if (DEMO) await seedDemoVault();

	// Initialize vault list and biometric availability at top level
	const initialVaults = getVaultList();
	const hasBiometric = hasBiometricCredential();
	const biometricAvailable = await isPlatformAuthenticatorAvailable();

	// View states
	type View = 'unlock' | 'create';
	let currentView = $state<View>(initialVaults.length > 0 ? 'unlock' : 'create');
	let selectedVaultId = $state<string>(initialVaults.length > 0 ? initialVaults[0].id : '');

	// Form state
	let passphrase = $state('');
	let confirmPassphrase = $state('');
	let vaultName = $state('');
	let error = $state('');
	let loading = $state(false);

	// Vault list (can be updated when creating new vaults)
	let vaults = $state<VaultInfo[]>(initialVaults);

	// Derived: get the selected vault object
	let selectedVault = $derived(vaults.find((v) => v.id === selectedVaultId) ?? null);

	const NEW_VAULT = '__new__';

	// Given to the select up front, so it can show the selected vault's name before it opens
	let vaultItems: ListData = $derived([
		...vaults.map((v) => ({ value: v.id, label: v.name })),
		{ type: 'separator' },
		{ value: NEW_VAULT, label: 'Add new vault' }
	]);

	function handleVaultChange(value: string | null) {
		if (value === NEW_VAULT) {
			// "Add new vault" is an action rather than a selection: the vault stays selected
			currentView = 'create';
		} else if (value) {
			selectedVaultId = value;
		}
		resetForm();
	}

	function backToUnlock() {
		currentView = 'unlock';
		if (vaults.length > 0) {
			selectedVaultId = vaults[0].id;
		}
		resetForm();
	}

	function resetForm() {
		passphrase = '';
		confirmPassphrase = '';
		vaultName = '';
		error = '';
	}

	async function handleUnlock(e: Event) {
		e.preventDefault();
		error = '';

		if (passphrase.length < 4) {
			error = 'Passphrase must be at least 4 characters';
			return;
		}

		if (!selectedVault) {
			return;
		}

		loading = true;
		try {
			await onUnlock(selectedVault.id, passphrase);
		} catch (err) {
			if (err instanceof Error && err.message.includes('subtle')) {
				error = 'Encryption requires HTTPS or localhost';
			} else {
				error = 'Invalid passphrase';
			}
		} finally {
			loading = false;
		}
	}

	async function handleCreate(e: Event) {
		e.preventDefault();
		error = '';

		if (!vaultName.trim()) {
			error = 'Please enter a vault name';
			return;
		}

		if (passphrase !== confirmPassphrase) {
			error = 'Passphrases do not match';
			return;
		}

		if (passphrase.length < 4) {
			error = 'Passphrase must be at least 4 characters';
			return;
		}

		loading = true;
		try {
			await onCreateVault(vaultName.trim(), passphrase);
		} catch (err) {
			if (err instanceof Error && err.message.includes('subtle')) {
				error = 'Encryption requires HTTPS or localhost';
			} else {
				error = err instanceof Error ? err.message : 'Failed to create vault';
			}
		} finally {
			loading = false;
		}
	}

	async function handleBiometricUnlock() {
		error = '';

		if (!selectedVault) {
			return;
		}

		loading = true;
		try {
			const storedPassphrase = await authenticateWithBiometric();
			await onUnlock(selectedVault.id, storedPassphrase);
		} catch (err) {
			error = 'Biometric authentication failed';
		} finally {
			loading = false;
		}
	}
</script>

<div class="unlock-screen">
	<div class="unlock-card panel brackets">
		<div class="logo">
			<Logo size={48} />
			<h1 class="glitch" data-text="Toofer">Toofer</h1>
		</div>

		{#if currentView === 'unlock'}
			<p class="subtitle">Unlock your vault</p>

			{#if vaults.length > 0}
				<Field>
					<FieldLabel>Vault</FieldLabel>
					<Select
						items={vaultItems}
						bind:value={() => selectedVaultId, handleVaultChange}
						disabled={loading}
					>
						<SelectTrigger>
							<SelectValue />
							<ChevronDown size={16} aria-hidden="true" />
						</SelectTrigger>
						<SelectContent>
							{#each vaults as vault (vault.id)}
								<SelectItem value={vault.id}>
									{vault.name}
									<SelectItemIndicator>
										<Check size={16} aria-hidden="true" />
									</SelectItemIndicator>
								</SelectItem>
							{/each}
							<SelectSeparator />
							<SelectItem value={NEW_VAULT}>
								Add new vault
								<Plus size={16} aria-hidden="true" />
							</SelectItem>
						</SelectContent>
					</Select>
				</Field>
			{/if}

			{#if hasBiometric !== false}
				{#if hasBiometric === null || biometricAvailable === null}
					<div class="biometric-placeholder" aria-hidden="true">
						<div class="biometric-btn-placeholder"></div>
						<div class="divider-placeholder"></div>
					</div>
				{:else if biometricAvailable && hasBiometric}
					<Button class="biometric-btn" onclick={handleBiometricUnlock} disabled={loading}>
						<Fingerprint size={24} aria-hidden="true" />
						{#if loading}
							Authenticating…
						{:else}
							Unlock with Biometrics
						{/if}
					</Button>

					<div class="divider">
						<span>or use passphrase</span>
					</div>
				{/if}
			{/if}

			{#if DEMO && selectedVault?.name === DEMO_VAULT_NAME}
				<p class="demo-hint">
					Preview deployment — the passphrase for the demo vault is <code>{DEMO_PASSPHRASE}</code>
				</p>
			{/if}

			<form onsubmit={handleUnlock}>
				<PassphraseInput
					id="passphrase"
					label="Passphrase"
					bind:value={passphrase}
					placeholder="Enter your passphrase…"
					disabled={loading}
					autoComplete="current-password"
				/>

				{#if error}
					<p class="error" role="alert">{error}</p>
				{/if}

				<Button type="submit" class="submit-btn" disabled={loading}>
					{#if loading}
						Unlocking…
					{:else}
						Unlock
					{/if}
				</Button>
			</form>
		{:else if currentView === 'create'}
			{#if vaults.length > 0}
				<Button class="back-btn" onclick={backToUnlock}>
					<ChevronLeft size={20} aria-hidden="true" />
					Back to unlock
				</Button>
			{/if}

			<p class="subtitle">Create a new vault</p>

			<form onsubmit={handleCreate}>
				<Field>
					<FieldLabel>Vault Name</FieldLabel>
					<Input bind:value={vaultName} placeholder="e.g., Personal, Work…" disabled={loading} />
				</Field>

				<PassphraseInput
					label="Passphrase"
					bind:value={passphrase}
					placeholder="Enter a passphrase…"
					disabled={loading}
					autoComplete="new-password"
				/>

				<PassphraseInput
					label="Confirm Passphrase"
					bind:value={confirmPassphrase}
					placeholder="Confirm your passphrase…"
					disabled={loading}
					autoComplete="new-password"
				/>

				{#if error}
					<p class="error" role="alert">{error}</p>
				{/if}

				<Button type="submit" class="submit-btn" disabled={loading}>
					{#if loading}
						Creating…
					{:else}
						Create Vault
					{/if}
				</Button>

				<p class="storage-info">
					Your secrets are kept on this device and are encrypted using your passphrase.
				</p>
			</form>
		{/if}
	</div>
</div>

<style>
	.unlock-screen {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--space-lg);
	}

	.unlock-card {
		padding: var(--space-2xl);
		width: 100%;
		max-width: 400px;
		border-radius: var(--radius-xl);
		border-color: color-mix(in oklab, var(--accent) 35%, var(--border));
	}

	.logo {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-md);
		margin-bottom: var(--space-sm);
	}

	h1 {
		margin: 0;
		font-size: var(--text-3xl);
		color: var(--text-primary);
	}

	/* A terminal prompt: `> unlock your vault_` */
	.subtitle {
		text-align: center;
		color: var(--text-secondary);
		margin-bottom: var(--space-xl);
		font-family: var(--font-mono);
		text-transform: lowercase;
		letter-spacing: 0.04em;
	}

	.subtitle::before {
		content: '> ';
		color: var(--neon-green);
	}

	.subtitle::after {
		content: '_';
		color: var(--neon-green);
		animation: cursor-blink 1s steps(1) infinite;
	}

	.unlock-card :global(.back-btn) {
		padding: var(--space-sm) 0;
		background: transparent;
		color: var(--text-secondary);
		margin-bottom: var(--space-sm);
	}

	.unlock-card :global(.back-btn:hover) {
		color: var(--text-primary);
		opacity: 1;
	}

	.unlock-card :global(.biometric-btn) {
		width: 100%;
		padding: var(--space-lg);
		margin-top: 1.25rem;
		font-size: var(--text-base);
		font-weight: 600;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
		margin-top: var(--space-sm);
	}

	.error {
		color: var(--error);
		font-size: var(--text-sm);
		margin: 0;
		text-align: center;
	}

	.demo-hint {
		margin: var(--space-lg) 0 0;
		padding: var(--space-sm) var(--space-md);
		border: 1px dashed var(--accent-tertiary);
		border-radius: var(--radius-md);
		font-size: var(--text-sm);
		color: var(--text-secondary);
		text-align: center;
	}

	.demo-hint code {
		font-family: var(--font-mono);
		color: var(--accent-tertiary);
		text-shadow: var(--text-glow);
	}

	.storage-info {
		font-size: 0.8125rem;
		color: var(--text-muted);
		text-align: center;
		margin: var(--space-lg) 0 0;
	}

	.unlock-card :global(.submit-btn) {
		padding: 0.875rem var(--space-lg);
		font-size: var(--text-base);
		font-weight: 600;
		margin-top: var(--space-sm);
	}

	.biometric-placeholder {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		margin-top: 1.25rem;
	}

	.biometric-btn-placeholder {
		height: 56px;
		background: var(--border);
		border-radius: var(--radius-md);
		opacity: 0.3;
	}

	.divider-placeholder {
		height: 24px;
	}
</style>
