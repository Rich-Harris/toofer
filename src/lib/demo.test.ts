import { describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS } from './demo';
import { generateTOTP } from './totp';

describe('demo accounts', () => {
	it('have unique, valid base32 secrets', () => {
		const secrets = DEMO_ACCOUNTS.map((account) => account.secret);
		expect(new Set(secrets).size).toBe(secrets.length);
		for (const secret of secrets) {
			expect(secret).toMatch(/^[A-Z2-7]{32}$/);
		}
	});

	it('generate six-digit codes', async () => {
		for (const account of DEMO_ACCOUNTS) {
			expect(await generateTOTP(account.secret)).toMatch(/^\d{6}$/);
		}
	});
});
