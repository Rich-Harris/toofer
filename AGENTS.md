# Agent notes

## ui-sdk

The UI is built with [ui-sdk](https://ui-sdk.dev) (`@ui-sdk/svelte` and `@ui-sdk/core`). Before using it, follow the ui-sdk skill if it's installed, and read `node_modules/@ui-sdk/svelte/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/svelte/docs/core.md` by heading, and read `rendering.md` next to it.

- Components are unstyled. Shared styles live in `src/lib/styles/global.css` (under "ui-sdk Parts"), keyed on each part's `data-slot` and state attributes.
- Svelte's scoped styles don't reach elements rendered by ui-sdk components, so style a class you pass to a part with `:global(...)` under a local ancestor.
- `src/lib/components/sortable-list.ts` is a custom primitive built on `createReorder`; `settings-disclosure.ts` renders the core `collapsible` primitive without a root element.
