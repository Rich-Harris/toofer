<script lang="ts">
	import type { Account } from '#lib/types.ts';
	import {
		isPlatformAuthenticatorAvailable,
		hasBiometricCredential,
		registerBiometric,
		removeBiometricCredential
	} from '#lib/webauthn.ts';
	import {
		parseOTPAuthURI,
		otpAuthToAccount,
		isValidOTPAuthURI,
		accountToOTPAuthURI
	} from '#lib/otpauth.ts';
	import { saveVault, deleteVault, getVaultInfo, renameVault } from '#lib/storage.ts';
	import { vault } from '#lib/stores/accounts.svelte.ts';
	import { SettingsDisclosurePanel } from './settings-disclosure.ts';
	import { Button } from '@ui-sdk/svelte/button';
	import { Input } from '@ui-sdk/svelte/input';
	import { Field, FieldDescription, FieldLabel } from '@ui-sdk/svelte/field';
	import { Switch, SwitchThumb } from '@ui-sdk/svelte/switch';
	import { FileInput, FileInputTrigger } from '@ui-sdk/svelte/file-input';
	import {
		AlertDialog,
		AlertDialogBackdrop,
		AlertDialogClose,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogTitle,
		AlertDialogTrigger
	} from '@ui-sdk/svelte/alert-dialog';
	import { toast } from '@ui-sdk/svelte/toast';
	import Check from '@lucide/svelte/icons/check';
	import X from '@lucide/svelte/icons/x';
	import SquarePen from '@lucide/svelte/icons/square-pen';
	import Upload from '@lucide/svelte/icons/upload';
	import Download from '@lucide/svelte/icons/download';
	import Trash2 from '@lucide/svelte/icons/trash-2';

	let vaultName = $derived(getVaultInfo(vault.currentId)?.name ?? 'Vault');

	let biometricAvailable = $state(false);
	let biometricEnabled = $state(false);
	let settingsLoading = $state(false);
	let importLoading = $state(false);
	let isEditingVaultName = $state(false);
	let editedVaultName = $state('');

	$effect(() => {
		checkBiometricStatus();
	});

	async function checkBiometricStatus() {
		biometricAvailable = await isPlatformAuthenticatorAvailable();
		biometricEnabled = hasBiometricCredential();
	}

	async function toggleBiometric() {
		settingsLoading = true;

		try {
			if (biometricEnabled) {
				removeBiometricCredential();
				biometricEnabled = false;
				toast('Biometric login disabled');
			} else {
				await registerBiometric(vault.passphrase);
				biometricEnabled = true;
				toast.success('Biometric login enabled');
			}
		} catch (err) {
			toast.error('Failed to update biometric settings');
		} finally {
			settingsLoading = false;
		}
	}

	async function handleFileImport(files: File[]) {
		const file = files[0];
		if (!file) return;

		importLoading = true;

		try {
			const text = await file.text();
			const lines = text
				.split('\n')
				.map((line) => line.trim())
				.filter(Boolean);
			const importedAccounts: Account[] = [];
			let failedCount = 0;

			for (const line of lines) {
				if (isValidOTPAuthURI(line)) {
					try {
						const parsed = parseOTPAuthURI(line);
						importedAccounts.push(otpAuthToAccount(parsed));
					} catch {
						failedCount++;
					}
				} else {
					failedCount++;
				}
			}

			if (importedAccounts.length > 0) {
				const existingSecrets = new Set(vault.accounts.map((a) => a.secret));
				const uniqueNewAccounts: Account[] = [];
				let duplicates = 0;

				for (const account of importedAccounts) {
					if (existingSecrets.has(account.secret)) {
						duplicates++;
					} else {
						existingSecrets.add(account.secret);
						uniqueNewAccounts.push(account);
					}
				}

				if (uniqueNewAccounts.length > 0) {
					const updated = [...vault.accounts, ...uniqueNewAccounts];
					await saveVault(vault.currentId, updated, vault.passphrase);
					vault.accounts = updated;
				}

				const parts: string[] = [];
				if (uniqueNewAccounts.length > 0) {
					parts.push(
						`Imported ${uniqueNewAccounts.length} account${uniqueNewAccounts.length === 1 ? '' : 's'}`
					);
				}
				if (duplicates > 0) {
					parts.push(`${duplicates} duplicate${duplicates === 1 ? '' : 's'} skipped`);
				}
				if (failedCount > 0) {
					parts.push(`${failedCount} failed`);
				}
				toast(parts.length > 0 ? parts.join(', ') : 'No new accounts added');
			} else {
				toast.error('No valid accounts found in file');
			}
		} catch {
			toast.error('Failed to read file');
		} finally {
			importLoading = false;
		}
	}

	function handleExport() {
		if (vault.accounts.length === 0) {
			toast('No accounts to export');
			return;
		}

		const lines = vault.accounts.map((account) => accountToOTPAuthURI(account));
		const content = lines.join('\n');
		const blob = new Blob([content], { type: 'text/plain' });
		const url = URL.createObjectURL(blob);

		const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
		const filename = `toofer_export_${timestamp}.txt`;

		const a = document.createElement('a');
		a.href = url;
		a.download = filename;
		a.click();

		URL.revokeObjectURL(url);
		toast.success(
			`Exported ${vault.accounts.length} account${vault.accounts.length === 1 ? '' : 's'}`
		);
	}

	function startEditingVaultName() {
		editedVaultName = vaultName;
		isEditingVaultName = true;
	}

	function cancelEditingVaultName() {
		isEditingVaultName = false;
		editedVaultName = '';
	}

	function saveVaultName() {
		const trimmed = editedVaultName.trim();
		if (trimmed && trimmed !== vaultName) {
			renameVault(vault.currentId, trimmed);
			toast.success('Vault renamed');
		}
		isEditingVaultName = false;
		editedVaultName = '';
	}

	function handleVaultNameKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.preventDefault();
			saveVaultName();
		} else if (e.key === 'Escape') {
			cancelEditingVaultName();
		}
	}

	function handleDeleteVault() {
		deleteVault(vault.currentId);
		vault.lock();
	}
