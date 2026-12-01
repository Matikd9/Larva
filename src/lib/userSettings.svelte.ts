import { normalizeShortcuts, MAX_SHORTCUTS } from '#lib/shortcutActions';
import { browser } from '$app/env';
import type { UserSettings, Shortcut } from '#lib/userSettingsTypes';
export type { UserSettings, Shortcut } from '#lib/userSettingsTypes';
import { drainPendingMutations, queueUserSettingsPatch, refreshUserSettings } from '#lib/sync/manager';
import type { UserSettingsPatch } from '#lib/userSettingsSync';

const CACHE_KEY = 'groly_settings';
const CACHE_OWNER_KEY = 'groly_settings_owner';

function scopedCacheKey(userId: string) {
	return `${CACHE_KEY}:${userId}`;
}

function parseCache(raw: string | null): UserSettings | null {
	if (!raw) return null;
	try { return JSON.parse(raw); } catch { return null; }
}

function loadCache(userId?: string | null): UserSettings {
	if (!browser) return {};
	try {
		if (userId) {
			const scoped = parseCache(localStorage.getItem(scopedCacheKey(userId)));
			if (scoped) return scoped;
			const legacyOwner = localStorage.getItem(CACHE_OWNER_KEY);
			const legacy = !legacyOwner || legacyOwner === userId
				? parseCache(localStorage.getItem(CACHE_KEY))
				: null;
			if (legacy) {
				localStorage.setItem(CACHE_OWNER_KEY, userId);
				localStorage.setItem(scopedCacheKey(userId), JSON.stringify(legacy));
				return legacy;
			}
			return {};
		}
		const raw = localStorage.getItem(CACHE_KEY);
		if (!raw) return {};
		return JSON.parse(raw);
	} catch { return {}; }
}

function saveCache(s: UserSettings, userId: string | null = activeSettingsUserId) {
	if (!browser) return;
	if (userId) {
		localStorage.setItem(scopedCacheKey(userId), JSON.stringify(s));
		localStorage.setItem(CACHE_OWNER_KEY, userId);
	}
	// Keep the legacy key current during the service-worker rollout. New code only
	// reads it for its recorded owner, so a later account cannot inherit it.
	localStorage.setItem(CACHE_KEY, JSON.stringify(s));
}

// --- Reactive state ---
// The user ID is only known from the root layout. Start from defaults to avoid showing
// another account's legacy cache for even a frame; initUserSettings applies the
// correct scoped cache synchronously before its first network await.
type SettingValues = Required<Omit<UserSettings, 'shortcuts'>>;
const DEFAULTS: SettingValues = {
	timeZone: '', theme: 'system', colorScheme: 'crimson', showRecipes: true, supplementSortOrder: 'az',
	waterTrackerEnabled: true, waterGoalMl: 2000, waterPresets: [100, 200],
	caffeineTrackerEnabled: true, caffeineLimitMg: 400, caffeineHiddenDrinks: [], caffeineCustomAmounts: {},
	meditationTrackerEnabled: true, meditationDailyGoalMinutes: 15, meditationDefaultDurationMinutes: 10, meditationPrepSeconds: 20,
	meditationStartSound: 'zen-tone-mid.mp3', meditationEndSound: 'auk-zen-gong.mp3', meditationVolume: 70,
	moodTrackerEnabled: true, moodWeeklyReviewEnabled: true, dismissedMoodWeeklyReviewWeek: '',
	nutritionMealSubdivisionsEnabled: true, nutritionProductScoreEnabled: true, aiGeminiApiKey: '', aiGeminiModel: 'gemini-flash-lite-latest',
	hiddenMoodTags: [], greetingEnabled: true, wakeLockRecipes: true, wakeLockMeditation: true
};
const SETTING_KEYS = Object.keys(DEFAULTS) as (keyof SettingValues)[];
const RETIRED_GEMINI_MODELS = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-2.5-flash-lite'];

