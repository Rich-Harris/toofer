I'm pretty sold on it. I think the strongest argument in its favour is that **I stopped thinking about the fact that I was styling components** for most of the migration. It just felt like writing CSS.

There are a few things I'd want to think through before stabilising it, though.

### What works really well

The biggest win isn't actually getting rid of `:global` — it's getting rid of the need to invent names for things that already have names.

Before:

```svelte
<DialogClose class="close-btn" aria-label="Close">
	<X />
</DialogClose>

<style>
	.scanner :global(.close-btn:hover) {
		/* ... */
	}
</style>
```

After:

```svelte
<DialogClose aria-label="Close">
	<X />
</DialogClose>

<style>
	DialogClose:hover {
		/* ... */
	}
</style>
```

That's a pretty substantial improvement in the relationship between markup and styles. Particularly with headless UI libraries, where the component names are already an excellent vocabulary for describing the interface.

I also really like being able to mix components and elements in selector lists, as in `SettingsPanel.svelte`:

```css
.setting-label,
FieldLabel {
	font-weight: 500;
	color: var(--text-primary);
	/* ... */
}
```

And selector composition feels completely natural:

```css
.rename-input-group Input { ... }
.accounts DialogTrigger:hover { ... }
Button[type='submit'] { ... }
Button.otp-display.expiring .otp-value { ... }
```

I wouldn't change the syntax for any of that.

### Where the mental model breaks down

**1. Props versus attributes**

This was the biggest friction point for me.

```css
Button[type='submit'] { ... }   /* works */
SortableItem[data-dragging] { ... } /* doesn't */
```

The distinction is perfectly logical once you understand the implementation. But as an author, I'm thinking about the rendered element, particularly when the whole purpose of the library is to put state attributes on that element.

It's especially surprising that these two selectors operate on different things:

```css
Button:disabled { ... }  /* rendered element */
Button[disabled] { ... } /* component props */
```

I'd seriously consider whether there should be a way to explicitly target attributes of the rendered root. Something along the lines of:

```css
SortableItem:root([data-dragging]) { ... }
```

Not necessarily that syntax. But I think the use case is important enough to warrant first-class support, rather than requiring a selector on an ancestor component.

**2. Component selectors don't compose with other component selectors**

I just checked this against the installed compiler:

```css
SortableList SortableItem {
	color: red;
}
```

The compiler transforms `SortableList`, but leaves `SortableItem` as a literal CSS type selector, without a warning. The same happens with nesting.

I understand why — once you've crossed a component boundary, you're effectively writing unscoped CSS inside it. But in this case *both components are declared in the same template*. I'd expect that to work.

This is probably the thing I'd most want to fix. At minimum, I'd want a diagnostic rather than a silent failure.

**3. Adding CSS can change JavaScript behaviour**

The wrapper approach has an interesting consequence beyond the usual concerns about `>` selectors and invalid HTML.

In `OTPList.svelte`, we have this:

```ts
const item = node.firstElementChild as HTMLElement | null;

if (item?.hasAttribute('data-dragging')) {
	// ...
}
```

Where the markup is:

```svelte
<div class="account-slot" animate:slide>
	<SortableItem ...>
		<AccountCard ... />
	</SortableItem>
</div>
```

Adding a perfectly innocent-looking rule like:

```css
SortableItem {
	position: relative;
}
```

would cause `firstElementChild` to return a `svelte-css-wrapper` instead of the sortable item. Suddenly the drag animation logic is broken, and the only change was CSS.

That's a real example from this app, not a hypothetical pathological case. I don't necessarily think it's a dealbreaker, but it's the implementation tradeoff that concerns me most.

### One more thing: encapsulation

I initially wondered whether allowing arbitrary descendant selectors would be too permissive:

```css
PassphraseInput input {
	text-align: center;
}
```

Having used it, I quite like it. You're explicitly naming the component whose internals you're reaching into, which is arguably a better encapsulation story than:

```css
.export-auth-form :global(input) {
	text-align: center;
}
```

The former is actually *more* constrained, and communicates the dependency more clearly.

### Overall

I'd ship this experimentally as-is. The fact that we could eliminate every `:global` in a nontrivial app, remove a bunch of redundant classes and a wrapper element, and get pixel-identical results across eight screens is a strong endorsement.

My priorities before making it non-experimental would be:

1. Resolve the composition of multiple component selectors.
2. Figure out a good story for DOM state attributes versus component props.
3. Explore whether the wrapper's observable effect on the DOM can be reduced.
4. Make sure tooling understands component selectors — particularly rename, go-to-definition, autocomplete and unused selector diagnostics.

I think the fundamental design is right. **It makes styling a component feel like a natural extension of Svelte's existing scoped CSS, rather than a separate component styling API you have to learn.** That's the bit worth protecting.
