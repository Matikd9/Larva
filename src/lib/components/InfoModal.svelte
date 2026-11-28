<script lang="ts">
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { t } from '#lib/i18n.svelte';

	let { onClose }: { onClose: () => void } = $props();

	type InfoItem = { title: string; text: string; link?: { href: string; label: string } };
	type InfoSection = { section: string; svg: string; items: InfoItem[] };

	const sections = $derived<InfoSection[]>([
		{
			section: 'App & Basics',
			svg: `<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>`,
			items: [
				{ title: t.settings_help_title, text: t.settings_help_description, link: { href: '/einstellungen', label: t.nav_settings } },
				{ title: t.admin_page_title, text: t.admin_help_description },
				{ title: t.icon_settings_title, text: t.icon_help, link: { href: '/einstellungen#app-icon', label: t.icon_settings_title } },
				{
					title: 'One-handed use',
					text: 'Groly is designed for one-handed use. Navigation, the + button and sheets all open from the bottom of the screen.'
				},
				{
					title: 'Offline & sync',
					text: 'You can keep working without an internet connection. Changes are saved on your device and synced automatically when you are back online. Private offline data and pending changes stay assigned to your account when you switch accounts.'
				},
				{
					title: 'Account security',
					text: 'Changing your password signs out your other devices and invalidates old reset links. A password reset signs out all existing sessions. Signing out stops push notifications for that account on this device; they resume after you sign in again.'
				},
				{
					title: 'Updates',
					text: 'When an update is ready, an arrow appears in the top bar. Tap it and reload Groly from the dialog.'
				},
				{
					title: 'Backups before upgrades',
					text: 'Before a new server version first starts, Groly saves a verified copy of the database and uploaded images in backups beside the database. Keep enough free space for both. If the backup fails, startup stops; the operator can check the container logs. Backups are never automatically deleted. To restore, stop Groly and restore the database and uploads from the same backup, then start the matching previous image. See the operator upgrade guide for the complete procedure.'
				},
				{
					title: 'Quick access',
					text: t.shortcut_help_details,
					link: { href: '/einstellungen/schnellzugriff', label: 'Set up shortcuts' }
				},
				{
					title: 'Keep screen on',
					text: 'Groly can keep the screen awake while you cook from a recipe or meditate. Each context can be enabled separately in Settings.',
					link: { href: '/einstellungen', label: 'Manage in Settings' }
				}
			]
		},
		{
			section: 'Trackers',
			svg: `<path d="M3 3v18h18"/><path d="m7 15 3-3 3 2 4-5"/>`,
			items: [
				{
					title: 'Home & history',
					text: 'The Nutrition screen is your home: meals, then the daily log with supplements, water, caffeine, mood and meditation. The date arrows switch the whole screen to another day, so you can review or add entries for earlier days. Use + to open Quick Log. Tap a tracker card to expand it and manage its entries. History, in the bottom bar, analyses your data by week, month and year: averages with the number of logged days, comparisons with the previous period and a year calendar of how consistently you logged. Tap any day to open it on the home screen.'
				},
				{
					title: 'PDF export',
					text: 'Use PDF export in History to select a period and report sections. Loading report data requires a server connection. If export fails, your selection stays in the dialog so you can reconnect and try again.'
				},
				{
					title: 'Supplements & reminders',
					text: 'Create supplements under Manage with a name, unit, and optional nutrients. Use the bell to schedule reminders; logging a supplement up to 45 minutes early completes its closest reminder. Tap today’s reminder status in the header to expand compact intake rows. The complete current week opens scrolled to today. All days scroll freely while the reminder-status row stays visible. Taken supplements are crossed out on their actual date; tap a time group today to change its reminder status. The same week plan is also available under Manage.',
					link: { href: '/tracker/verwalten', label: 'Open Manage' }
				},
				{
					title: 'Water',
					text: 'Enable Water under Manage, then log a preset or custom amount from its card. Set a daily goal and expand the card to review or delete entries.'
				},
				{
					title: 'Caffeine',
					text: 'Save your usual drinks and log them from the Caffeine card. Groly tracks milliliters and caffeine against your daily limit; drinks and the limit are editable under Manage.'
				},
				{
					title: 'Meditation',
					text: 'Choose a preset or custom duration and start the timer. Preparation time, sounds, daily goal, and reminder weekdays are configurable under Manage; ending early still saves the elapsed time.'
				},
				{
					title: 'Mood journal',
					text: 'Record mood and daily energy on a 1–5 scale, then optionally add feelings, activities, contexts, gratitude, or a note. The completed previous week appears as a factual review from four entries and remains available in weekly History. Its daily log card can be hidden directly or disabled under Manage.'
				},
				{
					title: 'Nutrition',
					text: 'Log meals using product search, barcode scanning, or complete custom nutrition values. The daily balance shows calories and macros at a glance; individual ingredients and meal templates can be created and managed in Favorites. Daily targets can be entered manually or explicitly filled from the needs calculator. Recipes can be matched once and then logged by serving.'
				}
			]
		},
		{
			section: 'Recipes',
			svg: `<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>`,
			items: [
				{
					title: 'Create or import',
					text: 'Use + to create a recipe manually or import one from any public recipe page that provides compatible structured recipe data. If a page cannot be imported, Groly shows a message. Paste several ingredient lines at once and Groly separates amount, unit, and name for you.'
				},
				{
					title: 'Cook',
					text: 'All ingredients remain readable when cooking. Adjust the servings and the amounts scale with them, including fractions and ranges.'
				},
				{
					title: 'Meal plan',
					text: 'Plan several meals per day and adjust servings. New plans use your local calendar day. Older entries affected by the date bug may appear one day earlier after upgrading to 1.0; move those entries to the intended day.'
				},
				{
					title: 'Organize & remember',
					text: 'The shared header contains Recipes and Meal Plan. Search opens below the tabs; switching to Meal Plan closes the search and resets its filters. Recipes share one card with favorites at the bottom. The overview shows ratings, total preparation and cooking time, and tags as a compact text line; descriptions remain in recipe details. Use favorites, ratings, and tags to organize recipes. “Cooked today” updates the cooking history; use the sort menu to change the recipe order.'
				},
				{
					title: 'Offline recipes',
					text: 'Previously opened recipes remain available offline with their ingredients and steps. Recipes not yet saved on this device show an offline message with a retry button.'
				}
			]
		}
	]);

	let openSection = $state<number | null>(null);
	let reduceMotion = $state(false);

	onMount(() => {
		const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		const updateMotionPreference = () => reduceMotion = mediaQuery.matches;
		updateMotionPreference();
		mediaQuery.addEventListener('change', updateMotionPreference);
		return () => mediaQuery.removeEventListener('change', updateMotionPreference);
	});

	function toggleSection(i: number) {
		openSection = openSection === i ? null : i;
	}
