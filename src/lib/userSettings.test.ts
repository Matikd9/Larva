import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), queue: vi.fn() }));
vi.mock('$app/env', () => ({ browser: true }));
vi.mock('#lib/sync/manager', () => ({
	drainPendingMutations: vi.fn(),
	queueUserSettingsPatch: mocks.queue,
	refreshUserSettings: mocks.refresh
}));

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => void storage.set(key, value),
	removeItem: (key: string) => void storage.delete(key)
});

const { initUserSettings, refreshActiveUserSettings, userSettings } = await import('./userSettings.svelte');

describe('settings refresh on resume', () => {
	beforeEach(() => { storage.clear(); mocks.refresh.mockReset(); });

	it('does not replace saved settings with defaults while nothing is cached locally yet', async () => {
		// Sign-in is still loading: the server answer is pending, so nothing is cached locally.
		let finishLoad!: (row: unknown) => void;
		mocks.refresh.mockImplementationOnce(() => new Promise(resolve => { finishLoad = resolve; }));
		const loading = initUserSettings('owner', { theme: 'dark' }, 3);
		expect(userSettings.theme).toBe('dark');

		// The resume handler fires at the same time; it must not seed an empty copy.
		expect(await refreshActiveUserSettings()).toBeNull();
		expect(mocks.refresh).toHaveBeenCalledTimes(1);
		expect(userSettings.theme).toBe('dark');

		finishLoad({ userId: 'owner', settings: { theme: 'dark' }, revision: 3, updatedAt: 0 });
		await loading;
		expect(userSettings.theme).toBe('dark');
	});

	it('refreshes from the local copy once it exists', async () => {
		mocks.refresh.mockResolvedValue({ userId: 'owner', settings: { theme: 'dark', waterGoalMl: 1800 }, revision: 4, updatedAt: 0 });
		await initUserSettings('owner', { theme: 'dark' }, 4);
		await refreshActiveUserSettings();
		expect(mocks.refresh).toHaveBeenLastCalledWith('owner', expect.objectContaining({ settings: expect.objectContaining({ theme: 'dark' }) }));
		expect(userSettings.waterGoalMl).toBe(1800);
	});
});

describe('settings store', () => {
	beforeEach(() => { storage.clear(); mocks.refresh.mockReset(); mocks.queue.mockReset(); });

	it('fills defaults, upgrades retired Gemini models and saves only the field that changed', async () => {
		mocks.refresh.mockResolvedValue({ userId: 'owner', settings: { theme: 'dark', aiGeminiModel: 'gemini-2.0-flash', waterGoalMl: null }, revision: 1, updatedAt: 0 });
		await initUserSettings('owner', {}, 1);
		expect(userSettings.theme).toBe('dark');
		expect(userSettings.waterGoalMl).toBe(2000);
		expect(userSettings.aiGeminiModel).toBe('gemini-flash-lite-latest');

		userSettings.waterGoalMl = 2500;
		expect(userSettings.waterGoalMl).toBe(2500);
		await vi.waitFor(() => expect(mocks.queue).toHaveBeenCalledTimes(1));
		const [userId, patch, settings] = mocks.queue.mock.calls[0];
		expect([userId, patch]).toEqual(['owner', { waterGoalMl: 2500 }]);
		expect(settings).toMatchObject({ theme: 'dark', waterGoalMl: 2500, shortcuts: [] });
		expect(Object.keys(userSettings)).toContain('waterGoalMl');
	});
});
