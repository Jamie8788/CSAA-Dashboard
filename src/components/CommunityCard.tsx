import Link from 'next/link';
import { PILLARS, DIRECTION, isPillarOn } from '@/lib/domain';
import type { CommunityLite } from './AtlasShell';

export function CommunityCard({ c, compact, searchQuery }: { c: CommunityLite; compact?: boolean; searchQuery?: string }) {
  const dir = c.direction || 'AllDirections';
  const dirInfo = DIRECTION[dir];
  const initials = c.name.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

  if (compact) {
    return (
      <Link href={`/community/${c.slug}`} className="flex items-center gap-4 px-2 py-3 hover:bg-paper2/60">
        <div
          className="flex h-10 w-10 flex-none items-center justify-center rounded-md text-xs font-semibold"
          style={{
            background: dir === 'North' ? '#fbf6ec' : dirInfo.color,
            color: dir === 'North' ? '#1a1612' : '#fbf6ec',
            border: dir === 'North' ? '1px solid #8a7c66' : 'none',
          }}
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <div className="serif truncate text-base font-medium">{highlight(c.name, searchQuery)}</div>
            <div className="mono whitespace-nowrap text-[11px] text-ink3">{c.population ? c.population.toLocaleString() : '—'}</div>
          </div>
          <div className="text-xs text-ink2">
            <span>{c.regionGroup}</span>
            {c.orgType !== 'Community' && <span className="ml-2 text-ink3">· {c.orgType}</span>}
          </div>
        </div>
        <div className="flex flex-none gap-0.5">
          {PILLARS.map(p => (
            <span key={p.key} className={`h-2 w-2 rounded-full ${isPillarOn(c, p.key) ? '' : 'opacity-15'}`} style={{ background: p.color }} />
          ))}
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/community/${c.slug}`} className="card relative flex flex-col p-5">
      <div className="flex items-start gap-3">
        <div
          className="flex h-12 w-12 flex-none items-center justify-center rounded-md text-sm font-semibold"
          style={{
            background: dir === 'North' ? '#fbf6ec' : dirInfo.color,
            color: dir === 'North' ? '#1a1612' : '#fbf6ec',
            border: dir === 'North' ? '1px solid #8a7c66' : 'none',
          }}
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="serif text-lg font-medium leading-tight">{highlight(c.name, searchQuery)}</div>
          <div className="mt-0.5 text-xs text-ink2">
            <span>{dirInfo.label.split(' · ')[0]}</span>
            <span className="mx-1.5 text-ink3">·</span>
            <span>{c.regionGroup}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="mono text-[11px] uppercase tracking-wider text-ink3">Pop</span>
        <span className="serif text-lg font-medium">{c.population != null ? c.population.toLocaleString() : '—'}</span>
        {c.orgType !== 'Community' && <span className="pill ml-auto">{c.orgType}</span>}
      </div>

      <div className="mt-3 flex flex-wrap gap-1">
        {PILLARS.map(p => (
          <span
            key={p.key}
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px]"
            style={{
              borderColor: isPillarOn(c, p.key) ? p.color : 'rgba(26,22,18,0.1)',
              color: isPillarOn(c, p.key) ? p.color : '#8a7c66',
              background: isPillarOn(c, p.key) ? `${p.color}10` : 'transparent',
            }}
          >
            {p.icon} {p.label.split(' ')[0]}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3">
        <div className="flex items-center gap-2">
          <div className="h-1 w-24 overflow-hidden rounded bg-paper3">
            <div className="h-full bg-ink" style={{ width: `${Math.round(c.completeness * 100)}%` }} />
          </div>
          <span className="mono text-[10px] text-ink3">{Math.round(c.completeness * 100)}% documented</span>
        </div>
        <span className="text-xs text-ink2">View →</span>
      </div>
    </Link>
  );
}

function highlight(text: string, q?: string) {
  if (!q || q.length < 2) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-yellow-100 px-0.5">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
