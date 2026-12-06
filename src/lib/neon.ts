const NEONS = ['--accent', '--accent-secondary', '--accent-tertiary', '--neon-green'];

/** A neon for an issuer's badge — always the same one for the same name */
export function issuerNeon(issuer: string) {
	let hash = 0;
	for (const char of issuer) hash = (hash * 31 + char.charCodeAt(0)) | 0;
	return `var(${NEONS[Math.abs(hash) % NEONS.length]})`;
}
