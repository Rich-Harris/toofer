import { VERCEL_ENV, SEED_DEMO_DATA } from '$app/env/public';
import type { Account } from './types';

/**
 * Whether this build comes with a demo vault, so preview deployments have something to
 * look at. Both values are inlined at build time, so production builds drop the demo code.
 */
export const DEMO = VERCEL_ENV === 'preview' || SEED_DEMO_DATA;

export const DEMO_VAULT_NAME = 'Demo vault';
export const DEMO_PASSPHRASE = 'demo';

/** Made-up accounts with randomly generated secrets — none of them belong to anything real */
export const DEMO_ACCOUNTS: Omit<Account, 'id'>[] = [
	{ issuer: 'GitHub', name: 'neo@metacortex.com', secret: 'IQ4PJVH6IHQWDONYV6ES2AD5EPLEQRZ7' },
	{
		issuer: 'Google',
		name: 'thomas.anderson@gmail.com',
		secret: 'V4YLBUOJBFA5TIBNR6C4MIGWCCPJGA7K'
	},
	{ issuer: 'Vercel', name: 'neo', secret: 'TZHCS4Y2QN6VIWYISNLM2OI45Q7SOSD2' },
	{ issuer: 'Ellingson Mineral', name: 'zero.cool', secret: 'YMAOV7A6D64VKBNEJNJTDCUFSLCXIKG2' },
	{
		issuer: 'Tessier-Ashpool',
		name: 'case@chiba.city',
		secret: 'KPO6MLDOGC4HURC46SDKVOMZLKHAHN25'
	},
	{ issuer: 'Cloudflare', name: 'trinity@zion.net', secret: 'NNBR6DVFVDXJ5BI4QIEX625O6MRFKQ6F' },
	{ issuer: 'npm', name: 'acid-burn', secret: 'C3OBLT5BFYCFFHX7SNKUH6RVTOTN6RL3' },
	{ issuer: 'Discord', name: 'morpheus#0001', secret: 'KVXQXX4HEJ5SHFAV6KQQIXNJE5UROAUC' },
	{
		issuer: 'Amazon Web Services',
		name: 'root@nebuchadnezzar',
		secret: 'VIZZ2DI6MX3ALBO33X3OYT3NOC4A2ZSE'
	}
];

/**
 * Creates the demo vault when this browser has no vaults yet, so a fresh preview shows a
 * populated app. Deleting every vault brings it back on the next visit.
 */
export async function seedDemoVault() {
	const { getVaultList, createVault } = await import('./storage');
	if (getVaultList().length > 0) return;

	const accounts = DEMO_ACCOUNTS.map((account) => ({ ...account, id: crypto.randomUUID() }));
	await createVault(DEMO_VAULT_NAME, accounts, DEMO_PASSPHRASE);
}
