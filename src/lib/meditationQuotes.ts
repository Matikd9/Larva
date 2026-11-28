type Quote = { en: string; author: string };

const STORAGE_KEY = 'groly_last_meditation_quote';

export const quotes: Quote[] = [
	// Thich Nhat Hanh
	{ en: 'Breathe, you are alive.', author: 'Thich Nhat Hanh' },
	{ en: 'Feelings come and go like clouds in a windy sky. Conscious breathing is my anchor.', author: 'Thich Nhat Hanh' },
	{ en: 'To meditate means to go home to yourself.', author: 'Thich Nhat Hanh' },
	{ en: 'Smile, breathe and go slowly.', author: 'Thich Nhat Hanh' },
	{ en: 'The most precious gift we can offer anyone is our attention.', author: 'Thich Nhat Hanh' },
	{ en: 'Walk as if you are kissing the Earth with your feet.', author: 'Thich Nhat Hanh' },
	{ en: 'In mindfulness one is not only restful and happy, but alert and awake.', author: 'Thich Nhat Hanh' },
	{ en: 'Life is available only in the present moment.', author: 'Thich Nhat Hanh' },
	{ en: 'Sometimes your joy is the source of your smile, but sometimes your smile can be the source of your joy.', author: 'Thich Nhat Hanh' },
	{ en: 'The present moment is the only moment available to us, and it is the door to all moments.', author: 'Thich Nhat Hanh' },
	{ en: 'Through deep listening and loving speech, we can help others suffer less.', author: 'Thich Nhat Hanh' },

	// Eckhart Tolle
	{ en: 'Realize deeply that the present moment is all you have.', author: 'Eckhart Tolle' },
	{ en: 'The primary cause of unhappiness is never the situation but your thoughts about it.', author: 'Eckhart Tolle' },
	{ en: 'You are not your mind.', author: 'Eckhart Tolle' },
	{ en: 'Whatever the present moment contains, accept it as if you had chosen it.', author: 'Eckhart Tolle' },
	{ en: 'When you make friends with the present moment, you feel at home no matter where you are.', author: 'Eckhart Tolle' },
	{ en: 'Life is the dancer and you are the dance.', author: 'Eckhart Tolle' },
	{ en: 'Stillness is where creativity and solutions to problems are found.', author: 'Eckhart Tolle' },
	{ en: 'It is not uncommon for people to spend their whole life waiting to start living.', author: 'Eckhart Tolle' },
	{ en: 'The present moment always will have been.', author: 'Eckhart Tolle' },

	// Buddha / Buddhismus
	{ en: 'Peace comes from within. Do not seek it without.', author: 'Buddha' },
	{ en: 'What you think, you become.', author: 'Buddha' },
	{ en: 'Do not dwell in the past, do not dream of the future, concentrate the mind on the present moment.', author: 'Buddha' },
	{ en: 'Every morning we are born again. What we do today is what matters most.', author: 'Buddha' },
	{ en: 'Nothing is forever except change.', author: 'Buddha' },
	{ en: 'The secret of health is to live the present moment wisely and earnestly.', author: 'Buddha' },
	{ en: 'You yourself, as much as anybody in the entire universe, deserve your love and affection.', author: 'Buddha' },
	{ en: 'Holding on to anger is like grasping a hot coal with the intent of throwing it at someone else; you are the one who gets burned.', author: 'Buddha' },
	{ en: 'Thousands of candles can be lit from a single candle, and the life of the candle will not be shortened.', author: 'Buddha' },
	{ en: 'With your thoughts you make the world.', author: 'Buddha' },

	// Marcus Aurelius
	{ en: 'You have power over your mind – not outside events. Realize this, and you will find strength.', author: 'Marcus Aurelius' },
	{ en: 'Very little is needed to make a happy life; it is all within yourself, in your way of thinking.', author: 'Marcus Aurelius' },
	{ en: 'The happiness of your life depends upon the quality of your thoughts.', author: 'Marcus Aurelius' },
	{ en: 'Confine yourself to the present.', author: 'Marcus Aurelius' },
	{ en: 'Waste no more time arguing about what a good person should be. Be one.', author: 'Marcus Aurelius' },
	{ en: 'When you wake up in the morning, think of what a privilege it is to be alive, to breathe, to think, to enjoy, to love.', author: 'Marcus Aurelius' },
	{ en: 'Everything we hear is an opinion, not a fact. Everything we see is a perspective, not the truth.', author: 'Marcus Aurelius' },
	{ en: 'Count the blessings you possess – not the ones you wish for.', author: 'Marcus Aurelius' },

	// Lao Tzu
	{ en: 'To the mind that is still, the whole universe surrenders.', author: 'Lao Tzu' },
	{ en: 'Knowing others is wisdom. Knowing yourself is enlightenment.', author: 'Lao Tzu' },
	{ en: 'Nature does not hurry, yet everything is accomplished.', author: 'Lao Tzu' },
	{ en: 'Silence is a source of great strength.', author: 'Lao Tzu' },
	{ en: 'When I let go of what I am, I become what I might be.', author: 'Lao Tzu' },
	{ en: 'A journey of a thousand miles begins with a single step.', author: 'Lao Tzu' },
	{ en: 'He who knows others is wise. He who knows himself is enlightened.', author: 'Lao Tzu' },
	{ en: 'Act without acting, work without effort.', author: 'Lao Tzu' },

	// Rumi
	{ en: 'Out beyond ideas of wrongdoing and rightdoing, there is a field. I\'ll meet you there.', author: 'Rumi' },
	{ en: 'Yesterday I was clever, so I wanted to change the world. Today I am wise, so I am changing myself.', author: 'Rumi' },
	{ en: 'What you seek is seeking you.', author: 'Rumi' },
	{ en: 'Let silence take you to the core of life.', author: 'Rumi' },
	{ en: 'You are not a drop in the ocean. You are the entire ocean in a drop.', author: 'Rumi' },
	{ en: 'The wound is the place where the light enters you.', author: 'Rumi' },

	// Jon Kabat-Zinn
	{ en: 'Wherever you go, there you are.', author: 'Jon Kabat-Zinn' },
	{ en: 'You can\'t stop the waves, but you can learn to surf.', author: 'Jon Kabat-Zinn' },
	{ en: 'The little things? The little moments? They aren\'t little.', author: 'Jon Kabat-Zinn' },
	{ en: 'Mindfulness means paying attention in a particular way: on purpose, in the present moment, and non-judgmentally.', author: 'Jon Kabat-Zinn' },
	{ en: 'Healing does not mean that the scars disappear – it means integrating them.', author: 'Jon Kabat-Zinn' },

	// Dalai Lama
	{ en: 'Happiness is not something ready-made. It comes from your own actions.', author: 'Dalai Lama' },
	{ en: 'If you can, help others; if you cannot do that, at least do not harm them.', author: 'Dalai Lama' },
	{ en: 'Sleep is the best meditation.', author: 'Dalai Lama' },
	{ en: 'Openness of heart is the sign of true strength.', author: 'Dalai Lama' },

	// Alan Watts
	{ en: 'The real secret of life is to be completely engaged with what you are doing in the here and now.', author: 'Alan Watts' },
	{ en: 'You are an aperture through which the universe is looking at and exploring itself.', author: 'Alan Watts' },
	{ en: 'Muddy water is best cleared by leaving it alone.', author: 'Alan Watts' },
	{ en: 'To have faith is to trust yourself to the water.', author: 'Alan Watts' },

	// Pema Chödrön
	{ en: 'You are the sky. Everything else is just the weather.', author: 'Pema Chödrön' },
	{ en: 'Curiosity is the path. Compassion is the goal.', author: 'Pema Chödrön' },
	{ en: 'Start where you are. Use what you have. Do what you can.', author: 'Pema Chödrön' },

	// Shunryu Suzuki
	{ en: 'In the beginner\'s mind there are many possibilities, but in the expert\'s mind there are few.', author: 'Shunryu Suzuki' },
	{ en: 'Do not meditate to gain enlightenment – meditate to meditate.', author: 'Shunryu Suzuki' },

	// Seneca
	{ en: 'Everything else belongs to others – only time is truly ours.', author: 'Seneca' },
	{ en: 'He who is everywhere is nowhere.', author: 'Seneca' },
	{ en: 'Retire as much as you can into yourself.', author: 'Seneca' },

	// Viktor Frankl
	{ en: 'Between stimulus and response there is a space. In that space is our power to choose our response.', author: 'Viktor Frankl' },

	// Hermann Hesse
	{ en: 'Within you there is a stillness and a sanctuary to which you can retreat at any time and be yourself.', author: 'Hermann Hesse' },

	// Henry David Thoreau
	{ en: 'You must live in the present, launch yourself on every wave, find your eternity in each moment.', author: 'Henry David Thoreau' },
	{ en: 'Go confidently in the direction of your dreams. Live the life you have imagined.', author: 'Henry David Thoreau' },

	// Epictetus
	{ en: 'Men are disturbed not by the things which happen, but by the opinions about the things.', author: 'Epictetus' },
	{ en: 'Make the best use of what is in your power, and take the rest as it happens.', author: 'Epictetus' },

	// Ralph Waldo Emerson
	{ en: 'Write it on your heart that every day is the best day in the year.', author: 'Ralph Waldo Emerson' },

	// Joseph Campbell
	{ en: 'The cave you fear to enter holds the treasure you seek.', author: 'Joseph Campbell' },
];

export function getRandomQuote(): { text: string; author: string } {
	let lastIdx = -1;
	if (typeof localStorage !== 'undefined') {
		lastIdx = parseInt(localStorage.getItem(STORAGE_KEY) ?? '-1');
	}

	let idx: number;
	do {
		idx = Math.floor(Math.random() * quotes.length);
	} while (idx === lastIdx && quotes.length > 1);

	if (typeof localStorage !== 'undefined') {
		localStorage.setItem(STORAGE_KEY, String(idx));
	}

	const q = quotes[idx];
	return { text: q.en, author: q.author };
}
