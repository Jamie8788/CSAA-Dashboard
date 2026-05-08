'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

type Row = {
  id: string;
  slug: string;
  name: string;
  orgType: string;
  regionGroup: string;
  population: number | null;
  completeness: number;
  published: boolean;
  updatedAt: string;
};

export function CommunityListClient({ communities }: { communities: Row[] }) {
  const [q, setQ] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const orgTypes = useMemo(() => Array.from(new Set(communities.map(c => c.orgType))).sort(), [communities]);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return communities.filter(c => {
      if (ql && !(c.name + ' ' + c.regionGroup).toLowerCase().includes(ql)) return false;
      if (orgFilter && c.orgType !== orgFilter) return false;
      if (statusFilter === 'published' && !c.published) return false;
      if (statusFilter === 'draft' && c.published) return false;
      return true;
    });
  }, [communities, q, orgFilter, statusFilter]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs" placeholder="Search by name or region…" value={q} onChange={e => setQ(e.target.value)} />
        <select className="input max-w-xs" value={orgFilter} onChange={e => setOrgFilter(e.target.value)}>
          <option value="">All organization types</option>
          {orgTypes.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <div className="ml-auto flex gap-1">
          {(['all', 'published', 'draft'] as const).map(s => (
            <button key={s} className={`chip ${statusFilter === s ? 'chip-on' : ''}`} onClick={() => setStatusFilter(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-ink/10 bg-paper">
        <table className="w-full text-sm">
          <thead className="bg-paper2/60 text-left">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Region</th>
              <th className="px-4 py-2 text-right font-medium">Population</th>
              <th className="px-4 py-2 font-medium">Documented</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 text-right font-medium">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/5">
            {rows.map(c => (
              <tr key={c.id} className="hover:bg-paper2/40">
                <td className="px-4 py-2">
                  <Link href={`/admin/communities/${c.id}`} className="font-medium hover:text-accent">{c.name}</Link>
                </td>
                <td className="px-4 py-2 text-ink2">{c.orgType}</td>
                <td className="px-4 py-2 text-ink2">{c.regionGroup}</td>
                <td className="px-4 py-2 text-right mono">{c.population?.toLocaleString() || '—'}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <div className="h-1 w-16 overflow-hidden rounded bg-paper3">
                      <div className="h-full bg-ink" style={{ width: `${Math.round(c.completeness * 100)}%` }} />
                    </div>
                    <span className="mono text-[10px] text-ink3">{Math.round(c.completeness * 100)}%</span>
                  </div>
                </td>
                <td className="px-4 py-2">
                  <span className={`pill ${c.published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {c.published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="px-4 py-2 text-right mono text-[11px] text-ink3">
                  {new Date(c.updatedAt).toLocaleDateString('en-CA')}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-ink3">No matches.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
