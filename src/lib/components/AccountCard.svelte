<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Account } from '#lib/types.ts';
	import { generateTOTP, getTimeRemaining, getProgress } from '#lib/totp.ts';
	import { issuerNeon } from '#lib/neon.ts';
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

<div class="account-card" class:expiring={timeRemaining <= 5}>
	{@render handle?.()}
	<Button class="copy-area" onclick={copyToClipboard}>
		<span class="account-info">
			<span class="issuer-icon" style:--chip={issuerNeon(account.issuer)} aria-hidden="true">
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
		--meter-color: var(--accent);
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 1rem 1.25rem;
		background: var(--card-bg);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		backdrop-filter: blur(8px);
		overflow: hidden;
		transition:
			border-color var(--transition-base),
			box-shadow var(--transition-base);
	}

	/* A lit edge down the leading side */
	.account-card::before {
		content: '';
		position: absolute;
		inset: 12px auto 12px 0;
		width: 2px;
		background: linear-gradient(var(--accent), var(--accent-secondary));
		box-shadow: 0 0 calc(8px * var(--glow-strength)) var(--accent);
		corner-shape: round;
		border-radius: 0;
	}

	/* ...and a sweep of light across the plate on hover */
	.account-card::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			100deg,
			transparent 30%,
			color-mix(in oklab, var(--accent) 14%, transparent) 50%,
			transparent 70%
		);
		translate: -100% 0;
		pointer-events: none;
	}

	.account-card:hover {
		--glow-color: var(--accent);
		border-color: color-mix(in oklab, var(--accent) 70%, transparent);
		box-shadow: var(--glow);
	}

	.account-card:hover::after {
		translate: 100% 0;
		transition: translate 0.8s ease-out;
	}

	/* The last five seconds: the code is about to change */
	.account-card.expiring {
		--meter-color: var(--error);
		border-color: color-mix(in oklab, var(--error) 50%, var(--border));
	}

	.account-card.expiring::before {
		background: var(--error);
		box-shadow: 0 0 calc(8px * var(--glow-strength)) var(--error);
	}

	/* The drag handle, from the list */
	.account-card :global(.drag-handle) {
		flex-shrink: 0;
		margin-left: -0.5rem;
		padding: 0.375rem 0.125rem;
		background: transparent;
		border: none;
		box-shadow: none;
		color: var(--text-muted);
		cursor: grab;
	}

	.account-card :global(.drag-handle:hover) {
		color: var(--accent);
		box-shadow: none;
	}

	.account-card :global(.drag-handle[aria-pressed='true']),
	.account-card :global(.drag-handle:active) {
		color: var(--accent-secondary);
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
		border: none;
		box-shadow: none;
		color: inherit;
		font: inherit;
		letter-spacing: normal;
		text-transform: none;
		text-align: left;
	}

	.account-card :global(.copy-area:hover) {
		box-shadow: none;
	}

	.account-card :global(.copy-area:focus-visible) {
		outline-offset: 6px;
	}

	.account-info {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		min-width: 0;
		flex: 1;
	}

	/* An etched chip with the issuer's initial */
	.issuer-icon {
		width: 40px;
		height: 40px;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		background: color-mix(in oklab, var(--chip) 10%, var(--input-bg));
		border: 1px solid color-mix(in oklab, var(--chip) 60%, transparent);
		border-radius: 10px 3px;
		color: var(--chip);
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.125rem;
		text-shadow: var(--text-glow);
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
		letter-spacing: 0.02em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.name {
		font-family: var(--font-mono);
		color: var(--text-secondary);
		font-size: 0.8125rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.otp {
		font-family: var(--font-mono);
		font-size: 1.625rem;
		letter-spacing: 0.08em;
		color: var(--neon-green);
		text-shadow: var(--text-glow);
		font-variant-numeric: tabular-nums;
		flex-shrink: 0;
		transition: color var(--transition-slow);
	}

	.expiring .otp {
		color: var(--error);
		animation: neon-flicker 2.5s linear infinite;
	}

	.settings-link {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.375rem;
		color: var(--text-muted);
		border-radius: var(--radius-sm);
		transition:
			color 0.2s,
			background-color 0.2s;
		flex-shrink: 0;
	}

	.settings-link:hover {
		color: var(--accent);
		background: color-mix(in oklab, var(--accent) 12%, transparent);
	}

	/* The countdown, as a row of segments along the bottom edge */
	.account-card :global(.timer-bar) {
		position: absolute;
		bottom: 3px;
		left: 1.25rem;
		right: 1.25rem;
		height: 3px;
		mask-image: repeating-linear-gradient(90deg, black 0 6px, transparent 6px 8px);
	}

	@media (prefers-reduced-motion: reduce) {
		.account-card::after {
			display: none;
		}
	}
</style>
