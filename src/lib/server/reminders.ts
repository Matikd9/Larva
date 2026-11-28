import { db } from '#lib/db';
import {
	appMeta,
	supplements,
	supplementLogs,
	supplementReminderSchedules,
	users,
	waterReminderSchedules,
	waterLogs,
	meditationReminderSchedules,
	meditationLogs,
	moodReminderSchedules,
	moodLogs
} from '#lib/db/schema';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { sendPushToUser } from './pushNotifications';
import { matchSupplementReminderLogs } from '#lib/supplementReminderMatching';
import { getZonedDateTimeParts, timeZoneFromSettings, zonedDateTimeToTimestamp } from '#lib/timeZones';
import { LOW_STOCK_DAYS, stockDaysLeft } from '#lib/supplementStock';

async function checkSupplementReminders(now: Date) {

	// Load all active schedules with supplement name, userId and user language
	const activeSchedules = db
		.select({
			id: supplementReminderSchedules.id,
			supplementId: supplements.id,
			days: supplementReminderSchedules.days,
			time: supplementReminderSchedules.time,
			supplementName: supplements.name,
			userId: supplements.userId,
			userSettings: users.settings
		})
		.from(supplementReminderSchedules)
		.innerJoin(supplements, eq(supplementReminderSchedules.supplementId, supplements.id))
		.innerJoin(users, eq(supplements.userId, users.id))
		.where(and(
			eq(supplementReminderSchedules.active, true),
			eq(supplements.active, true)
		))
		.all();

	const schedulesByUser = new Map<string, typeof activeSchedules>();
	for (const schedule of activeSchedules) {
		const list = schedulesByUser.get(schedule.userId) ?? [];
		list.push(schedule);
		schedulesByUser.set(schedule.userId, list);
	}

	await Promise.allSettled(Array.from(schedulesByUser.entries()).map(async ([userId, schedules]) => {
		const timeZone = timeZoneFromSettings(schedules[0]?.userSettings);
		const localNow = getZonedDateTimeParts(now, timeZone);
		const todaySchedules = schedules.filter(schedule => {
			try {
				const days: number[] = JSON.parse(schedule.days);
				return days.includes(localNow.weekday);
			} catch {
				return false;
			}
		});
		const dueSchedules = todaySchedules.filter(schedule => schedule.time === localNow.time);
		if (dueSchedules.length === 0) return;

		const todayStart = zonedDateTimeToTimestamp(localNow.dateKey, '00:00', timeZone);
		const logs = db
			.select({ supplementId: supplementLogs.supplementId, loggedAt: supplementLogs.loggedAt })
			.from(supplementLogs)
			.where(and(
				eq(supplementLogs.userId, userId),
				gte(supplementLogs.loggedAt, todayStart),
				lte(supplementLogs.loggedAt, now.getTime())
			))
			.all();
		const matched = matchSupplementReminderLogs(
			todaySchedules.map(schedule => ({
				id: schedule.id,
				supplementId: schedule.supplementId,
				scheduledAt: zonedDateTimeToTimestamp(localNow.dateKey, schedule.time, timeZone)
			})),
			logs,
			now.getTime()
		);
		const names = new Set(
			dueSchedules
				.filter(schedule => !matched.has(schedule.id))
				.map(schedule => schedule.supplementName)
		);
		if (names.size === 0) return;

		const list = Array.from(names);
		const nameList = list.length === 1
			? list[0]
			: `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`;
		const title = 'Supplement Reminder';
		const body = `Time to take: ${nameList}`;
		return sendPushToUser(userId, { title, body, url: '/?action=log-supplement', tag: 'supplement-reminder' });
	}));
}