</script>

<SettingsDisclosurePanel class="settings-disclosure">
	<div class="settings-panel">
		<div class="settings-content">
			<h2>Settings</h2>

			<div class="setting-item">
				<div class="setting-info">
					<span class="setting-label">Vault Name</span>
					<span class="setting-description">Rename your current vault</span>
				</div>
				{#if isEditingVaultName}
					<div class="rename-input-group">
						<Input
							bind:value={editedVaultName}
							onkeydown={handleVaultNameKeydown}
							placeholder="Vault name…"
							aria-label="Vault name"
						/>
						<Button onclick={saveVaultName} aria-label="Save">
							<Check size={16} aria-hidden="true" />
						</Button>
						<Button class="secondary" onclick={cancelEditingVaultName} aria-label="Cancel">
							<X size={16} aria-hidden="true" />
						</Button>
					</div>
				{:else}
					<Button class="secondary" onclick={startEditingVaultName}>
						<SquarePen size={16} aria-hidden="true" />
						{vaultName}
					</Button>
				{/if}
			</div>

			{#if biometricAvailable}
				<Field class="setting-item">
					<div class="setting-info">
						<FieldLabel class="setting-label">Biometric Login</FieldLabel>
						<FieldDescription class="setting-description">
							Use fingerprint or Face ID to unlock
						</FieldDescription>
					</div>
					<Switch
						class="switch"
						bind:checked={() => biometricEnabled, () => toggleBiometric()}
						disabled={settingsLoading}
					>
						<SwitchThumb class="switch-thumb" />
					</Switch>
				</Field>
			{:else}
				<p class="no-biometric">Biometric login is not available on this device</p>
			{/if}

			<div class="setting-item">
				<div class="setting-info">
					<span class="setting-label">Import Accounts</span>
					<span class="setting-description">Import from a text file with otpauth:// URLs</span>
				</div>
				<FileInput
					accept=".txt,text/plain"
					disabled={importLoading}
					bind:value={() => [], handleFileImport}
				>
					<FileInputTrigger>
						{#if importLoading}
							Importing…
						{:else}
							<Upload size={16} aria-hidden="true" />
							Import
						{/if}
					</FileInputTrigger>
				</FileInput>
			</div>

			<div class="setting-item">
				<div class="setting-info">
					<span class="setting-label">Export Accounts</span>
					<span class="setting-description">Download accounts as otpauth:// URLs</span>
				</div>
				<Button class="secondary" onclick={handleExport} disabled={vault.accounts.length === 0}>
					<Download size={16} aria-hidden="true" />
					Export
				</Button>
			</div>

			<div class="danger-zone">
				<h3>Danger Zone</h3>
				<AlertDialog>
					<AlertDialogTrigger class="danger-outline">
						<Trash2 size={16} aria-hidden="true" />
						Delete Vault
					</AlertDialogTrigger>
					<AlertDialogBackdrop />
					<AlertDialogContent>
						<AlertDialogTitle>Delete “{vaultName}”?</AlertDialogTitle>
						<AlertDialogDescription>
							This will permanently delete all accounts in this vault.
						</AlertDialogDescription>
						<div class="dialog-actions">
							<AlertDialogClose class="secondary">Cancel</AlertDialogClose>
							<AlertDialogClose class="danger" value="confirm" action={handleDeleteVault}>
								Delete Vault
							</AlertDialogClose>
						</div>
					</AlertDialogContent>
				</AlertDialog>
			</div>
		</div>
	</div>
</SettingsDisclosurePanel>

<style>
	.settings-panel {
		position: relative;
		padding: var(--space-lg);
		background: color-mix(in oklab, var(--card-solid) 88%, transparent);
		backdrop-filter: blur(10px);
	}

	.settings-panel::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 1px;
		background: linear-gradient(
			90deg,
			transparent,
			var(--accent-secondary) 20%,
			var(--accent) 80%,
			transparent
		);
		box-shadow: 0 0 calc(10px * var(--glow-strength)) var(--accent-secondary);
		corner-shape: round;
		border-radius: 0;
	}

	.settings-content {
		max-width: 600px;
		margin: 0 auto;
	}

	.settings-content h2 {
		margin: 0 0 var(--space-md);
		font-size: var(--text-sm);
		letter-spacing: 0.2em;
		color: var(--accent);
		text-shadow: var(--text-glow);
	}

	.settings-content h2::before {
		content: '// ';
		color: var(--text-muted);
	}

	.settings-content :global(.setting-item) {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-lg);
		padding: var(--space-md) 0;
		border-bottom: 1px dashed color-mix(in oklab, var(--border) 70%, transparent);
	}

	.setting-info {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.settings-content :global(.setting-label) {
		font-weight: 500;
		color: var(--text-primary);
	}

	.settings-content :global(.setting-label) {
		font-family: var(--font-body);
		font-size: var(--text-base);
		letter-spacing: normal;
		text-transform: none;
	}

	.settings-content :global(.setting-description) {
		margin: 0;
		font-size: 0.8125rem;
		color: var(--text-secondary);
	}

	.no-biometric {
		color: var(--text-secondary);
		font-size: var(--text-sm);
		margin: 0;
	}

	.rename-input-group {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
	}

	.rename-input-group :global(input) {
		width: 140px;
		padding: var(--space-sm) var(--space-md);
		font-size: var(--text-sm);
		border-color: var(--accent);
	}

	.rename-input-group :global(button) {
		width: 32px;
		height: 32px;
		padding: 0;
	}

	.danger-zone {
		margin-top: var(--space-xl);
		padding-top: var(--space-lg);
		border-top: 1px solid var(--border);
	}

	.danger-zone h3 {
		margin: 0 0 var(--space-md);
		font-size: var(--text-xs);
		color: var(--error);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		font-weight: 600;
	}
</style>
