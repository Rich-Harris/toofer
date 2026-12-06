import {
	createChange,
	createReorder,
	definePrimitive,
	type ChangeDetails,
	type ReorderDraft,
	type ReorderReason
} from '@ui-sdk/core';
import { createParts } from '@ui-sdk/svelte/primitive';

type SortableListOptions = {
	/** The order, as item keys */
	value?: string[];
	onValueChange?: (value: string[], details: ChangeDetails<ReorderReason>) => void;
	/** What screen readers call an item, for the handle's name and move announcements */
	label?: (key: string) => string | undefined;
};

type SortableListState = {
	value: string[];
	moving: ReorderDraft | null;
};

/**
 * A list whose items are reordered by dragging a handle (mouse, touch or pen), or by
 * focusing the handle, pressing Space or Enter, and moving the item with the arrow keys.
 * Items keep their own controls, which is why the handle — not the item — takes the
 * press and the keys.
 */
const sortableList = definePrimitive({
	name: 'sortable-list',
	options: { value: 'value', onValueChange: 'callback', label: 'value' },
	controlled: ['value'],
	state: (options: SortableListOptions): SortableListState => ({
		value: options.value ?? [],
		moving: null
	}),
	sync: (options) => (options.value === undefined ? {} : { value: options.value }),
	api: (context) => {
		const change = createChange(context);

		return {
			reorder: createReorder(context, {
				slot: 'item',
				key: 'value',
				draft: 'moving',
				set: (value, details) => change('value', value, details),
				label: (key) => context.options().label?.(key)
			}),
			label: (key: string) => context.options().label?.(key) ?? key
		};
	},
	slots: (slot) => ({
		root: slot<{}, { order: string[] }>({
			role: 'list',
			state: (state, { api }) => ({ order: api.reorder.order(state) }),
			attrs: () => ({ 'aria-roledescription': 'sortable list' })
		}),
		item: slot<{ value: string }, { moving: boolean; dragging: boolean }>({
			props: { value: 'key' },
			role: 'listitem',
			state: (state, { api, key }) => ({
				moving: api.reorder.moving(state, key),
				dragging: api.reorder.dragging(state, key)
			}),
			attrs: (state, { api, key }) => ({
				'data-moving': api.reorder.moving(state, key) ? '' : undefined,
				'data-dragging': api.reorder.dragging(state, key) ? '' : undefined
			}),
			bind: (el, part) => part.api.reorder.bind(el, part)
		}),
		handle: slot<{ value: string }>({
			props: { value: { kind: 'key', from: 'item' } },
			attrs: (state, { api, key }) => ({
				type: 'button',
				'aria-label': `Reorder ${api.label(key)}`,
				'aria-pressed': String(api.reorder.moving(state, key)),
				style: 'touch-action: none'
			}),
			on: {
				keydown: (event, { api, key }) => {
					api.reorder.keydown(event as KeyboardEvent, key);
				},
				pointerdown: (event, { api, key }) => api.reorder.pointerdown(event as PointerEvent, key)
			}
		})
	})
});

const {
	Root: SortableList,
	Item: SortableItem,
	Handle: SortableHandle
} = createParts(sortableList, {
	root: 'div',
	item: 'div',
	handle: 'button'
});

export { sortableList, SortableList, SortableItem, SortableHandle };
