export const PILLARS = [
  { key: 'physical' as const, label: 'Physical health', icon: '◉', color: '#d4a017' },
  { key: 'mental' as const, label: 'Mental health', icon: '◐', color: '#a93226' },
  { key: 'spiritual' as const, label: 'Spiritual support', icon: '✦', color: '#3a4a3f' },
  { key: 'emotional' as const, label: 'Emotional support', icon: '♡', color: '#7a4f8c' },
];

export type PillarKey = (typeof PILLARS)[number]['key'];

export const POP_BUCKETS = [
  { key: 'tiny', label: '< 250', test: (n: number | null | undefined) => n != null && n > 0 && n < 250 },
  { key: 'small', label: '250–999', test: (n: number | null | undefined) => n != null && n >= 250 && n < 1000 },
  { key: 'medium', label: '1k–5k', test: (n: number | null | undefined) => n != null && n >= 1000 && n < 5000 },
  { key: 'large', label: '5k+', test: (n: number | null | undefined) => n != null && n >= 5000 },
];

export const REGION_KEYS = ['Pilot', 'Algoma', 'East', 'South', 'West', 'North'];
export const DIR_KEYS = ['East', 'South', 'West', 'North', 'AllDirections'] as const;

export const DIRECTION: Record<string, { label: string; color: string }> = {
  East: { label: 'East · Spring', color: '#d4a017' },
  South: { label: 'South · Summer', color: '#a93226' },
  West: { label: 'West · Autumn', color: '#3a4a3f' },
  North: { label: 'North · Winter', color: '#fbf6ec' },
  AllDirections: { label: 'All Directions', color: '#5b4f3d' },
};

export const ORG_TYPES = [
  'Community',
  'Health Authority',
  'Indigenous Organization',
  'Friendship Centre',
  'Child & Family Services',
  'Umbrella Organization',
];

export function popBucket(n: number | null | undefined): string | null {
  for (const b of POP_BUCKETS) if (b.test(n)) return b.key;
  return null;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function NA(v: unknown): boolean {
  if (v == null) return true;
  if (typeof v !== 'string') return false;
  const t = v.trim().toLowerCase();
  return t === '' || t === 'n/a' || t === 'none' || t === 'tbd';
}

export function isPillarOn(c: { hasPhysical: boolean; hasMental: boolean; hasSpiritual: boolean; hasEmotional: boolean }, p: PillarKey): boolean {
  if (p === 'physical') return c.hasPhysical;
  if (p === 'mental') return c.hasMental;
  if (p === 'spiritual') return c.hasSpiritual;
  return c.hasEmotional;
}

// Cardinal direction from regionGroup (matches legacy mapping)
export function deriveDirection(regionGroup: string): string {
  const r = regionGroup.toLowerCase();
  if (r.includes('east')) return 'East';
  if (r.includes('south')) return 'South';
  if (r.includes('west')) return 'West';
  if (r.includes('north') || r.includes('pilot') || r.includes('algoma')) return 'North';
  return 'AllDirections';
}

export function regionKey(regionGroup: string): string {
  const r = regionGroup.toLowerCase();
  if (r.includes('pilot')) return 'Pilot';
  if (r.includes('algoma')) return 'Algoma';
  if (r.includes('east')) return 'East';
  if (r.includes('south')) return 'South';
  if (r.includes('west')) return 'West';
  if (r.includes('north')) return 'North';
  return regionGroup;
}
