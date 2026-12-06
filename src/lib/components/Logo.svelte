<script lang="ts">
	/** The Toofer mark (see artwork/neon/mark.svg), drawn in the theme's accent color */
	let { size = 32 }: { size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
	<path
		d="M7 11.5V8.5L11 4.5H21L25 8.5V12.5L11.4 21"
		stroke="currentColor"
		stroke-width="3"
		stroke-linejoin="bevel"
	/>
	<circle cx="7" cy="13" r="2.25" stroke="currentColor" stroke-width="1.75" />
	<path
		fill="currentColor"
		fill-rule="evenodd"
		d="M9.5 19.5H26V26.5L23 29.5H6V23Z M15 27.6L15.536 24.6A1.7 1.7 0 1 1 17.464 24.6L18 27.6Z"
	/>
</svg>

<style>
	svg {
		flex-shrink: 0;
		color: var(--accent);
		filter: drop-shadow(
				0 0 calc(3px * var(--glow-strength)) color-mix(in oklab, var(--accent) 80%, transparent)
			)
			drop-shadow(
				0 0 calc(10px * var(--glow-strength)) color-mix(in oklab, var(--accent) 40%, transparent)
			);
	}
</style>
