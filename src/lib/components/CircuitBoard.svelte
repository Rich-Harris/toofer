<!--
@component
A circuit board behind the whole app: traces, pads and chips, with pulses of light
running along some of the traces and pads that twinkle. Generated from a fixed seed,
so the server and the browser draw the same board. Purely decorative.
-->
<script lang="ts">
	const WIDTH = 1440;
	const HEIGHT = 1024;
	const GRID = 32;

	type Point = [number, number];
	type Trace = { d: string; start: Point; end: Point; length: number };

	// mulberry32 — small, fast and deterministic
	function random_from(seed: number) {
		return () => {
			seed |= 0;
			seed = (seed + 0x6d2b79f5) | 0;
			let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	const random = random_from(0x70f3e5);
	const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
	const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];

	// The eight compass directions, clockwise from east
	const DIRECTIONS: Point[] = [
		[1, 0],
		[1, 1],
		[0, 1],
		[-1, 1],
		[-1, 0],
		[-1, -1],
		[0, -1],
		[1, -1]
	];

	/** A trace runs mostly straight, jogging 45° at a time, like a real PCB */
	function trace(): Trace {
		let point: Point = [int(0, WIDTH / GRID) * GRID, int(0, HEIGHT / GRID) * GRID];
		let direction = pick([0, 2, 4, 6]);
		const start = point;
		const points = [point];
		let length = 0;

		for (let i = int(2, 6); i > 0; i -= 1) {
			const [dx, dy] = DIRECTIONS[direction];
			const steps = direction % 2 === 0 ? int(2, 7) : int(1, 2);
			point = [point[0] + dx * steps * GRID, point[1] + dy * steps * GRID];
			points.push(point);
			length += steps * (direction % 2 === 0 ? 1 : Math.SQRT2);
			direction = (direction + pick([1, 7]) + 8) % 8;
		}

		return {
			d: 'M' + points.map(([x, y]) => `${x} ${y}`).join('L'),
			start,
			end: point,
			length
		};
	}

	const traces = Array.from({ length: 56 }, trace);

	const chips = Array.from({ length: 5 }, () => {
		const width = int(3, 5) * GRID;
		const height = int(2, 3) * GRID;
		const x = int(1, WIDTH / GRID - 6) * GRID;
		const y = int(1, HEIGHT / GRID - 4) * GRID;
		const pins = Array.from({ length: width / 16 - 1 }, (_, i) => x + 16 * (i + 1));
		return { x, y, width, height, pins };
	});

	// A few of the longer traces carry slow pulses, staggered so they rarely coincide
	const pulses = traces
		.filter((t) => t.length > 6)
		.slice(0, 10)
		.map((t) => ({
			d: t.d,
			duration: (10 + random() * 10).toFixed(2),
			delay: (-random() * 20).toFixed(2)
		}));

	const pads = traces.flatMap((t) => [t.start, t.end]);
	const twinkles = pads
		.filter(() => random() < 0.15)
		.map(([x, y]) => ({
			x,
			y,
			duration: (6 + random() * 8).toFixed(2),
			delay: (-random() * 14).toFixed(2)
		}));
</script>

<svg
	class="circuit-board"
	viewBox="0 0 {WIDTH} {HEIGHT}"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<g class="traces">
		{#each traces as t, i (i)}
			<path d={t.d} />
		{/each}
	</g>

	<g class="chips">
		{#each chips as chip, i (i)}
			{#each chip.pins as x (x)}
				<line x1={x} y1={chip.y - 8} x2={x} y2={chip.y + chip.height + 8} />
			{/each}
			<rect x={chip.x} y={chip.y} width={chip.width} height={chip.height} rx="3" />
			<circle cx={chip.x + 10} cy={chip.y + 10} r="3" />
		{/each}
	</g>

	<g class="pads">
		{#each pads as [x, y], i (i)}
			<circle cx={x} cy={y} r="3.5" />
		{/each}
	</g>

	<g class="pulses">
		{#each pulses as pulse, i (i)}
			<g style="--duration: {pulse.duration}s; --delay: {pulse.delay}s">
				<path d={pulse.d} pathLength="1" class="halo" />
				<path d={pulse.d} pathLength="1" class="core" />
			</g>
		{/each}
	</g>

	<g class="twinkles">
		{#each twinkles as twinkle, i (i)}
			<circle
				cx={twinkle.x}
				cy={twinkle.y}
				r="3.5"
				style="--duration: {twinkle.duration}s; --delay: {twinkle.delay}s"
			/>
		{/each}
	</g>
</svg>

<style>
	.circuit-board {
		position: fixed;
		inset: 0;
		z-index: -1;
		width: 100%;
		height: 100%;
		pointer-events: none;
		/* Busy at the edges, calm behind the content */
		mask-image: radial-gradient(ellipse 60% 70% at 50% 45%, rgb(0 0 0 / 0.08), black 95%);
	}

	path,
	line {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.traces path,
	.chips line {
		stroke: var(--circuit-trace);
		stroke-width: 2;
	}

	.chips rect {
		fill: color-mix(in oklab, var(--bg) 80%, transparent);
		stroke: var(--circuit-pad);
		stroke-width: 1.5;
	}

	.chips circle,
	.pads circle {
		fill: var(--bg);
		stroke: var(--circuit-pad);
		stroke-width: 1.5;
	}

	.pulses path {
		stroke: var(--accent);
		stroke-dasharray: 0.04 1;
		animation: pulse var(--duration) linear var(--delay) infinite;
	}

	.pulses .halo {
		stroke-width: 6;
		opacity: calc(0.12 * var(--glow-strength));
	}

	.pulses .core {
		stroke-width: 1.5;
		opacity: 0.55;
	}

	.twinkles circle {
		fill: var(--accent);
		opacity: 0;
		animation: twinkle var(--duration) ease-in-out var(--delay) infinite;
	}

	@keyframes pulse {
		from {
			stroke-dashoffset: 0.04;
		}
		to {
			stroke-dashoffset: -1;
		}
	}

	@keyframes twinkle {
		0%,
		60%,
		100% {
			opacity: 0;
		}
		80% {
			opacity: 0.45;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pulses,
		.twinkles {
			display: none;
		}
	}
</style>
