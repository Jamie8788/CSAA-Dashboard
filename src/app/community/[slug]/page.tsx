import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { PILLARS, DIRECTION, isPillarOn, NA } from '@/lib/domain';

export const dynamic = 'force-dynamic';

export default async function CommunityPage({ params }: { params: { slug: string } }) {
  const c = await prisma.community.findUnique({
    where: { slug: params.slug },
    include: { staff: { orderBy: { order: 'asc' } } },
  });
  if (!c || !c.published) return notFound();

  const dir = c.direction || 'AllDirections';
  const dirInfo = DIRECTION[dir];
  const initials = c.name.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

  return (
    <div className="min-h-screen">
      <div className="border-b border-ink/10 bg-paper2/40">
        <div className="mx-auto max-w-4xl px-6 py-6">
          <Link href="/" className="mono text-[11px] uppercase tracking-wider text-ink2 hover:text-accent">← Atlas</Link>
        </div>
      </div>

      <article className="mx-auto max-w-4xl px-6 py-10">
        <header className="flex items-start gap-5 border-b border-ink/10 pb-8">
          <div
            className="flex h-20 w-20 flex-none items-center justify-center rounded-lg text-2xl font-semibold"
            style={{
              background: dir === 'North' ? '#fbf6ec' : dirInfo.color,
              color: dir === 'North' ? '#1a1612' : '#fbf6ec',
              border: dir === 'North' ? '1px solid #8a7c66' : 'none',
            }}
          >
            {initials}
          </div>
          <div className="flex-1">
            <div className="mono text-[11px] uppercase tracking-wider text-ink2">
              {dirInfo.label} · {c.regionGroup}
            </div>
            <h1 className="serif mt-1 text-4xl font-medium leading-tight">{c.name}</h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-ink2">
              <span><span className="text-ink3">Population</span> <span className="serif text-lg text-ink">{c.population?.toLocaleString() || '—'}</span></span>
              <span><span className="text-ink3">Type</span> {c.orgType}</span>
              {c.website && (
                <a href={c.website} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  {c.website.replace(/^https?:\/\//, '').replace(/\/$/, '')} ↗
                </a>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {PILLARS.map(p => (
                <span
                  key={p.key}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs"
                  style={{
                    borderColor: isPillarOn(c, p.key) ? p.color : 'rgba(26,22,18,0.1)',
                    color: isPillarOn(c, p.key) ? p.color : '#8a7c66',
                    background: isPillarOn(c, p.key) ? `${p.color}10` : 'transparent',
                  }}
                >
                  {p.icon} {p.label}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className="mt-8 space-y-8">
          {PILLARS.map(p => {
            const value = c[p.key as 'physical' | 'mental' | 'spiritual' | 'emotional'];
            if (NA(value)) return null;
            return (
              <Section key={p.key} title={p.label} accent={p.color} icon={p.icon}>
                {value as string}
              </Section>
            );
          })}

          {!NA(c.youth) && <Section title="Youth programming">{c.youth!}</Section>}
          {!NA(c.survivors) && <Section title="Survivor support">{c.survivors!}</Section>}
          {!NA(c.connect) && <Section title="Connecting survivors & youth">{c.connect!}</Section>}
          {!NA(c.strategicPlan) && <Section title="Strategic plan">{c.strategicPlan!}</Section>}
          {!NA(c.notes) && <Section title="Notes">{c.notes!}</Section>}

          {c.staff.length > 0 && (
            <Section title="Direct contacts">
              <ul className="not-prose grid gap-3 sm:grid-cols-2">
                {c.staff.map(s => (
                  <li key={s.id} className="rounded-md border border-ink/10 bg-paper2/40 p-3">
                    <div className="font-medium">{s.name}</div>
                    {s.role && <div className="text-xs text-ink2">{s.role}</div>}
                    {s.phone && <div className="mono mt-1 text-xs">{s.phone}{s.ext && ` ext. ${s.ext}`}</div>}
                    {s.email && <a href={`mailto:${s.email}`} className="mono text-xs text-accent hover:underline">{s.email}</a>}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {!NA(c.contacts) && c.staff.length === 0 && (
            <Section title="Contacts (raw)">
              <pre className="whitespace-pre-wrap font-sans text-sm">{c.contacts}</pre>
            </Section>
          )}
        </div>

        <footer className="mt-12 border-t border-ink/10 pt-4">
          <div className="flex items-center gap-3">
            <div className="h-1 w-32 overflow-hidden rounded bg-paper3">
              <div className="h-full bg-ink" style={{ width: `${Math.round(c.completeness * 100)}%` }} />
            </div>
            <span className="mono text-[11px] text-ink3">{Math.round(c.completeness * 100)}% documented</span>
          </div>
        </footer>
      </article>
    </div>
  );
}

function Section({ title, accent, icon, children }: { title: string; accent?: string; icon?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="serif mb-2 flex items-center gap-2 text-xl font-medium" style={accent ? { color: accent } : undefined}>
        {icon && <span>{icon}</span>}
        {title}
      </h2>
      <div className="prose prose-sm max-w-none text-ink2">
        {typeof children === 'string' ? <p className="whitespace-pre-line">{children}</p> : children}
      </div>
    </section>
  );
}
