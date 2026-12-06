import { defineEnvVars } from '@sveltejs/kit/env';

/** Treats an unset or empty variable as false, anything else as true */
const flag = (value: string | undefined) => !!value;

export const variables = defineEnvVars({
	/**
	 * Set by Vercel at build time: 'production', 'preview' or 'development'. Static, so
	 * code that only runs on previews (like the demo vault) is dropped from other builds
	 */
	VERCEL_ENV: {
		public: true,
		static: true,
		schema: (value) => value ?? ''
	},
	/** Seeds the demo vault outside of Vercel previews, e.g. `SEED_DEMO_DATA=1 pnpm dev` */
	SEED_DEMO_DATA: {
		public: true,
		static: true,
		schema: flag
	}
});
