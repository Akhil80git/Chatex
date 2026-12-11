import { useState } from 'react';

type EmojiCategoryId = 'popular' | 'love' | 'funny' | 'daily';

interface EmojiCategory {
  id: EmojiCategoryId;
  icon: string;
  label: string;
  emojis: string[];
}

const DAILY_EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'popular',
    icon: '🔥',
    label: 'Popular',
    emojis: [
      '😂', '🤣', '💀', '😭', '❤️', '😍',
      '🥺', '🔥', '✨', '🤡', '😜', '🤪',
      '😎', '🥰', '😊', '😏', '🫣', '🤭',
      '🤯', '😤', '🫠', '🫡', '🙈', '💯',
      '🤔', '😴', '🥳', '🤗', '😌', '👀',
    ],
  },
  {
    id: 'funny',
    icon: '🤣',
    label: 'Funny',
    emojis: [
      '😂', '🤣', '💀', '☠️', '🤡', '💩',
      '😜', '🤪', '😝', '😛', '🤑', '🤠',
      '😏', '😒', '🙄', '😬', '🤥', '🤓',
      '🥸', '😎', '🧐', '🤨', '😕', '😵‍💫',
      '🤯', '🥴', '🤢', '🤮', '🤧', '🥵',
      '🥶', '😱', '😨', '😰', '😥', '😓',
      '😤', '😡', '🤬', '😈', '👿', '🫣',
      '🤭', '🤫', '🫢', '🥱', '😴', '🫠',
      '🫡', '😶‍🌫️', '🫥', '😵', '😲', '😳',
      '🙈', '🙉', '🙊', '🐒', '🐸', '🐶',
      '🐱', '😹', '🙀', '😼', '👻', '👽',
      '🤖', '🎃', '🤦‍♂️', '🤦‍♀️', '🤷‍♂️', '🤷‍♀️',
      '💃', '🕺', '👀', '💅', '🍿', '🧠',
    ],
  },
  {
    id: 'love',
    icon: '❤️‍🔥',
    label: 'Love',
    emojis: [
      '❤️', '❤️‍🔥', '😘', '😍', '🥰', '💕',
      '💖', '💘', '💝', '🫶', '🥹', '🥺',
      '🌹', '💋', '🫂', '🤗', '🤍', '🖤',
      '💜', '💓', '💗', '😇', '🤩', '💐',
      '🦋', '💫', '✨', '🫠', '🫣', '💔',
    ],
  },
  {
    id: 'daily',
    icon: '☕',
    label: 'Daily',
    emojis: [
      '👍', '👎', '🙏', '👋', '👏', '🤝',
      '👌', '🤌', '✌️', '🤞', '🤟', '🤙',
      '💪', '🫶', '☝️', '👇', '☕', '🍵',
      '🍕', '🍔', '🍟', '🍦', '🍫', '🎂',
      '🎉', '🎊', '🎈', '🎁', '🌙', '☀️',
      '🌧️', '🌈', '🎵', '🎧', '🚀', '⚡',
    ],
  },
];

/**
 * Counts grapheme emojis if the text consists strictly of emojis and whitespace.
 * Returns 0 if the text contains any regular letters, numbers, or punctuation.
 */
export function getEmojiOnlyCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;

  // Reject any ASCII letters, digits, Devanagari, or common punctuation fast
  if (/[a-zA-Z0-9\u0900-\u097F.,!?;:'"()\-_/\\@#$%^&*+=<>[\]{}|~`]/.test(trimmed)) {
    return 0;
  }

  const withoutSpaces = trimmed.replace(/\s+/g, '');
  if (!withoutSpaces) return 0;

  let graphemes: string[];
  const IntlWithSegmenter = Intl as unknown as {
    Segmenter?: new (
      locales?: string,
      options?: { granularity: 'grapheme' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  };

  if (typeof IntlWithSegmenter.Segmenter === 'function') {
    const segmenter = new IntlWithSegmenter.Segmenter(undefined, { granularity: 'grapheme' });
    graphemes = Array.from(segmenter.segment(withoutSpaces), (s) => s.segment);
  } else {
    graphemes = Array.from(withoutSpaces);
  }

  const emojiRegex = /\p{Extended_Pictographic}/u;
  const allEmoji = graphemes.every((g) => emojiRegex.test(g));
  return allEmoji ? graphemes.length : 0;
}

interface EmojiPickerProps {
  isOpen: boolean;
  sendMode: 'big' | 'insert';
  onChangeSendMode: (mode: 'big' | 'insert') => void;
  onSelectEmoji: (emoji: string) => void;
}

export function EmojiPicker({
  isOpen,
  sendMode,
  onChangeSendMode,
  onSelectEmoji,
}: EmojiPickerProps) {
  const [activeCategory, setActiveCategory] = useState<EmojiCategoryId>('funny');

  if (!isOpen) return null;

  const current =
    DAILY_EMOJI_CATEGORIES.find((cat) => cat.id === activeCategory) || DAILY_EMOJI_CATEGORIES[0];

  return (
    <div
      role="dialog"
      aria-label="Emoji picker"
      className="absolute bottom-full left-0 z-50 mb-2.5 w-[min(352px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-700/90 dark:bg-[#171F2B]"
    >
      {/* Category Tabs + Big Send / Type Switch */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-2.5 py-2 dark:border-slate-800">
        <div className="flex items-center gap-0.5">
          {DAILY_EMOJI_CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                title={cat.label}
                aria-label={cat.label}
                className={`flex h-9 items-center gap-1 rounded-lg px-2 text-[18px] transition-colors ${
                  active
                    ? 'bg-teal-700/12 ring-1 ring-teal-600/30 dark:bg-teal-500/20 dark:ring-teal-400/30'
                    : 'opacity-70 hover:bg-slate-100 hover:opacity-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{cat.icon}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onChangeSendMode('big')}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              sendMode === 'big'
                ? 'bg-teal-700 text-white shadow-2xs dark:bg-teal-600'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Mega
          </button>
          <button
            type="button"
            onClick={() => onChangeSendMode('insert')}
            className={`rounded-md px-2 py-1 transition-colors ${
              sendMode === 'insert'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Add
          </button>
        </div>
      </div>

      {/* Curated Large Scrollable Emoji Grid */}
      <div className="chat-scroll grid max-h-64 grid-cols-5 gap-1.5 overflow-y-auto p-2.5">
        {current.emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelectEmoji(emoji)}
            className="flex h-13 w-full items-center justify-center rounded-xl text-[34px] leading-none transition-transform duration-100 hover:scale-125 hover:bg-slate-100 active:scale-90 dark:hover:bg-slate-800"
            aria-label={`Emoji ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
