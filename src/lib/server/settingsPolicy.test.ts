import { describe, expect, it } from 'vitest';
import { enforceSettingsPolicy, isMaskedApiKey, migrateLegacyAiKey, redactApiKeys } from './settingsPolicy';

describe('settings policy', () => {
	it('masks API keys on the way out and ignores the mask on the way back', () => {
		const out = redactApiKeys({ aiGeminiApiKey: 'AIzaSy-secret-1234', lang: 'en' });
		expect(out).toEqual({ aiGeminiApiKey: '••••••••1234', lang: 'en' });
		expect(isMaskedApiKey(out.aiGeminiApiKey)).toBe(true);

		const patch: Record<string, unknown> = { aiGeminiApiKey: out.aiGeminiApiKey, aiGeminiModel: 'gemini-flash-latest', aiOpenaiApiKey: 'sk-new', unknownKey: 1 };
		expect(enforceSettingsPolicy(patch)).toBeNull();
		expect(patch).toEqual({ aiGeminiModel: 'gemini-flash-latest' });
		expect(redactApiKeys({ aiOpenaiApiKey: 'sk-old-9876' })).toEqual({ aiOpenaiApiKey: '••••••••9876' });
	});

	it('rejects values of the wrong type', () => {
		expect(enforceSettingsPolicy({ waterGoalMl: '2000' })).toMatch(/waterGoalMl/);
		expect(enforceSettingsPolicy({ shortcuts: {} })).toMatch(/shortcuts/);
		expect(enforceSettingsPolicy({ waterGoalMl: 2500, theme: 'dark', caffeineCustomAmounts: { espresso: 40 } })).toBeNull();
	});
});

describe('migrateLegacyAiKey', () => {
	it('moves the old shared key to the chosen provider when that key is empty', () => {
		expect(migrateLegacyAiKey({ aiNutritionApiKey: 'old', aiNutritionProvider: 'openai', lang: 'de' })).toEqual({ aiNutritionProvider: 'openai', aiOpenaiApiKey: 'old', lang: 'de' });
		expect(migrateLegacyAiKey({ aiNutritionApiKey: 'old' })).toEqual({ aiGeminiApiKey: 'old' });
	});
	it('keeps an existing provider key and drops the old one', () => {
		expect(migrateLegacyAiKey({ aiNutritionApiKey: 'old', aiGeminiApiKey: 'new' })).toEqual({ aiGeminiApiKey: 'new' });
		expect(migrateLegacyAiKey({ aiNutritionApiKey: '' })).toEqual({});
	});
	it('leaves settings without the old key untouched', () => {
		expect(migrateLegacyAiKey({ lang: 'en' })).toBeNull();
	});
});
