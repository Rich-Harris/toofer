<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Account } from '#lib/types.ts';
	import AccountCard from './AccountCard.svelte';
	import QRScanner from './QRScanner.svelte';
	import { SortableHandle, SortableItem, SortableList } from './sortable-list.ts';
	import { Dialog, DialogTrigger } from '@ui-sdk/svelte/dialog';
	import Lock from '@lucide/svelte/icons/lock';
	import Plus from '@lucide/svelte/icons/plus';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';

	let {
		accounts,
		onAddAccount,
		onReorderAccounts
	}: {
		accounts: Account[];
		onAddAccount: (account: Account) => Promise<{ added: boolean; duplicate: boolean; id: string }>;
		onReorderAccounts: (accounts: Account[]) => void;
	} = $props();

	let showScanner = $state(false);

	let accountsById = $derived(new Map(accounts.map((account) => [account.id, account])));
	let order = $derived(accounts.map((account) => account.id));

	async function handleScan(account: Account) {
		showScanner = false;
		const result = await onAddAccount(account);
		goto(`/account/${result.id}`);
	}

	function handleReorder(ids: string[]) {
		onReorderAccounts(ids.map((id) => accountsById.get(id)!));
	}

	function label(id: string) {
		const account = accountsById.get(id);
		return account && `${account.issuer} (${account.name})`;
	}
</script>

<Dialog bind:open={showScanner}>
	<div class="otp-list">
		<main>
			{#if accounts.length === 0}
				<div class="empty-state">
					<div class="empty-icon">
						<Lock size={48} strokeWidth={1.5} aria-hidden="true" />
					</div>
					<p>No accounts yet</p>
					<p class="hint">Scan a QR code to add your first 2FA account</p>
					<DialogTrigger class="add-first-btn">
						<Plus size={20} aria-hidden="true" />
						Add Account
					</DialogTrigger>
				</div>
			{:else}
				<div class="accounts">
					<p id="reorder-instructions" class="visually-hidden">
						To reorder an account, press Space or Enter on its handle, move it with the arrow keys,
						then press Space or Enter again to drop it. Escape cancels.
					</p>
					<SortableList class="account-list" value={order} {label} onValueChange={handleReorder}>
						{#snippet children(state)}
							{#each state.order as id (id)}
								{@const account = accountsById.get(id)}
								{#if account}
									<SortableItem value={id} class="account-item">
										<AccountCard {account}>
											{#snippet handle()}
												<SortableHandle
													value={id}
													class="drag-handle"
													aria-describedby="reorder-instructions"
												>
													<GripVertical size={18} aria-hidden="true" />
												</SortableHandle>
											{/snippet}
										</AccountCard>
									</SortableItem>
								{/if}
							{/each}
						{/snippet}
					</SortableList>
					<DialogTrigger class="add-account-btn">
						<Plus size={20} aria-hidden="true" />
						Add Account
					</DialogTrigger>
				</div>
			{/if}
		</main>
	</div>

	<QRScanner onScan={handleScan} />
</Dialog>

<style>
	.otp-list {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	main {
		flex: 1;
		padding: 1.5rem 1rem;
		max-width: 600px;
		margin: 0 auto;
		width: 100%;
	}

	.accounts,
	.accounts :global(.account-list) {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	main :global(:is(.add-account-btn, .add-first-btn)) {
		gap: 0.5rem;
		font-size: 1rem;
		font-weight: 600;
	}

	/* A slot waiting for another card */
	main :global(.add-account-btn) {
		width: 100%;
		padding: 1rem;
		background: transparent;
		border: 1px dashed var(--accent);
		color: var(--accent);
		box-shadow: none;
		text-shadow: var(--text-glow);
	}

	main :global(.add-account-btn:hover) {
		background: color-mix(in oklab, var(--accent) 10%, transparent);
		border-style: solid;
	}

	main :global(.add-first-btn) {
		display: inline-flex;
		margin-top: 1.5rem;
		padding: 0.75rem 1.25rem;
	}

	/* An item being dragged follows the pointer while the others make room */
	.accounts :global(.account-item) {
		position: relative;
		transition: translate 0.2s;
	}

	.accounts :global(.account-item[data-dragging]) {
		z-index: 1;
		translate: var(--drag-x, 0) var(--drag-y, 0);
		transition: none;
	}

	.accounts :global(.account-item[data-moving] .account-card) {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		box-shadow: var(--shadow-lg);
	}

	.empty-state {
		text-align: center;
		padding: 3rem 1rem;
		color: var(--text-secondary);
	}

	.empty-icon {
		margin-bottom: 1rem;
		color: var(--accent);
		filter: drop-shadow(0 0 calc(10px * var(--glow-strength)) var(--accent));
		animation: neon-flicker 4s linear infinite;
	}

	.empty-state > p:first-of-type {
		font-family: var(--font-display);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-primary);
	}

	.empty-state p {
		margin: 0;
	}

	.empty-state .hint {
		font-size: 0.875rem;
		margin-top: 0.5rem;
		color: var(--text-muted);
	}

	@media (prefers-reduced-motion: reduce) {
		.accounts :global(.account-item) {
			transition: none;
		}
	}
</style>
