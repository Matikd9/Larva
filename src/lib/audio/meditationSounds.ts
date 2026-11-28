export type MeditationSound = {
	filename: string;
	labelEn: string;
};

export const MEDITATION_SOUNDS: MeditationSound[] = [
	{ filename: 'zen-tone-deep.mp3', labelEn: 'Zen Tone Deep' },
	{ filename: 'zen-tone-mid.mp3',  labelEn: 'Zen Tone Mid' },
	{ filename: 'zen-tone-high.mp3', labelEn: 'Zen Tone High' },
	{ filename: 'tone-mid-high.mp3', labelEn: 'Bright Tone' },
	{ filename: 'auk-zen-gong.mp3',  labelEn: 'Zen Gong' }
];

export const DEFAULT_MEDITATION_SOUND = 'zen-tone-mid.mp3';
