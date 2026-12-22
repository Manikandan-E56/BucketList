export const STORAGE_KEY = '@bucketlist_destinations';

export const CATEGORIES = [
  {
    id: 'place',
    label: 'Place',
    pluralLabel: 'Places',
    icon: '📍',
    color: '#0F6539',
    bg: '#E8F4EC',
    border: '#B7E5CF',
    titleLabel: 'Destination Name',
    placeholderTitle: 'e.g. Uluwatu, Bali',
    placeholderDesc: 'e.g. Sunset cliff walks, ocean temples, and local food...',
  },
  {
    id: 'moment',
    label: 'Special Moment',
    pluralLabel: 'Special Moments',
    icon: '✨',
    color: '#9D174D',
    bg: '#FCE7F3',
    border: '#FBCFE8',
    titleLabel: 'Special Moment Title',
    placeholderTitle: 'e.g. Watch the Northern Lights',
    placeholderDesc: 'e.g. Cozy under the arctic sky, sharing hot cocoa...',
  },
  {
    id: 'adventure',
    label: 'Adventure',
    pluralLabel: 'Adventures',
    icon: '🪂',
    color: '#B45309',
    bg: '#FEF3C7',
    border: '#FDE68A',
    titleLabel: 'Adventure Title',
    placeholderTitle: 'e.g. Hot Air Balloon at Sunrise',
    placeholderDesc: 'e.g. Float above the valleys during golden hour...',
  },
  {
    id: 'goal',
    label: 'Life Goal',
    pluralLabel: 'Life Goals',
    icon: '🎯',
    color: '#1D4ED8',
    bg: '#DBEAFE',
    border: '#BFDBFE',
    titleLabel: 'Goal / Milestone Title',
    placeholderTitle: 'e.g. Run a Full Marathon',
    placeholderDesc: 'e.g. Train consistently and cross the finish line...',
  },
  {
    id: 'event',
    label: 'Event',
    pluralLabel: 'Events',
    icon: '🎟️',
    color: '#6D28D9',
    bg: '#EDE9FE',
    border: '#DDD6FE',
    titleLabel: 'Event / Experience Title',
    placeholderTitle: 'e.g. See Favorite Artist Live',
    placeholderDesc: 'e.g. Sing every song with best friends...',
  },
];

export const STATUS_CONFIG = {
  planning: { bg: '#80CAFF', text: '#004A8F', label: 'Planning' },
  completed: { bg: '#2A8B56', text: '#FFFFFF', label: 'Completed' },
  wishlist: { bg: '#EAEAEA', text: '#444444', label: 'Wishlist' },
};

export const COMPANION_PRESETS = ['Solo', 'Partner', 'Family', 'Friends', 'Pet'];

export const TIMELINE_PRESETS = ['Anytime', 'This Year', 'Summer', 'Birthday', 'Anniversary'];

export const VIBE_TAGS = [
  'Milestone',
  'Romantic',
  'Thrilling',
  'Peaceful',
  'Celebration',
  'Food & Culture',
  'Once in a Lifetime',
  'Nature',
];

export const QUICK_COVERS = {
  place: [
    {
      label: 'Bali Cliffs',
      url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Kyoto',
      url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Swiss Alps',
      url: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Santorini',
      url: 'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=800&q=80',
    },
  ],
  moment: [
    {
      label: 'Northern Lights',
      url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Sunset Toast',
      url: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Stargazing',
      url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Beach Bonfire',
      url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    },
  ],
  adventure: [
    {
      label: 'Hot Air Balloon',
      url: 'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Mountain Peak',
      url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Ocean Dive',
      url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80',
    },
  ],
  goal: [
    {
      label: 'Marathon',
      url: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Creative Studio',
      url: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Graduation',
      url: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=800&q=80',
    },
  ],
  event: [
    {
      label: 'Live Concert',
      url: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Lantern Festival',
      url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: 'Fine Dining',
      url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
    },
  ],
};

export const DEFAULT_COVER_IMAGE =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80';

export function getCategoryConfig(category) {
  if (!category) return CATEGORIES[0];
  const normalized = String(category).trim().toLowerCase();
  return (
    CATEGORIES.find(
      (c) =>
        c.id === normalized ||
        c.label.toLowerCase() === normalized ||
        c.pluralLabel.toLowerCase() === normalized,
    ) || CATEGORIES[0]
  );
}

export function getItemTitle(item) {
  return item?.title || item?.destinationName || 'Untitled';
}

export function getItemImage(item) {
  if (item?.image || item?.photoUrl) return item.image || item.photoUrl;
  const cat = getCategoryConfig(item?.category);
  const covers = QUICK_COVERS[cat.id];
  if (covers && covers.length > 0) return covers[0].url;
  return DEFAULT_COVER_IMAGE;
}

export function getItemLocationLabel(item) {
  return [item?.city, item?.country].filter(Boolean).join(', ');
}

export function getItemSubtitle(item) {
  const loc = getItemLocationLabel(item);
  if (loc) return loc;
  const parts = [];
  if (item?.companions) parts.push(`With ${item.companions}`);
  if (item?.targetDate) parts.push(item.targetDate);
  if (parts.length > 0) return parts.join(' · ');
  return getCategoryConfig(item?.category).label;
}

export function computeItemProgress(item) {
  const status = (item?.status || 'Planning').toLowerCase();
  if (status === 'completed') return 100;
  if (Array.isArray(item?.checklist) && item.checklist.length > 0) {
    const done = item.checklist.filter((step) => step.done).length;
    return Math.round((done / item.checklist.length) * 100);
  }
  if (typeof item?.progress === 'number') return item.progress;
  return status === 'planning' ? 25 : 0;
}

export function formatFriendlyDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatLongDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
