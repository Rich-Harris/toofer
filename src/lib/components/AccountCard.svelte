<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Account } from '#lib/types.ts';
	import { generateTOTP, getTimeRemaining, getProgress } from '#lib/totp.ts';
	import { Button } from '@ui-sdk/svelte/button';
	import { Meter, MeterIndicator, MeterTrack } from '@ui-sdk/svelte/meter';
	import { toast } from '@ui-sdk/svelte/toast';
	import Settings from '@lucide/svelte/icons/settings';

	let {
		account,
		handle
	}: {
		account: Account;
		/** A drag handle, rendered at the start of the card */
		handle?: Snippet;
	} = $props();

	let otp = $state('------');
	let timeRemaining = $state(30);
	let progress = $state(1);
	let lastTimeStep = $state(-1);

	$effect(() => {
		let frameId: number;

		function update() {
			const currentTimeStep = Math.floor(Date.now() / 1000 / 30);
			if (currentTimeStep !== lastTimeStep) {
				lastTimeStep = currentTimeStep;
				generateTOTP(account.secret).then((code) => (otp = code));
			}
			timeRemaining = getTimeRemaining();
			progress = getProgress();
			frameId = requestAnimationFrame(update);
		}

		update();
		return () => cancelAnimationFrame(frameId);
	});

	async function copyToClipboard() {
		try {
			await navigator.clipboard.writeText(otp);
			toast.success('Copied!', { id: 'copied', duration: 2000 });
		} catch (err) {
			console.error('Failed to copy:', err);
			toast.error('Failed to copy code', { id: 'copied' });
		}
	}

	function formatOTP(code: string): string {
		return code.slice(0, 3) + ' ' + code.slice(3);
	}
</script>

<div class="account-card">
	{@render handle?.()}
	<Button class="copy-area" onclick={copyToClipboard}>
		<span class="account-info">
			<span class="issuer-icon" aria-hidden="true">
				{account.issuer.charAt(0)}
			</span>
			<span class="account-details">
				<span class="issuer">{account.issuer}</span>
				<span class="name">{account.name}</span>
			</span>
		</span>
		<span class="otp">{formatOTP(otp)}</span>
	</Button>
	<a href="/account/{account.id}" class="settings-link" aria-label="Account settings">
		<Settings size={18} aria-hidden="true" />
	</a>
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
</div>

<style>
	.account-card {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 1rem 1.25rem;
		background: var(--card-bg);
		border-radius: var(--radius-lg);
		corner-shape: squircle;
		transition:
			transform 0.15s,
			box-shadow 0.15s;
		position: relative;
		border: 1px solid var(--border);
		overflow: hidden;
	}

	.account-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	}

	.account-card:active {
		transform: translateY(0);
	}

	/* The drag handle, from the list */
	.account-card :global(.drag-handle) {
		flex-shrink: 0;
		margin-left: -0.75rem;
		padding: 0.375rem 0.125rem;
		background: transparent;
		color: var(--text-muted);
		cursor: grab;
	}

	.account-card :global(.drag-handle:hover) {
		color: var(--text-primary);
		opacity: 1;
	}

	.account-card :global(.drag-handle[aria-pressed='true']),
	.account-card :global(.drag-handle:active) {
		color: var(--accent);
		cursor: grabbing;
	}

	/* Tapping anywhere on the account copies its code */
	.account-card :global(.copy-area) {
		flex: 1;
		min-width: 0;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
	}

	.account-card :global(.copy-area:hover) {
		opacity: 1;
	}

	.account-card :global(.copy-area:focus-visible) {
		outline-offset: 4px;
	}

	.account-info {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		min-width: 0;
		flex: 1;
	}

	.issuer-icon {
		width: 40px;
		height: 40px;
		background: var(--accent);
		border-radius: var(--radius-md);
		corner-shape: squircle;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 600;
		color: white;
		font-size: 1.125rem;
		flex-shrink: 0;
	}

	.account-details {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		min-width: 0;
		flex: 1;
	}

	.issuer {
		font-weight: 600;
		color: var(--text-primary);
		font-size: 0.9375rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.name {
		color: var(--text-secondary);
		font-size: 0.8125rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.otp {
		font-family: 'SF Mono', 'Fira Code', monospace;
		font-size: 1.375rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		color: var(--text-primary);
		transition: color 0.3s;
		font-variant-numeric: tabular-nums;
		flex-shrink: 0;
	}

	.settings-link {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.375rem;
		color: var(--text-muted);
		border-radius: 0.375rem;
		transition:
			color 0.2s,
			background-color 0.2s;
		flex-shrink: 0;
	}

	.settings-link:hover {
		color: var(--text-primary);
		background: var(--border);
	}

	.settings-link:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.account-card :global(.timer-bar) {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		height: 3px;
	}

	/* Reduced motion */
	@media (prefers-reduced-motion: reduce) {
		.account-card,
		.settings-link,
		.otp {
			transition: none;
		}
	}
</style>