async function checkWaterReminders(now: Date) {

	const activeSchedules = db
		.select({
			days: waterReminderSchedules.days,
			startTime: waterReminderSchedules.startTime,
			endTime: waterReminderSchedules.endTime,
			intervalMinutes: waterReminderSchedules.intervalMinutes,
			userId: waterReminderSchedules.userId,
			userSettings: users.settings
		})
		.from(waterReminderSchedules)
		.innerJoin(users, eq(waterReminderSchedules.userId, users.id))
		.where(eq(waterReminderSchedules.active, true))
		.all();

	// Collect users whose schedule fires right now
	const usersToNotify = new Map<string, { intervalMinutes: number; settings: Record<string, unknown>; todayStart: number }>();

	for (const s of activeSchedules) {
		try {
			const timeZone = timeZoneFromSettings(s.userSettings);
			const localNow = getZonedDateTimeParts(now, timeZone);
			const days: number[] = JSON.parse(s.days);
			if (!days.includes(localNow.weekday)) continue;

			const settings = s.userSettings ? JSON.parse(s.userSettings) : {};
			if (!settings?.waterTrackerEnabled) continue;

			const currentTotalMinutes = localNow.hour * 60 + localNow.minute;

			const [startH, startM] = s.startTime.split(':').map(Number);
			const [endH, endM] = s.endTime.split(':').map(Number);
			const startTotal = startH * 60 + startM;
			const endTotal = endH * 60 + endM;

			if (currentTotalMinutes < startTotal || currentTotalMinutes > endTotal) continue;

			// Only fire at exact interval slots (elapsed since window start)
			const elapsed = currentTotalMinutes - startTotal;
			if (elapsed % s.intervalMinutes !== 0) continue;

			// Keep the shortest interval if a user has multiple matching schedules
			const existing = usersToNotify.get(s.userId);
			if (!existing || s.intervalMinutes < existing.intervalMinutes) {
				usersToNotify.set(s.userId, {
					intervalMinutes: s.intervalMinutes,
					settings,
					todayStart: zonedDateTimeToTimestamp(localNow.dateKey, '00:00', timeZone)
				});
			}
		} catch { /* skip invalid schedule */ }
	}

	if (usersToNotify.size === 0) return;

	await Promise.allSettled(
		Array.from(usersToNotify.entries()).map(async ([userId, { intervalMinutes, settings, todayStart }]) => {
			const goalMl: number = (settings?.waterGoalMl as number) ?? 2000;

			// Skip if daily goal already reached
			const totalRow = db
				.select({ total: sql<number>`COALESCE(SUM(amount_ml), 0)` })
				.from(waterLogs)
				.where(and(eq(waterLogs.userId, userId), gte(waterLogs.loggedAt, todayStart)))
				.get();
			if ((totalRow?.total ?? 0) >= goalMl) return;

			// Skip if logged within the last interval
			const intervalMs = intervalMinutes * 60 * 1000;
			const recentLog = db
				.select({ id: waterLogs.id })
				.from(waterLogs)
				.where(and(eq(waterLogs.userId, userId), gte(waterLogs.loggedAt, Date.now() - intervalMs)))
				.get();
			if (recentLog) return;

			const title = 'Hydration Tracker';
			const body = 'Time for a glass of water (250 ml)';
			return sendPushToUser(userId, { title, body, url: '/?action=log-water', tag: 'water-reminder' });
		})
	);
}

async function checkMeditationReminders(now: Date) {

	const activeSchedules = db
		.select({
			time: meditationReminderSchedules.time,
			days: meditationReminderSchedules.days,
			onlyIfNotMeditated: meditationReminderSchedules.onlyIfNotMeditated,
			userId: meditationReminderSchedules.userId,
			userSettings: users.settings
		})
		.from(meditationReminderSchedules)
		.innerJoin(users, eq(meditationReminderSchedules.userId, users.id))
		.where(eq(meditationReminderSchedules.active, true))
		.all();

	await Promise.allSettled(
		activeSchedules.map(async (s) => {
			try {
				const timeZone = timeZoneFromSettings(s.userSettings);
				const localNow = getZonedDateTimeParts(now, timeZone);
				if (s.time !== localNow.time) return;
				const days: number[] = JSON.parse(s.days);
				if (!days.includes(localNow.weekday)) return;
				const settings = s.userSettings ? JSON.parse(s.userSettings) : {};
				if (!settings?.meditationTrackerEnabled) return;

				if (s.onlyIfNotMeditated) {
					const todayStart = zonedDateTimeToTimestamp(localNow.dateKey, '00:00', timeZone);
					const existing = db
						.select({ id: meditationLogs.id })
						.from(meditationLogs)
						.where(and(eq(meditationLogs.userId, s.userId), gte(meditationLogs.loggedAt, todayStart)))
						.get();
					if (existing) return;
				}

				const title = 'Meditation';
				const body = 'Time for your daily meditation';
				return sendPushToUser(s.userId, { title, body, url: '/?action=log-meditation', tag: 'meditation-reminder' });
			} catch { /* skip invalid */ }
		})
	);
}

async function checkMoodReminders(now: Date) {

	const activeSchedules = db
		.select({
			id: moodReminderSchedules.id,
			time: moodReminderSchedules.time,
			days: moodReminderSchedules.days,
			onlyIfNotRated: moodReminderSchedules.onlyIfNotRated,
			userId: moodReminderSchedules.userId,
			userSettings: users.settings
		})
		.from(moodReminderSchedules)
		.innerJoin(users, eq(moodReminderSchedules.userId, users.id))
		.where(eq(moodReminderSchedules.active, true))
		.all();

	await Promise.allSettled(
		activeSchedules.map(async (s) => {
			try {
				const localNow = getZonedDateTimeParts(now, timeZoneFromSettings(s.userSettings));
				const todayStr = localNow.dateKey;
				if (s.time !== localNow.time) return;
				const days: number[] = JSON.parse(s.days);
				if (!days.includes(localNow.weekday)) return;
				const settings = s.userSettings ? JSON.parse(s.userSettings) : {};
				if (!settings?.moodTrackerEnabled) return;

				if (s.onlyIfNotRated) {
					const existing = db
						.select({ id: moodLogs.id })
						.from(moodLogs)
						.where(and(eq(moodLogs.userId, s.userId), eq(moodLogs.date, todayStr)))
						.get();
					if (existing) return;
				}

				const title = 'How was your day?';
				const body = 'Rate your day in Groly';
				return sendPushToUser(s.userId, { title, body, url: '/?action=log-mood', tag: 'mood-reminder' });
			} catch { /* skip invalid */ }
		})
	);
}

