// Add the newest entry at the top. These changes appear in the update dialog.
export type ChangelogEntry = { version: string; intro?: string; changes: string[] };
export const CHANGELOG: ChangelogEntry[] = [
	{
		version: '1.2.0',
		changes: [
			'The app is now English only. The language setting has been removed, and German labels, messages and PDF reports now appear in English.',
			'Meal plan: each day shows its planned calories (one serving per recipe with nutrition data), and a check button logs a planned recipe to the nutrition diary for that day.',
			'Supplements with stock and reminders show roughly how many days they last. At 9:00 a push notification warns when one runs out within a week (at most every three days).',
			'AI estimates use Google Gemini only; the OpenAI option has been removed.',
			'Scanned products now also count zinc, selenium, vitamin E and folate. Minerals and vitamins from Open Food Facts were often read 1000 times too low; cached products are recalculated on update, new logs use the corrected values.',
			'Settings: download all your data (meals, logs, recipes and meal plan) as CSV files in one ZIP.',
			'History: month and year views show patterns between mood and caffeine, meditation, water or protein once at least 14 days have both entries.',
			'Add food: the Recent list has a Load more button, and while several foods are ticked, tapping one changes its portion and returns to the list without losing the selection.',
			'Food search: products anyone on this server has logged appear first under Used here (yours before others), accents no longer matter ("platano" finds "Plátano"), and logged products are no longer removed from the cache after six months.',
			'Vitamins and minerals estimated with AI for a basic food (eggs, vegetables, fruit) are saved and shown to everyone on this server, with the model and date, so nobody needs to estimate the same food again. They can be re-estimated or corrected.',
			'Packaged products show a collapsible health score from Nutri-Score, NOVA and additives. An optional AI opinion on the ingredients is saved and shared with everyone here, and is marked as outdated when the product data changes. It can be turned off in Settings.',
			'Supplements you delete stay deleted: the default supplements were added again on every server restart to anyone who had none. New accounts still start with them.',
			'Add food: the Favorites tab now has search and sorting (most used, A to Z, date added), and the duplicate star Favorites button at the top of the sheet is gone.'
		]
	},
	{
		version: '1.1.1',
		changes: [
			'Your language stays as set after signing in, and pending settings are saved as soon as the app opens.',
			'Maintenance: unused settings and data removed; the recipe limit can be changed on the server with GROLY_RECIPE_LIMIT.'
		]
	},
	{
		version: '1.1.0',
		changes: [
			'Nutrition is now the home screen: meals, followed by the daily log with supplements, water, caffeine, mood and meditation. The date arrows apply to the whole screen, including adding entries for earlier days.',
			'History has its own tab and shows week, month and, new, the year with a calendar. Averages state how many days were logged, comparisons with the previous period appear only with enough data, water is included in week and month, and tapping a day opens it on the home screen. Micronutrients from food appear as minimum values with their data coverage. PDF export as before.',
			'Reminders are no longer lost after a restart or a short delay. Recipes and custom meals are placed in the right meal by time instead of under snacks. Products listing energy only in kJ are found, and imported recipes recognise units more reliably. AI errors appear in your language, and the goals form warns when macros do not match the calories.',
			'Shopping lists have been removed and their data deleted (the automatic pre-update backup still contains it), along with sending recipes, meal plans and supplements to a list. Shortcuts now log a meal, supplement, water, caffeine, mood or meditation.'
		]
	},
	{
		version: '1.0.0',
		intro: 'Groly 1.0 is here! After many ideas, redesigns, and tests.',
		changes: [
			'Unified navigation for trackers, nutrition, recipes, and meal planning; clearer daily, weekly, and monthly history.',
			'Supplement reminders show the entire week and completed intakes.',
			'Redesigned settings, administration, and list editing; invitation and password reset links can be retrieved again.',
			'Sort lists alphabetically, by last update, or manually. Your manual order stays saved.',
			'Optional List view for shopping lists and favorites with shared rows and dividers. Long-press favorites to edit their name, quantity, and category, or remove them after confirmation, also offline. Tiles remain the default view.',
			'Improved item entry with frequent suggestions, duplicate prevention, and checkmark feedback; log trackers and supplements directly from shortcuts.',
			'More reliable offline sync: checked items stay checked, favorites work offline, and recipes show clear recovery messages.',
			'Better protection for account switching, sign-in, and recipe imports. Push reminders reliably open their destination before location-based navigation.',
			'Dark app icon by default; choose a light or dark icon with installation guidance.',
			'Updated core dependencies and a smaller Docker image. Automatic backups protect the database and images before version upgrades.',
			'Fixed meal-planning dates. Previously affected entries may appear one day earlier; move them to the intended day.'
		]
	},
	{
		version: '0.9.10',
		changes: [
			'Completed English translations for invitations, messages, and controls; fixed language switching after login.'
		]
	},
	{
		version: '0.9.9',
		changes: [
			'Login and invite pages: German for German browsers, English otherwise.'
		]
	},
	{
		version: '0.9.8-hotfix.2',
		changes: [
			'Fixed: Recipe images are now imported when a website references them through separate recipe data',
			'Rechecked recipe imports with Chefkoch, BBC Good Food, Kitchen Stories, and Lecker'
		]
	},
	{
		version: '0.9.8-hotfix.1',
		changes: [
			'Fixed: Public recipe URLs using regular domain names can be imported again'
		]
	},
	{
		version: '0.9.8',
		changes: [
			'Fixed recipe imports and added compatibility with Chefkoch’s current recipe data',
			'Improved import reliability for additional recipe websites',
			'Added clearer error messages for unsupported pages'
		]
	},
	{
		version: '0.9.7',
		changes: [
			'Fixed: Language selection and hidden sections now persist after refreshing or signing in again',
			'Fixed: New accounts now correctly use the browser language as their default'
		]
	},
	{
		version: '0.9.6',
		changes: [
			'Redesigned and unified Tracker, Nutrition, and Manage views',
			'Made Quick Log and reminders clearer and easier to use',
			'Added daily energy and a weekly review to the Mood Tracker',
			'Improved reliability of supplement logging, stock tracking, and shopping list input on iOS'
		]
	},
	{
		version: '0.9.2',
		changes: [
			'Add items consecutively without having to refocus the input',
			'New items now appear reliably in suggestions'
		]
	},
	{
		version: '0.9.1',
		changes: [
			'Common fruit, vegetables, and alcoholic drinks now display matching icons'
		]
	},
	{
		version: '0.9.0',
		changes: [
			'More reliable automatic item recognition in German and English with 20 new specific icons',
			'Groly remembers personal category corrections and applies them automatically to matching items',
			'Category learning, settings, and sorting work offline and synchronize safely'
		]
	},
	{
		version: '0.8.6',
		changes: [
			'New week-plan overview for supplement reminders under Manage — see the whole week at a glance',
			'Tracker: freshly logged entries now appear reliably, even in the morning after a long break',
			'Supplement stock can no longer drop below 0',
			'About dialog: optional "Buy me a coffee" link for anyone who would like to support Groly voluntarily'
		]
	},
	{
		version: '0.8.5',
		changes: [
			'New week-plan overview for supplement reminders under Manage — see the whole week at a glance',
			'Tracker: freshly logged entries now appear reliably, even in the morning after a long break',
			'Supplement stock can no longer drop below 0'
		]
	},
	{
		version: '0.8.4',
		changes: [
			'Tracker logging improved and code cleanup'
		]
	},
	{
		version: '0.8.3-2',
		changes: [
			'Push notifications: another fix'
		]
	},
	{
		version: '0.8.3-1',
		changes: [
			'Push notifications open the correct page more reliably (also from the background)'
		]
	},
	{
		version: '0.8.3',
		changes: [
			'More reliable offline detection',
			'Fix: push notifications open the correct page'
		]
	},
	{
		version: '0.8.2-1',
		changes: [
			'Another scanner fix'
		]
	},
	{
		version: '0.8.2',
		changes: [
			'Barcode scanner: avoids scanning the same item twice'
		]
	},
	{
		version: '0.8.1-2',
		changes: [
			'Nutrition history: entries were hidden when only meals and no other trackers were used – fixed'
		]
	},
	{
		version: '0.8.1-1',
		changes: [
			'Push reminders: fix'
		]
	},
	{
		version: '0.8.1',
		changes: [
			'Faster ingredient entry for recipes: press Enter for the next row, empty row grows in automatically',
			'Paste a whole ingredient list at once – split into amount, unit and name automatically',
			'Tidier recipe detail view: tap-to-rate popup, nutrition and times in one compact meta line'
		]
	},
	{
		version: '0.8.0-2',
		changes: [
			'Reworked nutrition card on the tracker overview'
		]
	},
	{
		version: '0.8.0-1',
		changes: [
			'Macros (protein/fat/carbs) now shown directly when creating a meal',
			'Standard foods now have colored category icons'
		]
	},
	{
		version: '0.8.0',
		changes: [
			'New nutrition tracker: calorie & macro diary with product search, daily goals and recipe tracking'
		]
	},
	{
		version: '0.7.16-1',
		changes: [
			'Design polish and clearer mood view'
		]
	},
	{
		version: '0.7.16',
		changes: [
			'New design: unified transparent bubbles with thin outlines'
		]
	},
	{
		version: '0.7.15',
		changes: [
			'Recipes: favorites, rating, tags and "Cooked today" history',
			'Mood: optional gratitude note per entry',
			'Minor fixes in recipe search and tracker history'
		]
	},
	{
		version: '0.7.11-2',
		changes: [
			'Tracker history (week/month): totals now shown directly in the header (drink count, total minutes)',
			'Peak value per tracker displayed as a subtle line above the bars'
		]
	},
	{
		version: '0.7.11-1',
		changes: [
			'UI fixes on the tracker page',
			'Keep-screen-on toggles in Settings'
		]
	},
	{
		version: '0.7.11',
		changes: [
			'Tracker history completely reworked — new cards with adherence rates, daily heatmaps and trend graphs (week & month)',
			'PDF export for tracker data — selectable time range (7/30/90 days or custom) and sections (supplements, trackers, mood, nutrients)',
			'Day view now also shows planned supplements that have not been taken yet'
		]
	},
	{
		version: '0.7.10-2',
		changes: [
			'Fix: push reminders'
		]
	},
	{
		version: '0.7.10-1',
		changes: [
			'Fix: push reminder'
		]
	},
	{
		version: '0.7.10',
		changes: [
			'Push reminder more reliable',
			'Location-based list open from any view'
		]
	},
	{
		version: '0.7.9',
		changes: [
			'Fix: push reminder',
			'Supplement catalog search improved'
		]
	},
	{
		version: '0.7.8-1',
		changes: [
			'App icon color slightly lightened for better consistency with the in-app UI'
		]
	},
	{
		version: '0.7.8',
		changes: [
			'New main app color — switch back to the old green or pick another scheme under Settings → Color scheme',
			'App icon refreshed to match the new color (visible on reinstall)',
			'Tracker page now uses a more fitting URL'
		]
	},
	{
		version: '0.7.7-4',
		changes: [
			'Bugfix: time field in the supplement log sheet is no longer empty when opened via push from a closed app'
		]
	},
	{
		version: '0.7.7-3',
		changes: [
			'Further push reminder fix: tapping a reminder now reliably opens the log sheet even when the app was running in the background'
		]
	},
	{
		version: '0.7.7-2',
		changes: [
			'Tapping a supplement, water, or meditation push reminder now reliably opens the matching log sheet — previously the app would open without the entry sheet appearing'
		]
	},
	{
		version: '0.7.7-1',
		changes: [
			'Bugfixes for greeting and tracker'
		]
	},
	{
		version: '0.7.7',
		changes: [
			'Push reminders now jump straight into the matching log sheet: tapping a supplement, water, meditation, or mood reminder opens the entry sheet immediately — no extra tap needed',
			'The "What\'s new" modal after an update no longer disappears when the app reloads in the background — it stays open until you dismiss it'
		]
	},
	{
		version: '0.7.6',
		changes: [
			'Improved onboarding: new users receive an invite link to set their own password directly — no more initial passwords',
			'Admins can generate a fresh invite or reset link for any user at any time',
			'Bugfix: tracker entry sheets (e.g. caffeine picker) now correctly overlay the bottom navigation bar'
		]
	},
	{
		version: '0.7.5',
		changes: [
			'Image upload for recipes (camera or gallery, automatic compression)',
			'Location picker for lists via map with address search',
			'Personal greeting on tracker and main pages',
			'Meditation quotes after sessions',
			'Cleaner codebase (internal structural improvements)',
			'Bugfixes: image upload race, meditation history, MIME types, map picker address label'
		]
	},
	{
		version: '0.7.3',
		changes: [
			'New: Mood tracker — log daily mood (1–5) with activities (sports, hobbies, social, sleep, work, weather) and a note, view history, set up push reminders',
			'Meditation timer: overtime mode — when the timer ends, a second timer counts up (up to 1 hour) so you can choose whether to save just the planned duration or include the extra time',
			'iOS PWA: bottom buttons sit lower and no longer get clipped — adjusted status-bar mode',
			'Page transitions are noticeably smoother — soft crossfade plus faster preloading on tap',
			'Tracker cards tidied up: mood entry is now part of the tracker section, uniform progress bar (in the mood color), more subtle quick-action buttons'
		]
	},
	{
		version: '0.7.2',
		changes: [
			'Manually checking off tracker reminders now stays saved — even after switching apps or restarting',
			'App updates now install automatically in the background'
		]
	},
	{
		version: '0.7.1',
		changes: [
			'New app icon: shopping basket with tracker rings — reflecting shopping list + tracker features'
		]
	},
	{
		version: '0.7.0-2',
		changes: [
			'Database fix for v0.7.0'
		]
	},
	{
		version: '0.7.0-1',
		changes: [
			'Bug fixes for v0.7.0'
		]
	},
	{
		version: '0.7.0',
		changes: [
			'Past supplement entries can now be logged manually — "+" in the history tab opens an input form with date, time, amount and note',
			'Add notes to individual supplement logs (in the quick-log sheet and when editing)',
			'CSV export: date range filter (complete or custom range), correct local time in the export',
			'CSV import: import logs from a file, unknown supplements are skipped and reported',
			'Timezone fix: supplement history now always shows the correct local time, regardless of server location'
		]
	},
	{
		version: '0.6.9',
		changes: [
			'Sections grouped into single bubbles throughout the app',
			'"Supplements" nav renamed to "Tracker"'
		]
	},
	{
		version: '0.6.8',
		changes: [
			'Meal planner: compact bubble layout, long-press to remove a recipe',
			'Recipes & lists: unified bubble design',
			'Tracker history: caffeine and meditation month view expandable (drink types / session durations)',
			'UI improvements & design consistency'
		]
	},
	{
		version: '0.6.7-1',
		changes: [
			'Meditation timer: preparation phase now counts down correctly and reliably transitions into the main phase'
		]
	},
	{
		version: '0.6.7',
		changes: [
			'New meditation timer: 5/10/15/20 min quick-start or custom duration via picker wheel',
			'Full-screen timer with Zen circle, configurable preparation time, and start/end sound',
			'Daily meditation reminders via push notification',
			'Week and month view for meditation time in history — week view expandable per day',
			'When an item is restored from the checked-off list, the person who restored it now appears as the creator — making it clearer who put it back on the list'
		]
	},
	{
		version: '0.6.6-2',
		changes: [
			'Recipe images now display correctly when offline',
			'Recipe cache is more robust — errors during saving are now detected'
		]
	},
	{
		version: '0.6.6-1',
		changes: [
			'Recipes now display correctly when offline',
			'Water and caffeine trackers visible in offline mode'
		]
	},
	{
		version: '0.6.6',
		changes: [
			'Supplements manage mode: amber FAB and back button make it clear you\'re in management mode',
			'Offline mode: app now loads correctly without internet (no more endless spinner)',
			'Offline mode: recipes page now opens without a connection',
			'Tracking dialog: auto-scrolls to bottom when opened',
			'Caffeine tracker: time input visually improved',
			'Icon picker: fixed layout issue with default icon',
			'Shopping lists: item count now shown in grey instead of green'
		]
	},
	{
		version: '0.6.5',
		changes: [
			'Pull-to-refresh on shopping lists — swipe down to manually refresh',
			'Water and caffeine trackers now display correctly across all devices'
		]
	},
	{
		version: '0.6.4',
		changes: [
			'Caffeine history: week and month now show total intake — week view expandable with per-day breakdown',
			'Caffeine log: time is now adjustable directly when logging a drink',
			'Supplement reminders: taking a supplement up to 30 min early counts as done — reminders can also be manually checked off',
			'Server offline: red dot in header when the server is unreachable'
		]
	},
	{
		version: '0.6.3',
		changes: [
			'Caffeine tracker: log your daily caffeine intake, set a daily limit, and choose drinks from a built-in catalog — customize default amounts per drink'
		]
	},
	{
		version: '0.6.2',
		changes: [
			'Fix: duplicate notifications for supplement and water reminders resolved'
		]
	},
	{
		version: '0.6.1',
		changes: [
			'Fix: resolved startup crash on fresh installs where the data directory was not writable (e.g. Unraid)'
		]
	},
	{
		version: '0.6.0',
		changes: [
			'Water tracker: log daily water intake, set a daily goal, and configure push reminders',
			'Supplements: sort by frequency of use',
			'Recipes: detail view now available offline',
			'Recipe import: clearer error messages'
		]
	},
	{
		version: '0.5.9',
		changes: [
			'Supplements: Brand is now shown in the daily view and log sheet',
			'Supplements: Cards in daily view are slightly more compact',
			'New supplement: Close button added when creating a supplement'
		]
	},
	{
		version: '0.5.7',
		changes: [
			'Shopping list: automatically refreshes when you return from background',
			'Done list: search now also finds checked-off items',
			'Done list: duplicate products are now grouped',
			'Recipe view: changing servings now correctly scales and saves ingredients permanently',
			'Recipe view: bottom navigation bar now visible on the recipe detail page',
			'Push notifications: each device now has its own subscription — all devices receive notifications without duplicates on any single device',
			'Various minor improvements and fixes'
		]
	},
	{
		version: '0.5.6',
		changes: [
			'Technical bugfix'
		]
	},
	{
		version: '0.5.5',
		changes: [
			'Push notifications: reminders now arrive reliably at the correct time',
			'If push notifications stop working, a helpful message now guides you to fix it'
		]
	},
	{
		version: '0.5.3',
		changes: [
			'Supplement catalog: admin section to manage catalog entries (nutrients, unit, package size)',
			'Supplement catalog: paste a product page URL to auto-fill catalog fields',
			'New supplement: search the catalog and import nutrients automatically'
		]
	},
	{
		version: '0.5.2',
		changes: [
			'Multiple recipes per day in the meal planner',
			'Supplements: set a default unit per supplement',
			'Tap the active Supplements or Recipes button in the navigation bar again to toggle between tabs (Today/History or Recipes/Meal Plan)',
			'New "About" entry in the menu showing version, GitHub link, bug reports and feedback'
		]
	},
	{
		version: '0.5.1',
		changes: [
			'Supplement reminders: more punctual delivery, pending count in badge, past reminders struck through',
			'Push notification: supplement name as title instead of truncated long text',
			'Quick log: close and manage buttons at the bottom',
			'Android: improved keyboard detection when a password manager toolbar is active'
		]
	},
	{
		version: '0.5.0',
		changes: [
			'Supplement Tracker: log supplements, auto-sum nutrients, track stock levels',
			'History: daily, weekly, and monthly view with full nutrient breakdown',
			'Push reminders: configurable daily reminders per supplement',
			'Settings: Supplements and Recipes can now be disabled per user',
			'Navigation: redesigned bottom navigation with clearer active state',
			'Various bug fixes'
		]
	},
	{
		version: '0.4.6',
		changes: [
			'Add item bar: favourites and barcode buttons are now compact icon buttons – one row saved',
			'Input fields swapped: quantity on top, item name below',
			'Favourites panel: items already in the list (unchecked) show a green dot on their tile',
			'Changelog: link to GitHub Issues added directly in the changelog dialog',
			'New list: location can now be set when creating a list, not just when editing',
			'Toggle "Share after creating" now matches the app\'s standard toggle style'
		]
	},
	{
		version: '0.4.5',
		changes: [
			'Favourites: long-press an item → tap the star to save it as a favourite',
			'Open the favourites panel via + → Favourites to quickly re-add items to your list',
			'Favourited items are marked with a small green dot on their tile'
		]
	},
	{
		version: '0.4.2',
		changes: [
			'Meal plan: fixed scrolling on small screens and iOS',
			'Pinch-to-zoom disabled across all browsers (including Firefox iOS)'
		]
	},
	{
		version: '0.4.1',
		changes: [
			'Meal plan: fixed scrolling on small screens',
			'"Shop entire week" button moved to the header (between arrow and edit)'
		]
	},
	{
		version: '0.4.0',
		changes: [
			'Weekly meal planner: plan your meals for the entire week',
			'Assign recipes or free text per day, adjust servings',
			'Add ingredients from individual days or the whole week directly to a shopping list',
			'Meal planner available as a quick access shortcut'
		]
	},
	{
		version: '0.3.5',
		changes: [
			'Settings: cleaner grouping into Display, Notifications & Location, and Account sections',
			'New toggle: show all checked items instead of just the last 16',
			'Admin: user management UI more compact and easier to read'
		]
	},
	{
		version: '0.3.4',
		changes: [
			'Recently checked items: now shows 16 instead of 6 entries'
		]
	},
	{
		version: '0.3.3',
		changes: [
			'Security: recipe import now resolves and validates the actual IP behind a hostname (DNS rebinding protection)',
			'Security: login rate limiting now works correctly behind reverse proxies (Caddy, Nginx, Traefik)'
		]
	},
	{
		version: '0.3.2',
		changes: [
			'Security: pending invitations no longer grant write access to items or notification settings',
			'Security: duplicate invitations no longer trigger a repeated push notification',
			'Security: admin password reset now forces a password change on next login',
			'Fix: press effect no longer gets stuck when the pointer leaves a button',
			'Fix: stale data can no longer overwrite results from a newer load'
		]
	},
	{
		version: '0.3.1',
		changes: [
			'New list view: items as compact rows instead of tiles — especially handy on small screens',
			'Enable it in Settings → "List view"',
			'Devices with a small screen (< 374 px) get a one-time hint when opening a list',
			'Settings: push notifications and list view sections are now collapsible'
		]
	},
	{
		version: '0.3.0',
		changes: [
			'Location detection: a list opens automatically when you arrive at a saved store location',
			'Set a location per list in the list settings — via address search or current GPS position',
			'Enable globally in Settings, disable per list individually',
			'Works on app launch and when returning from background',
			'Privacy: your GPS location never leaves your device'
		]
	},
	{
		version: '0.2.9',
		changes: [
			'Quick entry: type multiple items at once, comma-separated — e.g. "2x Milk, 500g Ground beef, Bread"',
			'Quantities at the start of each item are recognized and assigned automatically',
			'Live preview of parsed items shown directly in the input'
		]
	},
	{
		version: '0.2.8',
		changes: [
			'Recipes: deselected ingredients are saved and restored when you open the recipe again',
			'Handy for spices and staples you always have at home'
		]
	},
	{
		version: '0.2.7',
		changes: [
			'Quick access: long-press the + button for up to 4 shortcuts to lists or the scanner',
			'Quick access shortcuts configurable in Settings (name, list, action)',
			'Usage hint for quick access added to the help section'
		]
	},
	{
		version: '0.2.6',
		changes: [
			'Barcode scanner: offline status is now permanently shown in the scanner overlay',
			'Offline: no more misleading "product not found" when there is no internet connection'
		]
	},
	{
		version: '0.2.5',
		changes: [
			'Barcode scan: add items to your shopping list by scanning barcodes',
			'Push notification when a new app version is available',
			'Usage hint: swipe long item names to show the full name in a popup'
		]
	},
	{
		version: '0.2.1',
		changes: [
			'Changelog now accessible in the hamburger menu under "What\'s new"',
			'Update popup now shows patch notes after restart instead of before'
		]
	},
	{
		version: '0.2.0',
		changes: [
			'Category sorting can now be configured individually per shopping list',
			'Update popup now shows what changed in the new version'
		]
	}
];

export const LATEST_CHANGES = CHANGELOG[0];
