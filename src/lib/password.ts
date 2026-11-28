export const PASSWORD_HINT = 'Min. 8 characters, 1 uppercase letter, 1 number';

export type PasswordRule = 'too_short' | 'missing_uppercase' | 'missing_number';

export function validatePasswordRule(password: string): PasswordRule | null {
	password = password.trim();
	if (password.length < 8) return 'too_short';
	if (!/[A-Z]/.test(password)) return 'missing_uppercase';
	if (!/[0-9]/.test(password)) return 'missing_number';
	return null;
}

export function validatePassword(password: string): string | null {
	const rule = validatePasswordRule(password);
	if (rule === 'too_short') return 'Password too short (min. 8 characters)';
	if (rule === 'missing_uppercase') return 'Password needs at least one uppercase letter';
	if (rule === 'missing_number') return 'Password needs at least one number';
	return null;
}