</script>

<!-- Backdrop -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="fixed inset-0 z-40" style="background-color: rgba(0,0,0,0.6)" onclick={onClose}></div>

<!-- Modal -->
<div
	class="fixed left-0 right-0 bottom-0 z-50 max-w-[430px] mx-auto rounded-t-3xl pt-4 pb-6 flex flex-col"
	style="background-color: var(--modal-bg); max-height: 88dvh"
	role="dialog"
	aria-modal="true"
	aria-labelledby="info-modal-title"
>
	<!-- Handle -->
	<div class="flex justify-center mb-4 shrink-0">
		<div class="w-10 h-1 rounded-full" style="background-color: var(--color-surface-high)"></div>
	</div>

	<!-- Header -->
	<div class="px-6 mb-4 shrink-0">
		<h2 id="info-modal-title" class="text-lg font-bold" style="color: var(--color-on-surface)">
			How to use
		</h2>
		<p class="text-xs mt-0.5" style="color: var(--color-on-surface-variant)">
			Choose a topic
		</p>
	</div>

	<!-- Sections -->
	<div class="px-4 overflow-y-auto overscroll-contain min-h-0 flex-1">
		<div class="rounded-2xl overflow-hidden divide-y divide-white/[0.08]" style="background-color: var(--bubble-container-bg); border: 1px solid var(--bubble-container-border)">
			{#each sections as sec, i (sec.section)}
				<section>
					<h3>
						<button
							type="button"
							id={`info-heading-${i}`}
							aria-expanded={openSection === i}
							aria-controls={`info-panel-${i}`}
							onclick={() => toggleSection(i)}
							class="w-full flex items-center gap-3 px-4 active:opacity-70 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
							style="height: 44px; --tw-ring-color: var(--color-primary)"
						>
							<svg width="20" height="20" viewBox="0 0 24 24" fill="none"
							     stroke="var(--color-primary)" stroke-width="2"
							     stroke-linecap="round" stroke-linejoin="round" class="shrink-0" aria-hidden="true">
								{@html sec.svg}
							</svg>
							<span class="flex-1 text-left text-sm font-medium" style="color: var(--color-on-surface)">{sec.section}</span>
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none"
							     stroke="var(--color-on-surface-variant)" stroke-width="2"
							     stroke-linecap="round" stroke-linejoin="round" class="shrink-0"
							     aria-hidden="true"
							     style="transition: transform {reduceMotion ? 0 : 180}ms cubic-bezier(0.2, 0, 0, 1); transform: rotate({openSection === i ? 90 : 0}deg)">
								<polyline points="9 18 15 12 9 6"/>
							</svg>
						</button>
					</h3>

					{#if openSection === i}
						<div
							id={`info-panel-${i}`}
							role="region"
							aria-labelledby={`info-heading-${i}`}
							transition:slide={{ duration: reduceMotion ? 0 : 180 }}
						>
							{#each sec.items as item}
								<div class="py-3.5 pl-12 pr-4" style="border-top: 1px solid var(--color-outline-variant)">
									<h4 class="text-sm font-semibold leading-snug mb-1" style="color: var(--color-on-surface)">{item.title}</h4>
									<p class="text-sm leading-[1.5]" style="color: var(--color-on-surface-variant)">{item.text}</p>
									{#if item.link}
										<a href={item.link.href} onclick={onClose}
										   class="text-[13px] font-semibold mt-1.5 inline-block focus-visible:outline-none focus-visible:underline"
										   style="color: var(--color-primary)">{item.link.label}</a>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				</section>
			{/each}
		</div>
	</div>

	<!-- Close button -->
	<div class="px-4 mt-4 shrink-0">
		<button
			type="button"
			onclick={onClose}
			class="w-full py-3.5 rounded-full text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
			style="background-color: var(--bubble-interactive-bg); border: 1px solid var(--bubble-interactive-border); color: var(--color-on-surface-variant); --tw-ring-color: var(--color-primary)"
		>
			Done
		</button>
	</div>
</div>
