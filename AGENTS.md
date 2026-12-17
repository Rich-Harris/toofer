# Agent notes

## ui-sdk

The UI is built with [ui-sdk](https://ui-sdk.dev) (`@ui-sdk/svelte` and `@ui-sdk/core`). Before using it, follow the ui-sdk skill if it's installed, and read `node_modules/@ui-sdk/svelte/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/svelte/docs/core.md` by heading, and read `rendering.md` next to it.

- Components are unstyled. Shared styles live in `src/lib/styles/global.css` (under "ui-sdk Parts"), keyed on each part's `data-slot` and state attributes.
- With `experimental.scopedComponentStyles`, target parts directly (`Button`, `Button.secondary`, `DialogTitle`). Attribute selectors on a component match props. Use `>` for state on its rendered roots (`Button > :hover`, `SortableItem > [data-dragging] AccountCard`).
- `src/lib/components/sortable-list.ts` is a custom primitive built on `createReorder`; `settings-disclosure.ts` renders the core `collapsible` primitive without a root element.