const STOCK_ALERT_TIME = '09:00';
const STOCK_ALERT_COOLDOWN_MS = 3 * 24 * 60 * 60_000;

/** Once a day at 09:00 local time: supplements with reminders whose stock lasts LOW_STOCK_DAYS or less. */
async function checkStockAlerts(now: Date) {
	const rows = db
		.select({
			supplementId: supplements.id,
			name: supplements.name,
			stockQuantity: supplements.stockQuantity,
			defaultAmount: supplements.defaultAmount,
			days: supplementReminderSchedules.days,
			userId: supplements.userId,
			userSettings: users.settings
		})
		.from(supplementReminderSchedules)
		.innerJoin(supplements, eq(supplementReminderSchedules.supplementId, supplements.id))
		.innerJoin(users, eq(supplements.userId, users.id))
		.where(and(eq(supplementReminderSchedules.active, true), eq(supplements.active, true), sql`${supplements.stockQuantity} is not null`))
		.all();
	const bySupplement = new Map<string, typeof rows>();
	for (const row of rows) bySupplement.set(row.supplementId, [...(bySupplement.get(row.supplementId) ?? []), row]);

	await Promise.allSettled(Array.from(bySupplement.values()).map(async (schedules) => {
		const s = schedules[0];
		if (getZonedDateTimeParts(now, timeZoneFromSettings(s.userSettings)).time !== STOCK_ALERT_TIME) return;
		const daysLeft = stockDaysLeft(s.stockQuantity, s.defaultAmount, schedules);
		if (daysLeft == null || daysLeft > LOW_STOCK_DAYS) return;
		const key = `stock_alert:${s.supplementId}`;
		const last = db.select({ value: appMeta.value }).from(appMeta).where(eq(appMeta.key, key)).get();
		if (last && now.getTime() - Number(last.value) < STOCK_ALERT_COOLDOWN_MS) return;
		db.insert(appMeta).values({ key, value: String(now.getTime()) })
			.onConflictDoUpdate({ target: appMeta.key, set: { value: String(now.getTime()) } }).run();
		const body = daysLeft === 0 ? 'Out of stock. Time to restock.' : `About ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left. Time to restock.`;
		return sendPushToUser(s.userId, { title: `Running low: ${s.name}`, body, url: '/tracker/verwalten', tag: `stock-${s.supplementId}` });
	}));
}

const CHECKED_UNTIL_KEY = 'reminders_checked_until';
const CATCH_UP_MS = 15 * 60_000;

/**
 * Minute starts in (checkedUntil, now], at most the last 15 minutes. A late timer tick or a restart
 * catches up the reminders it skipped; consecutive windows never overlap, so nothing fires twice.
 */
export function minutesToCheck(checkedUntil: number | null, now: number): number[] {
	const from = Math.max(checkedUntil ?? now - 60_000, now - CATCH_UP_MS);
	const minutes: number[] = [];
	for (let minute = Math.floor(from / 60_000) * 60_000 + 60_000; minute <= now; minute += 60_000) minutes.push(minute);
	return minutes;
}

async function runReminderChecks() {
	const now = Date.now();
	const stored = db.select({ value: appMeta.value }).from(appMeta).where(eq(appMeta.key, CHECKED_UNTIL_KEY)).get();
	for (const minute of minutesToCheck(stored ? Number(stored.value) : null, now)) {
		const at = new Date(minute);
		await Promise.allSettled([
			checkSupplementReminders(at).catch(console.error),
			checkWaterReminders(at).catch(console.error),
			checkMeditationReminders(at).catch(console.error),
			checkMoodReminders(at).catch(console.error),
			checkStockAlerts(at).catch(console.error)
		]);
	}
	db.insert(appMeta).values({ key: CHECKED_UNTIL_KEY, value: String(now) })
		.onConflictDoUpdate({ target: appMeta.key, set: { value: String(now) } }).run();
}

export function scheduleNextReminderCheck() {
	const msUntilNextMinute = 60_000 - (Date.now() % 60_000);
	setTimeout(async () => {
		await runReminderChecks().catch(console.error);
		scheduleNextReminderCheck();
	}, msUntilNextMinute);
}