/** Saved settings over the defaults: missing or null values fall back, retired Gemini models are upgraded. */
function resolveSettings(settings: UserSettings): SettingValues & { shortcuts: Shortcut[] } {
	const values = structuredClone(DEFAULTS) as Record<string, unknown>;
	for (const key of SETTING_KEYS) if (settings[key] != null) values[key] = settings[key];
	if (!values.aiGeminiModel || RETIRED_GEMINI_MODELS.includes(values.aiGeminiModel as string)) values.aiGeminiModel = DEFAULTS.aiGeminiModel;
	return { ...(values as SettingValues), shortcuts: normalizeShortcuts(settings.shortcuts) };
}

let state = $state(resolveSettings({}));

let _saveTimer: ReturnType<typeof setTimeout> | null = null;
let _persistPromise: Promise<void> = Promise.resolve();
let activeSettingsUserId: string | null = null;

function currentSettings(): UserSettings {
	return $state.snapshot(state) as UserSettings;
}

function scheduleSave(patch: UserSettingsPatch) {
	const settings = currentSettings();
	const userId = activeSettingsUserId;
	saveCache(settings, userId);
	if (userId) {
		_persistPromise = _persistPromise
			.catch(() => {})
			.then(() => queueUserSettingsPatch(userId, patch, settings));
	}
	if (_saveTimer) clearTimeout(_saveTimer);
	_saveTimer = setTimeout(async () => {
		await _persistPromise.catch(() => {});
		if (activeSettingsUserId === userId) void drainPendingMutations();
	}, 500);
}

// For UI actions whose persistence must survive an immediate suspend: wait until
// the durable mutation exists, then attempt the server sync right away.
export async function flushUserSettings(): Promise<void> {
	const userId = activeSettingsUserId;
	await _persistPromise.catch(() => {});
	if (userId && activeSettingsUserId === userId) await drainPendingMutations();
}

const store = {
	get shortcuts() { return state.shortcuts; },
	addShortcut(s: Shortcut) {
		if (state.shortcuts.length >= MAX_SHORTCUTS) return;
		state.shortcuts = normalizeShortcuts([...state.shortcuts, s]);
		scheduleSave({ shortcuts: state.shortcuts });
	},
	updateShortcut(id: string, changes: Partial<Omit<Shortcut, 'id'>>) {
		state.shortcuts = normalizeShortcuts(state.shortcuts.map(s => s.id === id ? { ...s, ...changes } : s));
		scheduleSave({ shortcuts: state.shortcuts });
	},
	removeShortcut(id: string) {
		state.shortcuts = state.shortcuts.filter(s => s.id !== id);
		scheduleSave({ shortcuts: state.shortcuts });
	}
};
// Every other setting: reading is reactive, assigning saves exactly that field.
for (const key of SETTING_KEYS) {
	Object.defineProperty(store, key, {
		enumerable: true,
		get: () => state[key],
		set: (value: never) => { state[key] = value; scheduleSave({ [key]: value }); }
	});
}
export const userSettings = store as typeof store & SettingValues;

function applySettings(settings: UserSettings) {
	state = resolveSettings(settings);
}

export async function initUserSettings(
	userId: string | null,
	serverSettings: UserSettings = {},
	settingsRevision = 0
): Promise<UserSettings | null> {
	if (!browser) return null;
	activeSettingsUserId = userId;
	if (!userId) {
		applySettings({});
		return null;
	}

	const cached = loadCache(userId);
	applySettings(Object.keys(cached).length > 0 ? cached : serverSettings);
	const row = await refreshUserSettings(userId, {
		settings: serverSettings,
		settingsRevision
	});
	if (activeSettingsUserId !== userId) return null;
	const effective = row.settings as UserSettings;
	applySettings(effective);
	saveCache(currentSettings(), userId);
	return effective;
}

export async function refreshActiveUserSettings(): Promise<UserSettings | null> {
	const userId = activeSettingsUserId;
	if (!browser || !userId) return null;
	await _persistPromise.catch(() => {});
	if (activeSettingsUserId !== userId) return null;
	const cached = loadCache(userId);
	// Nothing saved locally yet (right after sign-in): initUserSettings is still loading them.
	if (Object.keys(cached).length === 0) return null;
	const row = await refreshUserSettings(userId, {
		settings: cached,
		settingsRevision: 0
	});
	if (activeSettingsUserId !== userId) return null;
	const effective = row.settings as UserSettings;
	applySettings(effective);
	saveCache(currentSettings(), userId);
	return effective;
}
