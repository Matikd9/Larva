import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock('$app/env', () => ({ browser: true }));
vi.mock('#lib/sync/manager', () => ({
	drainPendingMutations: vi.fn(),
	queueUserSettingsPatch: vi.fn(),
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
