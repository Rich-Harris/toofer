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
	import { prefersReducedMotion } from 'svelte/motion';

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

	/**
	 * Slides cards into their new places as the order changes.
	 *
	 * Svelte calls this after each reorder with where the row was and where it is now. The card
	 * inside the row is what moves, not the row: the reorder behavior reads the rows' positions to
	 * work out where a drag will drop, so they must stay where the layout puts them. The slide is
	 * a Web Animation of its own, so a later reorder that doesn't move this row can't cut it off
	 * halfway, and a reorder that does starts the next slide from wherever the card is.
	 */
	function slide(node: HTMLElement, { from, to }: { from: DOMRect; to: DOMRect }) {
		const item = node.firstElementChild as HTMLElement | null;
		const card = node.querySelector<HTMLElement>('.account-card');
		const moved = from.top - to.top;

		if (item?.hasAttribute('data-dragging')) {
			// The dragged card follows the pointer: shift its offset by what the layout just moved,
			// so it stays put until the reorder behavior updates the offset itself
			const y = parseFloat(item.style.getPropertyValue('--drag-y')) || 0;
			item.style.setProperty('--drag-y', `${y + moved}px`);
		} else if (card && !prefersReducedMotion.current) {
			const running = card.getAnimations().filter((animation) => animation.id === 'slide');
			const current = running.length
				? parseFloat(getComputedStyle(card).translate.split(' ')[1]) || 0
				: 0;
			running.forEach((animation) => animation.cancel());

			card.animate([{ translate: `0 ${moved + current}px` }, { translate: '0 0' }], {
				id: 'slide',
				duration: 220,
				easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)' // ease-out-cubic
			});
		}

		return { duration: 0 };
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
					<DialogTrigger>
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
					<SortableList value={order} {label} onValueChange={handleReorder}>
						{#snippet children(state)}
							{#each state.order.filter((id) => accountsById.has(id)) as id (id)}
								{@const account = accountsById.get(id)!}
								<div class="account-slot" animate:slide>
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
								</div>
							{/each}
						{/snippet}
					</SortableList>
					<DialogTrigger>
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
	SortableList {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	DialogTrigger {
		gap: 0.5rem;
		font-size: 1rem;
		font-weight: 600;
	}

	/* A slot waiting for another card */
	.accounts DialogTrigger {
		width: 100%;
		padding: 1rem;
		background: transparent;
		border: 1px dashed var(--accent);
		color: var(--accent);
		box-shadow: none;
		text-shadow: var(--text-glow);
	}

	.accounts DialogTrigger:hover {
		background: color-mix(in oklab, var(--accent) 10%, transparent);
		border-style: solid;
	}

	.empty-state DialogTrigger {
		display: inline-flex;
		margin-top: 1.5rem;
		padding: 0.75rem 1.25rem;
	}

	/* The drag handle */
	SortableList .drag-handle {
		flex-shrink: 0;
		margin-left: -0.5rem;
		padding: 0.375rem 0.125rem;
		background: transparent;
		border: none;
		box-shadow: none;
		color: var(--text-muted);
		cursor: grab;
	}

	SortableList .drag-handle:hover {
		color: var(--accent);
		box-shadow: none;
	}

	SortableList .drag-handle[aria-pressed='true'],
	SortableList .drag-handle:active {
		color: var(--accent);
		cursor: grabbing;
	}

	/* An item being dragged follows the pointer while the others slide out of its way (see
	   `slide`). When it's dropped, it eases from the pointer into its place */
	SortableList .account-item {
		position: relative;
		transition: translate 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	SortableList .account-item[data-dragging] {
		z-index: 1;
		translate: var(--drag-x, 0) var(--drag-y, 0);
		transition: none;
	}

	/* Lifted off the board while it's carried */
	SortableList .account-card {
		transition:
			scale 0.2s cubic-bezier(0.2, 0.8, 0.2, 1),
			border-color var(--transition-base),
			box-shadow var(--transition-base);
	}

	SortableList [data-dragging] .account-card {
		--glow-color: var(--accent);
		scale: 1.02;
		border-color: var(--accent);
		box-shadow: var(--glow), var(--shadow-lg);
	}

	/* Cards passing under the pointer mid-drag shouldn't light up as if hovered */
	SortableList:has([data-dragging]) .account-item:not([data-dragging]) .account-card {
		border-color: var(--border);
		box-shadow: none;
	}

	SortableList:has([data-dragging]) .account-card::after {
		display: none;
	}

	SortableList [data-moving] .account-card {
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
		SortableList .account-item,
		SortableList .account-card {
			transition: none;
		}
	}
</style>
