<script lang="ts">
	import { goto } from '$app/navigation';
	import { vault } from '#lib/stores/accounts.svelte.ts';
	import { saveVault } from '#lib/storage.ts';
	import { generateTOTP, getTimeRemaining, getProgress } from '#lib/totp.ts';
	import { accountToOTPAuthURI } from '#lib/otpauth.ts';
	import { issuerNeon } from '#lib/neon.ts';
	import { hasBiometricCredential, authenticateWithBiometric } from '#lib/webauthn.ts';
	import QRCode from 'qrcode';
	import type { Account } from '#lib/types.ts';
	import PassphraseInput from '#lib/components/PassphraseInput.svelte';
	import { Button } from '@ui-sdk/svelte/button';
	import { Input } from '@ui-sdk/svelte/input';
	import { Meter, MeterIndicator, MeterTrack } from '@ui-sdk/svelte/meter';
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
	import SquarePen from '@lucide/svelte/icons/square-pen';
	import Fingerprint from '@lucide/svelte/icons/fingerprint';
	import Lock from '@lucide/svelte/icons/lock';
	import Trash2 from '@lucide/svelte/icons/trash-2';

	let { params } = $props();

	let account = $state<Account | undefined>(undefined);
	let otp = $state('------');
	let timeRemaining = $state(30);
	let progress = $state(1);
	let lastTimeStep = $state(-1);
	let editingIssuer = $state(false);
	let editingName = $state(false);
	let editIssuer = $state('');
	let editName = $state('');
	let qrCodeDataUrl = $state('');

	// Export authentication state
	let exportUnlocked = $state(false);
	let showExportAuth = $state(false);
	let exportPassphrase = $state('');
	let exportError = $state('');
	let exportLoading = $state(false);
	const biometricAvailable = hasBiometricCredential();

	$effect(() => {
		if (!vault.unlocked) {
			goto('/');
			return;
		}
		const id = params.id;
		if (!id) {
			goto('/');
			return;
		}
		account = vault.getAccountById(id);
		if (!account) {
			goto('/');
			return;
		}
		editIssuer = account.issuer;
		editName = account.name;
	});

	$effect(() => {
		if (!account) return;

		let frameId: number;
		const secret = account.secret;

		function update() {
			const currentTimeStep = Math.floor(Date.now() / 1000 / 30);
			if (currentTimeStep !== lastTimeStep) {
				lastTimeStep = currentTimeStep;
				generateTOTP(secret).then((code) => (otp = code));
			}
			timeRemaining = getTimeRemaining();
			progress = getProgress();
			frameId = requestAnimationFrame(update);
		}

		update();
		return () => cancelAnimationFrame(frameId);
	});

	$effect(() => {
		if (!account || !exportUnlocked) return;

		const otpauthUrl = accountToOTPAuthURI(account);
		QRCode.toDataURL(otpauthUrl, {
			width: 200,
			margin: 2,
			color: {
				dark: '#000000',
				light: '#ffffff'
			}
		}).then((url) => {
			qrCodeDataUrl = url;
		});
	});

	function handleExportClick() {
		showExportAuth = true;
		exportPassphrase = '';
		exportError = '';
	}

	async function handleExportPassphraseSubmit(e: Event) {
		e.preventDefault();
		exportError = '';
		exportLoading = true;

		try {
			if (exportPassphrase === vault.passphrase) {
				exportUnlocked = true;
				showExportAuth = false;
			} else {
				exportError = 'Incorrect passphrase';
			}
		} finally {
			exportLoading = false;
		}
	}

	async function handleExportBiometric() {
		exportError = '';
		exportLoading = true;

		try {
			await authenticateWithBiometric();
			exportUnlocked = true;
			showExportAuth = false;
		} catch {
			exportError = 'Biometric authentication failed';
		} finally {
			exportLoading = false;
		}
	}

	async function copyOTPAuthUrl() {
		if (!account) return;
		const url = accountToOTPAuthURI(account);
		try {
			await navigator.clipboard.writeText(url);
			toast.success('URL copied!', { id: 'copied', duration: 2000 });
		} catch (err) {
			console.error('Failed to copy:', err);
			toast.error('Failed to copy URL', { id: 'copied' });
		}
	}

	async function copyOTP() {
		try {
			await navigator.clipboard.writeText(otp);
			toast.success('Copied!', { id: 'copied', duration: 2000 });
		} catch (err) {
			console.error('Failed to copy:', err);
			toast.error('Failed to copy code', { id: 'copied' });
		}
	}

	async function handleDelete() {
		if (account) {
			vault.deleteAccount(account.id);
			await saveVault(vault.currentId, vault.accounts, vault.passphrase);
			goto('/');
		}
	}

	async function saveIssuer() {
		if (account && editIssuer.trim() && editIssuer !== account.issuer) {
			vault.updateAccount(account.id, { issuer: editIssuer.trim() });
			await saveVault(vault.currentId, vault.accounts, vault.passphrase);
			account = vault.getAccountById(account.id);
		}
		editingIssuer = false;
	}

	async function saveName() {
		if (account && editName.trim() && editName !== account.name) {
			vault.updateAccount(account.id, { name: editName.trim() });
			await saveVault(vault.currentId, vault.accounts, vault.passphrase);
			account = vault.getAccountById(account.id);
		}
		editingName = false;
	}

	function cancelIssuerEdit() {
		if (account) editIssuer = account.issuer;
		editingIssuer = false;
	}

	function cancelNameEdit() {
		if (account) editName = account.name;
		editingName = false;
	}

	function handleIssuerKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.preventDefault();
			saveIssuer();
		} else if (e.key === 'Escape') {
			cancelIssuerEdit();
		}
	}

	function handleNameKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			e.preventDefault();
			saveName();
		} else if (e.key === 'Escape') {
			cancelNameEdit();
		}
	}

	function formatOTP(code: string): string {
		return code.slice(0, 3) + ' ' + code.slice(3);
	}
