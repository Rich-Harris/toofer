<script lang="ts">
	/** The Toofer mark (see artwork/neon/mark.svg), drawn in the theme's accent color */
	let { size = 32 }: { size?: number } = $props();

	// Unique per instance, so two logos on a page don't share clip paths
	const id = $props.id();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 32 32"
	fill="none"
	stroke="currentColor"
	stroke-width="2.75"
	stroke-linejoin="bevel"
	aria-hidden="true"
>
	<defs>
		<!-- Both cuts run parallel to the 2's diagonal -->
		<clipPath id="{id}-left-cut"><path d="M0 0H32V3.61L0 25.5Z" /></clipPath>
		<clipPath id="{id}-right-cut"><path d="M0 36.29L32 14.39V32H0Z" /></clipPath>
	</defs>
	<path d="M7 9.5V8.5L11 4.5H21L25 8.5V12L6 25V28.5H26V24" />
	<path d="M26 25V12" clip-path="url(#{id}-right-cut)" />
	<path d="M6 26V15.5L7.5 14H22" clip-path="url(#{id}-left-cut)" />
	<path
		fill="currentColor"
		stroke="none"
		d="M16.6 26L17.15 23.6A1.55 1.55 0 1 1 18.45 23.6L19 26Z"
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
