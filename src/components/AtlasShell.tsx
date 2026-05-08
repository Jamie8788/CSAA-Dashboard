'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PILLARS, POP_BUCKETS, ORG_TYPES, REGION_KEYS, DIR_KEYS, DIRECTION, popBucket, isPillarOn, type PillarKey } from '@/lib/domain';
import { CommunityCard } from './CommunityCard';
import { Hero } from './Hero';

export type CommunityLite = {
  id: string;
  slug: string;
  name: string;
  orgType: string;
  regionGroup: string;
  direction: string | null;
  population: number | null;
  hasPhysical: boolean;
  hasMental: boolean;
  hasSpiritual: boolean;
  hasEmotional: boolean;
  hasYouth: boolean;
  hasSurvivors: boolean;
  completeness: number;
  imageUrl: string | null;
  website: string | null;
};

export function AtlasShell({ communities }: { communities: CommunityLite[] }) {
  const [search, setSearch] = useState('');
  const [regions, setRegions] = useState<Set<string>>(new Set());
  const [orgTypes, setOrgTypes] = useState<Set<string>>(new Set());
  const [pops, setPops] = useState<Set<string>>(new Set());
  const [pillars, setPillars] = useState<Set<PillarKey>>(new Set());
  const [directions, setDirections] = useState<Set<string>>(new Set());
  const [hasYouth, setHasYouth] = useState(false);
  const [hasSurvivor, setHasSurvivor] = useState(false);
  const [completeOnly, setCompleteOnly] = useState(false);
  const [sort, setSort] = useState<'name' | 'pop' | 'complete'>('name');
  const [mode, setMode] = useState<'grid' | 'list'>('grid');

  // Hydrate from URL hash
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.hash.slice(1));
    if (p.get('q')) setSearch(p.get('q')!);
    if (p.get('r')) setRegions(new Set(p.get('r')!.split(',').filter(Boolean)));
    if (p.get('o')) setOrgTypes(new Set(p.get('o')!.split(',').filter(Boolean)));
    if (p.get('p')) setPops(new Set(p.get('p')!.split(',').filter(Boolean)));
    if (p.get('s')) setPillars(new Set(p.get('s')!.split(',').filter(Boolean) as PillarKey[]));
    if (p.get('d')) setDirections(new Set(p.get('d')!.split(',').filter(Boolean)));
    if (p.get('y') === '1') setHasYouth(true);
    if (p.get('sv') === '1') setHasSurvivor(true);
    if (p.get('c') === '1') setCompleteOnly(true);
  }, []);

  // Sync to URL
  useEffect(() => {
    const p = new URLSearchParams();
    if (search) p.set('q', search);
    if (regions.size) p.set('r', [...regions].join(','));
    if (orgTypes.size) p.set('o', [...orgTypes].join(','));
    if (pops.size) p.set('p', [...pops].join(','));
    if (pillars.size) p.set('s', [...pillars].join(','));
    if (directions.size) p.set('d', [...directions].join(','));
    if (hasYouth) p.set('y', '1');
    if (hasSurvivor) p.set('sv', '1');
    if (completeOnly) p.set('c', '1');
    const str = p.toString();
    const newHash = str ? '#' + str : '';
    if (window.location.hash !== newHash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search + newHash);
    }
  }, [search, regions, orgTypes, pops, pillars, directions, hasYouth, hasSurvivor, completeOnly]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = communities.filter(c => {
      if (q) {
        const hay = (c.name + ' ' + c.regionGroup + ' ' + c.orgType).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (regions.size && !regions.has(c.regionGroup) && ![...regions].some(r => c.regionGroup.includes(r))) return false;
      if (orgTypes.size && !orgTypes.has(c.orgType)) return false;
      if (directions.size && !directions.has(c.direction || 'AllDirections')) return false;
      if (pops.size) {
        const b = popBucket(c.population);
        if (!b || !pops.has(b)) return false;
      }
      if (pillars.size) {
        for (const p of pillars) if (!isPillarOn(c, p)) return false;
      }
      if (hasYouth && !c.hasYouth) return false;
      if (hasSurvivor && !c.hasSurvivors) return false;
      if (completeOnly && c.completeness < 0.7) return false;
      return true;
    });
    list.sort((a, b) => {
      if (sort === 'name') return a.name.trim().localeCompare(b.name.trim());
      if (sort === 'pop') return (b.population || 0) - (a.population || 0);
      return b.completeness - a.completeness;
    });
    return list;
  }, [communities, search, regions, orgTypes, pops, pillars, directions, hasYouth, hasSurvivor, completeOnly, sort]);

  const counts = useMemo(() => {
    const r: Record<string, number> = {};
    const o: Record<string, number> = {};
    const p: Record<string, number> = {};
    const d: Record<string, number> = {};
    communities.forEach(c => {
      r[c.regionGroup] = (r[c.regionGroup] || 0) + 1;
      o[c.orgType] = (o[c.orgType] || 0) + 1;
      d[c.direction || 'AllDirections'] = (d[c.direction || 'AllDirections'] || 0) + 1;
    });
    POP_BUCKETS.forEach(b => { p[b.key] = communities.filter(c => b.test(c.population)).length; });
    return { r, o, p, d };
  }, [communities]);

  const totalCommunities = communities.filter(c => c.orgType === 'Community').length;
  const totalOrgs = communities.length - totalCommunities;
  const grandPop = communities.reduce((s, c) => s + (c.population || 0), 0);
  const totalPop = filtered.reduce((s, c) => s + (c.population || 0), 0);

  function toggle<T>(setter: (s: Set<T>) => void, current: Set<T>, key: T) {
    const next = new Set(current);
    next.has(key) ? next.delete(key) : next.add(key);
    setter(next);
  }

  function clearAll() {
    setSearch(''); setRegions(new Set()); setOrgTypes(new Set()); setPops(new Set());
    setPillars(new Set()); setDirections(new Set()); setHasYouth(false); setHasSurvivor(false); setCompleteOnly(false);
  }

  function shareLink() {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href).then(() => {
        alert('Link copied — paste anywhere to restore this view');
      });
    }
  }

  const anyFilters = search || regions.size || orgTypes.size || pops.size || pillars.size || directions.size || hasYouth || hasSurvivor || completeOnly;

  return (
    <div>
      <Hero totalCommunities={totalCommunities} totalOrgs={totalOrgs} grandPop={grandPop} filtered={filtered.length} total={communities.length} />

      <div className="mx-auto max-w-7xl gap-8 px-6 py-8 md:grid md:grid-cols-[280px_1fr]">
        <aside className="space-y-6 md:sticky md:top-4 md:self-start">
          <div>
            <input
              className="input"
              placeholder="Search communities, services…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <FilterBlock label="Sacred direction" onClear={directions.size ? () => setDirections(new Set()) : undefined}>
            <div className="space-y-1">
              {DIR_KEYS.map(d => (
                <ToggleRow
                  key={d}
                  active={directions.has(d)}
                  onClick={() => toggle(setDirections, directions, d)}
                  count={counts.d[d] || 0}
                  swatch={DIRECTION[d].color}
                  label={DIRECTION[d].label}
                />
              ))}
            </div>
          </FilterBlock>

          <FilterBlock label="Service pillar" onClear={pillars.size ? () => setPillars(new Set()) : undefined}>
            <div className="flex flex-wrap gap-1.5">
              {PILLARS.map(p => (
                <button
                  key={p.key}
                  className={`chip ${pillars.has(p.key) ? 'chip-on' : ''}`}
                  onClick={() => toggle(setPillars, pillars, p.key)}
                >
                  <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} />
                  {p.icon} {p.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </FilterBlock>

          <FilterBlock label="Population" onClear={pops.size ? () => setPops(new Set()) : undefined}>
            <div className="flex flex-wrap gap-1.5">
              {POP_BUCKETS.map(b => (
                <button
                  key={b.key}
                  className={`chip ${pops.has(b.key) ? 'chip-on' : ''}`}
                  onClick={() => toggle(setPops, pops, b.key)}
                >
                  {b.label}<span className="ml-1 text-ink3">{counts.p[b.key]}</span>
                </button>
              ))}
            </div>
          </FilterBlock>

          <FilterBlock label="Sub-region" onClear={regions.size ? () => setRegions(new Set()) : undefined}>
            <div className="flex flex-wrap gap-1.5">
              {REGION_KEYS.filter(r => Object.keys(counts.r).some(k => k.includes(r))).map(r => (
                <button
                  key={r}
                  className={`chip ${regions.has(r) ? 'chip-on' : ''}`}
                  onClick={() => toggle(setRegions, regions, r)}
                >
                  {r}<span className="ml-1 text-ink3">{Object.entries(counts.r).filter(([k]) => k.includes(r)).reduce((s,[,v]) => s+v,0)}</span>
                </button>
              ))}
            </div>
          </FilterBlock>

          <FilterBlock label="Organization type" onClear={orgTypes.size ? () => setOrgTypes(new Set()) : undefined}>
            <div className="space-y-1">
              {ORG_TYPES.filter(o => counts.o[o]).map(o => (
                <ToggleRow
                  key={o}
                  active={orgTypes.has(o)}
                  onClick={() => toggle(setOrgTypes, orgTypes, o)}
                  count={counts.o[o] || 0}
                  label={o}
                />
              ))}
            </div>
          </FilterBlock>

          <FilterBlock label="Programming">
            <div className="space-y-1">
              <ToggleRow active={hasYouth} onClick={() => setHasYouth(!hasYouth)} count={communities.filter(c => c.hasYouth).length} label="Has youth programming" />
              <ToggleRow active={hasSurvivor} onClick={() => setHasSurvivor(!hasSurvivor)} count={communities.filter(c => c.hasSurvivors).length} label="Has survivor support" />
              <ToggleRow active={completeOnly} onClick={() => setCompleteOnly(!completeOnly)} count={communities.filter(c => c.completeness >= 0.7).length} label="Substantially documented" />
            </div>
          </FilterBlock>

          <div className="space-y-2">
            {anyFilters && <button className="btn w-full" onClick={clearAll}>✕ Clear all filters</button>}
            <button className="btn w-full" onClick={shareLink}>↗ Share this view</button>
            <Link href="/admin" className="btn w-full justify-center">⚙ Admin</Link>
          </div>
        </aside>

        <main>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-3">
            <div className="text-sm text-ink2">
              <span className="serif text-2xl font-medium text-ink">{filtered.length}</span> of {communities.length}
              {totalPop > 0 && <span className="mono ml-3 text-[11px] uppercase tracking-wider text-ink3">≈ {totalPop.toLocaleString()} people</span>}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-ink3">Sort:</span>
              <button className={`chip ${sort === 'name' ? 'chip-on' : ''}`} onClick={() => setSort('name')}>A–Z</button>
              <button className={`chip ${sort === 'pop' ? 'chip-on' : ''}`} onClick={() => setSort('pop')}>Population</button>
              <button className={`chip ${sort === 'complete' ? 'chip-on' : ''}`} onClick={() => setSort('complete')}>Documented</button>
              <span className="ml-2 inline-flex overflow-hidden rounded-md border border-ink/15">
                <button className={`px-2 py-1 ${mode === 'grid' ? 'bg-ink text-paper' : 'bg-paper text-ink'}`} onClick={() => setMode('grid')}>Grid</button>
                <button className={`px-2 py-1 ${mode === 'list' ? 'bg-ink text-paper' : 'bg-paper text-ink'}`} onClick={() => setMode('list')}>List</button>
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-md border border-dashed border-ink/20 p-10 text-center text-ink2">
              No communities match these filters.
              <button className="btn ml-3" onClick={clearAll}>Clear filters</button>
            </div>
          ) : (
            <div className={mode === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'flex flex-col divide-y divide-ink/10'}>
              {filtered.map(c => (
                <CommunityCard key={c.id} c={c} compact={mode === 'list'} searchQuery={search} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function FilterBlock({ label, onClear, children }: { label: string; onClear?: () => void; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="mono text-[10px] uppercase tracking-wider text-ink2">{label}</span>
        {onClear && <button className="text-[10px] uppercase text-ink3 hover:text-accent" onClick={onClear}>clear</button>}
      </div>
      {children}
    </div>
  );
}

function ToggleRow({ active, onClick, count, label, swatch }: { active: boolean; onClick: () => void; count: number; label: string; swatch?: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-md border px-2 py-1.5 text-left text-xs transition ${active ? 'border-ink bg-ink text-paper' : 'border-ink/10 bg-paper hover:bg-paper2'}`}
    >
      <span className="flex items-center gap-2">
        {swatch && <span className="inline-block h-3 w-1 rounded-sm" style={{ background: swatch }} />}
        <span>{label}</span>
      </span>
      <span className={`mono text-[10px] ${active ? 'text-paper2' : 'text-ink3'}`}>{count}</span>
    </button>
  );
}