</script>

<svelte:head>
	<title>{account?.issuer ?? 'Account'} - Toofer</title>
</svelte:head>

<div class="account-detail">
	{#if account}
		<header class="account-header">
			<div class="issuer-icon" style:--chip={issuerNeon(account.issuer)} aria-hidden="true">
				{account.issuer.charAt(0)}
			</div>
			<div class="account-info">
				<div class="info-row">
					{#if editingIssuer}
						<Input
							class="edit-input issuer-input"
							aria-label="Service name"
							bind:value={editIssuer}
							onkeydown={handleIssuerKeydown}
							onblur={saveIssuer}
						/>
					{:else}
						<h1 class="issuer-name glitch" data-text={account.issuer}>{account.issuer}</h1>
						<Button
							class="edit-icon-btn"
							onclick={() => (editingIssuer = true)}
							aria-label="Edit service name"
						>
							<SquarePen size={14} aria-hidden="true" />
						</Button>
					{/if}
				</div>
				<div class="info-row">
					{#if editingName}
						<Input
							class="edit-input name-input"
							aria-label="Account name"
							bind:value={editName}
							onkeydown={handleNameKeydown}
							onblur={saveName}
						/>
					{:else}
						<span class="account-name">{account.name}</span>
						<Button
							class="edit-icon-btn"
							onclick={() => (editingName = true)}
							aria-label="Edit account name"
						>
							<SquarePen size={14} aria-hidden="true" />
						</Button>
					{/if}
				</div>
			</div>
		</header>

		<main>
			<Button
				class="otp-display brackets {timeRemaining <= 5 ? 'expiring' : ''}"
				onclick={copyOTP}
				aria-label="Copy code to clipboard"
			>
				<span class="otp-label" aria-hidden="true">Access code // tap to copy</span>
				<span class="otp-value">
					{formatOTP(otp)}
				</span>
				<Meter
					class="timer-bar"
					aria-label="Time until the code changes"
					value={progress}
					min={0}
					max={1}
					getValueLabel={() => `${timeRemaining} seconds`}
				>
					<MeterTrack>
						<MeterIndicator />
					</MeterTrack>
				</Meter>
			</Button>

			<div class="qr-card panel">
				<h2>Export Account</h2>
				{#if exportUnlocked}
					<p>Scan this QR code to add this account to another device</p>
					<Button class="qr-code" onclick={copyOTPAuthUrl} aria-label="Copy otpauth URL">
						{#if qrCodeDataUrl}
							<img src={qrCodeDataUrl} alt="QR code for {account.issuer}" />
						{/if}
					</Button>
				{:else if showExportAuth}
					<p>Re-enter your passphrase to reveal the export QR code</p>
					<form class="export-auth-form" onsubmit={handleExportPassphraseSubmit}>
						<PassphraseInput
							bind:value={exportPassphrase}
							placeholder="Enter passphrase…"
							disabled={exportLoading}
						/>
						<div class="export-auth-actions">
							<Button
								class="cancel-btn secondary"
								onclick={() => (showExportAuth = false)}
								disabled={exportLoading}
							>
								Cancel
							</Button>
							<Button type="submit" class="save-btn" disabled={exportLoading || !exportPassphrase}>
								{exportLoading ? 'Verifying…' : 'Unlock'}
							</Button>
						</div>
						{#if biometricAvailable}
							<Button
								class="biometric-btn secondary"
								onclick={handleExportBiometric}
								disabled={exportLoading}
							>
								<Fingerprint size={20} aria-hidden="true" />
								Use Biometrics
							</Button>
						{/if}
						{#if exportError}
							<p class="export-error" role="alert">{exportError}</p>
						{/if}
					</form>
				{:else}
					<p>Authenticate to reveal the export QR code</p>
					<Button class="reveal-btn" onclick={handleExportClick}>
						<Lock size={20} aria-hidden="true" />
						Reveal QR Code
					</Button>
				{/if}
			</div>

			<div class="danger-zone panel">
				<h2>Danger Zone</h2>
				<AlertDialog>
					<AlertDialogTrigger class="delete-btn danger-outline">
						<Trash2 size={16} aria-hidden="true" />
						Delete Account
					</AlertDialogTrigger>
					<AlertDialogBackdrop />
					<AlertDialogContent>
						<AlertDialogTitle>Delete this account?</AlertDialogTitle>
						<AlertDialogDescription>
							{account.issuer} ({account.name}) will be removed from this vault. This action cannot
							be undone.
						</AlertDialogDescription>
						<div class="dialog-actions">
							<AlertDialogClose class="secondary">Cancel</AlertDialogClose>
							<AlertDialogClose class="danger" value="confirm" action={handleDelete}>
								Delete Account
							</AlertDialogClose>
						</div>
					</AlertDialogContent>
				</AlertDialog>
			</div>
		</main>
	{/if}
</div>

<style>
	.account-detail {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	.account-header {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.5rem 1rem;
		max-width: 600px;
		margin: 0 auto;
		width: 100%;
	}

	.issuer-icon {
		width: 56px;
		height: 56px;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		background: color-mix(in oklab, var(--chip) 10%, var(--input-bg));
		border: 1px solid var(--chip);
		border-radius: 14px 4px;
		color: var(--chip);
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.5rem;
		text-shadow: var(--text-glow);
		box-shadow: 0 0 calc(12px * var(--glow-strength))
			color-mix(in oklab, var(--chip) 35%, transparent);
	}

	.account-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.info-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.issuer-name {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.account-name {
		font-family: var(--font-mono);
		font-size: 0.9375rem;
		color: var(--text-secondary);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.account-detail :global(.edit-icon-btn) {
		width: 28px;
		height: 28px;
		padding: 0;
		background: transparent;
		border: none;
		box-shadow: none;
		color: var(--text-muted);
		opacity: 0;
		transition:
			opacity 0.15s,
			background-color 0.15s,
			color 0.15s;
		flex-shrink: 0;
	}

	.info-row:hover :global(.edit-icon-btn),
	.account-detail :global(.edit-icon-btn:focus-visible) {
		opacity: 1;
	}

	.account-detail :global(.edit-icon-btn:hover) {
		background: color-mix(in oklab, var(--accent) 12%, transparent);
		color: var(--accent);
		box-shadow: none;
	}

	.account-detail :global(.edit-input) {
		flex: 1;
		min-width: 0;
		padding: 0.375rem 0.625rem;
		border-color: var(--accent);
	}

	.account-detail :global(.issuer-input) {
		font-family: var(--font-display);
		font-size: 1.125rem;
		font-weight: 700;
		text-transform: uppercase;
	}

	.account-detail :global(.name-input) {
		font-family: var(--font-mono);
		font-size: 0.9375rem;
	}

	main {
		flex: 1;
		padding: 0 1rem 1.5rem;
		max-width: 600px;
		margin: 0 auto;
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	/* The code itself: a big phosphor readout in a targeting frame */
	main :global(.otp-display) {
		--meter-color: var(--accent);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
		width: 100%;
		padding: 1.5rem 2rem 2.25rem;
		background: var(--card-bg);
		border: 1px solid color-mix(in oklab, var(--accent) 40%, var(--border));
		border-radius: var(--radius-xl);
		backdrop-filter: blur(8px);
		box-shadow: var(--shadow-md);
		color: var(--text-primary);
		text-transform: none;
		letter-spacing: normal;
		transition:
			border-color var(--transition-base),
			box-shadow var(--transition-base);
	}

	main :global(.otp-display:hover) {
		border-color: var(--accent);
		box-shadow: var(--glow), var(--shadow-md);
	}

	main :global(.otp-display.expiring) {
		--meter-color: var(--error);
		--glow-color: var(--error);
		border-color: color-mix(in oklab, var(--error) 60%, var(--border));
	}

	.otp-label {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--text-muted);
	}

	.otp-value {
		font-family: var(--font-mono);
		font-size: 3.25rem;
		line-height: 1;
		letter-spacing: 0.12em;
		color: var(--neon-green);
		text-shadow:
			var(--text-glow),
			0 0 calc(24px * var(--glow-strength)) color-mix(in oklab, var(--neon-green) 40%, transparent);
		font-variant-numeric: tabular-nums;
		transition: color var(--transition-slow);
	}

	main :global(.otp-display.expiring .otp-value) {
		color: var(--error);
		animation: neon-flicker 2.5s linear infinite;
	}

	main :global(.timer-bar) {
		position: absolute;
		bottom: 1rem;
		left: 2rem;
		right: 2rem;
		height: 4px;
		mask-image: repeating-linear-gradient(90deg, black 0 8px, transparent 8px 11px);
	}

	.qr-card {
		padding: 1.5rem;
		text-align: center;
	}

	.qr-card h2 {
		margin: 0 0 0.5rem;
		font-size: 0.875rem;
		letter-spacing: 0.16em;
		color: var(--accent);
		text-shadow: var(--text-glow);
	}

	.qr-card > p {
		margin: 0 0 1rem;
		font-size: 0.875rem;
		color: var(--text-secondary);
	}

	/* The QR code stays black on white, so cameras can read it */
	.qr-card :global(.qr-code) {
		display: inline-block;
		padding: 0.75rem;
		background: white;
		border: 2px solid var(--accent);
		border-radius: var(--radius-md);
		transition:
			transform 0.15s,
			box-shadow 0.15s;
	}

	.qr-card :global(.qr-code:hover) {
		transform: scale(1.02);
	}

	.qr-card :global(.qr-code:active) {
		transform: scale(0.98);
	}

	.qr-card img {
		display: block;
		width: 200px;
		height: 200px;
	}

	.export-auth-form {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.export-auth-form :global(input) {
		padding-block: 0.75rem;
		text-align: center;
	}

	.export-auth-actions {
		display: flex;
		gap: 0.75rem;
	}

	.qr-card :global(:is(.cancel-btn, .save-btn)) {
		flex: 1;
	}

	.qr-card :global(.reveal-btn) {
		display: inline-flex;
		padding: 0.75rem 1.25rem;
	}

	.export-error {
		margin: 0;
		padding: 0.5rem;
		color: var(--error);
		font-size: 0.875rem;
	}

	.danger-zone {
		margin-top: 0;
		padding: 1.75rem 1.5rem 1.5rem;
		border-color: color-mix(in oklab, var(--error) 50%, var(--border));
		overflow: hidden;
	}

	.danger-zone h2 {
		margin: 0 0 1rem;
		font-size: 0.75rem;
		color: var(--error);
		letter-spacing: 0.2em;
		text-shadow: var(--text-glow);
	}

	@media (prefers-reduced-motion: reduce) {
		.account-detail :global(:is(.edit-icon-btn, .otp-display, .qr-code)) {
			transition: none;
		}
	}
</style>
