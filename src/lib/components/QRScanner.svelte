<script lang="ts">
	import type { Html5Qrcode } from 'html5-qrcode';
	import { parseOTPAuthURI, otpAuthToAccount, isValidOTPAuthURI } from '#lib/otpauth.ts';
	import type { Account } from '#lib/types.ts';
	import {
		DialogBackdrop,
		DialogClose,
		DialogContent,
		DialogDescription,
		DialogTitle
	} from '@ui-sdk/svelte/dialog';
	import { Button } from '@ui-sdk/svelte/button';
	import { Field, FieldLabel } from '@ui-sdk/svelte/field';
	import { Input } from '@ui-sdk/svelte/input';
	import X from '@lucide/svelte/icons/x';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import SquarePen from '@lucide/svelte/icons/square-pen';

	/** Rendered inside a <Dialog>, which owns the open state, focus and dismissal */
	let { onScan }: { onScan: (account: Account) => void } = $props();

	let html5Qrcode: Html5Qrcode | null = null;
	let error = $state('');
	let scanning = $state(false);
	let manualEntry = $state(false);
	let submitting = $state(false);

	// Manual entry fields
	let manualIssuer = $state('');
	let manualName = $state('');
	let manualSecret = $state('');

	function scanner(node: HTMLElement) {
		error = '';
		scanning = true;

		(async () => {
			try {
				const { Html5Qrcode } = await import('html5-qrcode');
				html5Qrcode = new Html5Qrcode(node.id);

				await html5Qrcode.start(
					{ facingMode: 'environment' },
					{
						fps: 10,
						qrbox: { width: 250, height: 250 }
					},
					onScanSuccess,
					() => {} // Ignore scan failures (no QR found in frame)
				);
			} catch (err) {
				console.error('Failed to start scanner:', err);
				error = 'Could not access camera. Please check permissions or use manual entry.';
				scanning = false;
			}
		})();

		return async () => {
			if (html5Qrcode) {
				try {
					await html5Qrcode.stop();
				} catch {
					// Ignore errors when stopping
				}
				html5Qrcode = null;
			}
			scanning = false;
		};
	}

	function onScanSuccess(decodedText: string) {
		if (!isValidOTPAuthURI(decodedText)) {
			error = 'Invalid QR code. Please scan a valid authenticator QR code.';
			return;
		}

		try {
			const parsed = parseOTPAuthURI(decodedText);
			const account = otpAuthToAccount(parsed);
			onScan(account);
		} catch (err) {
			error = 'Failed to parse QR code. Please try again.';
		}
	}

	async function handleManualSubmit(e: Event) {
		e.preventDefault();
		error = '';

		if (!manualIssuer.trim()) {
			error = 'Please enter an issuer/service name';
			return;
		}

		if (!manualName.trim()) {
			error = 'Please enter an account name';
			return;
		}

		if (!manualSecret.trim()) {
			error = 'Please enter a secret key';
			return;
		}

		// Clean and validate the secret
		const cleanSecret = manualSecret.toUpperCase().replace(/\s/g, '');
		if (!/^[A-Z2-7]+=*$/.test(cleanSecret)) {
			error = 'Invalid secret key format. Must be Base32 encoded.';
			return;
		}

		submitting = true;

		const account: Account = {
			id: crypto.randomUUID(),
			name: manualName.trim(),
			issuer: manualIssuer.trim(),
			secret: cleanSecret
		};

		onScan(account);
	}

	function toggleManualEntry() {
		manualEntry = !manualEntry;
		error = '';
	}
</script>

