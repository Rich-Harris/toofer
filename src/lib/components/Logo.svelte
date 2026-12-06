<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';

	let { size = 32 }: { size?: number } = $props();
</script>

<img src={favicon} alt="" width={size} height={size} aria-hidden="true" />

<style>
	img {
		filter: drop-shadow(
			0 0 calc(6px * var(--glow-strength))
				color-mix(in oklab, var(--accent-tertiary) 70%, transparent)
		);
	}
</style>