<DialogBackdrop />
<DialogContent>
	<div class="scanner">
		<header>
			<DialogTitle>Add Account</DialogTitle>
			<DialogClose class="close-btn" aria-label="Close">
				<X size={24} aria-hidden="true" />
			</DialogClose>
		</header>

		<div class="scanner-content">
			{#if manualEntry}
				<form onsubmit={handleManualSubmit}>
					<DialogDescription class="instructions">
						Enter the account details manually
					</DialogDescription>

					<Field>
						<FieldLabel>Service Name</FieldLabel>
						<Input bind:value={manualIssuer} placeholder="e.g., Google, GitHub…" />
					</Field>

					<Field>
						<FieldLabel>Account Name</FieldLabel>
						<Input bind:value={manualName} placeholder="e.g., your@email.com…" />
					</Field>

					<Field>
						<FieldLabel>Secret Key</FieldLabel>
						<Input
							bind:value={manualSecret}
							placeholder="e.g., JBSWY3DPEHPK3PXP…"
							autocapitalize="characters"
							autocomplete="off"
							spellcheck="false"
						/>
					</Field>

					{#if error}
						<p class="error" role="alert">{error}</p>
					{/if}

					<Button type="submit" class="submit-btn" disabled={submitting}>
						{#if submitting}
							Adding…
						{:else}
							Add Account
						{/if}
					</Button>
				</form>
			{:else}
				<DialogDescription class="instructions">
					Scan the QR code from your authenticator setup page
				</DialogDescription>

				<div class="scanner-container brackets">
					<div id="qr-reader" {@attach scanner}></div>
					{#if !error}
						<div class="laser" aria-hidden="true"></div>
					{/if}
					{#if !scanning && !error}
						<div class="scanner-loading">
							<span>Starting camera…</span>
						</div>
					{/if}
				</div>

				{#if error}
					<p class="error" role="alert">{error}</p>
				{/if}
			{/if}

			<Button class="toggle-btn secondary" onclick={toggleManualEntry}>
				{#if manualEntry}
					<QrCode size={20} aria-hidden="true" />
					Scan QR Code Instead
				{:else}
					<SquarePen size={20} aria-hidden="true" />
					Enter Manually Instead
				{/if}
			</Button>
		</div>
	</div>
</DialogContent>

<style>
	header {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 1.25rem;
	}

	header::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 1px;
		background: linear-gradient(90deg, var(--accent), transparent);
		corner-shape: round;
		border-radius: 0;
	}

	header :global(h2) {
		margin: 0;
		font-size: 1rem;
		color: var(--accent);
		text-shadow: var(--text-glow);
	}

	.scanner :global(.close-btn) {
		padding: 0.5rem;
		background: transparent;
		border: none;
		box-shadow: none;
		color: var(--text-secondary);
	}

	.scanner :global(.close-btn:hover) {
		background: color-mix(in oklab, var(--error) 14%, transparent);
		color: var(--error);
		box-shadow: none;
	}

	.scanner-content {
		padding: 1.25rem;
	}

	.scanner :global(.instructions) {
		text-align: center;
		color: var(--text-secondary);
		margin: 0 0 1.25rem;
		font-size: 0.9375rem;
	}

	/* A viewfinder, with a laser sweeping across it */
	.scanner-container {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		background:
			linear-gradient(var(--circuit-trace) 1px, transparent 1px) 0 0 / 24px 24px,
			linear-gradient(90deg, var(--circuit-trace) 1px, transparent 1px) 0 0 / 24px 24px,
			var(--input-bg);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
	}

	.scanner-container::before,
	.scanner-container::after {
		width: 24px;
		height: 24px;
	}

	.scanner-container > :first-child {
		overflow: hidden;
		border-radius: var(--radius-lg);
	}

	.laser {
		position: absolute;
		inset-inline: 8%;
		top: 8%;
		height: 2px;
		background: var(--accent);
		box-shadow:
			0 0 calc(8px * var(--glow-strength)) var(--accent),
			0 0 calc(20px * var(--glow-strength)) var(--accent);
		animation: sweep 3.5s ease-in-out infinite alternate;
		pointer-events: none;
		corner-shape: round;
		border-radius: 0;
	}

	@keyframes sweep {
		to {
			top: 92%;
		}
	}

	.scanner-container :global(#qr-reader) {
		width: 100% !important;
		border: none !important;
	}

	.scanner-container :global(#qr-reader video) {
		width: 100% !important;
		height: 100% !important;
		object-fit: cover;
	}

	.scanner-container :global(#qr-reader__scan_region) {
		min-height: auto !important;
	}

	.scanner-container :global(#qr-reader__dashboard) {
		display: none !important;
	}

	.scanner-loading {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-secondary);
	}

	form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.error {
		color: var(--error);
		font-size: 0.875rem;
		margin: 0.75rem 0 0;
		text-align: center;
	}

	.scanner :global(.submit-btn) {
		padding: 0.875rem 1rem;
		font-size: 1rem;
		font-weight: 600;
		margin-top: 0.5rem;
	}

	.scanner :global(.toggle-btn) {
		width: 100%;
		padding: 0.75rem 1rem;
		margin-top: 1rem;
	}
</style>
