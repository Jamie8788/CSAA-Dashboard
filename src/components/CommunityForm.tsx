'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { ORG_TYPES, REGION_KEYS, DIR_KEYS, slugify } from '@/lib/domain';

type Staff = {
  id?: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  ext: string | null;
  notes?: string | null;
  order: number;
};

type Initial = {
  id?: string;
  slug?: string;
  name?: string;
  section?: string | null;
  orgType?: string;
  regionGroup?: string;
  regionGroups?: string | null;
  direction?: string | null;
  population?: number | null;
  populationRaw?: string | null;
  popInfo?: string | null;
  website?: string | null;
  contacts?: string | null;
  physical?: string | null;
  mental?: string | null;
  spiritual?: string | null;
  emotional?: string | null;
  survivors?: string | null;
  youth?: string | null;
  connect?: string | null;
  strategicPlan?: string | null;
  agm?: string | null;
  financials?: string | null;
  notes?: string | null;
  hasPhysical?: boolean;
  hasMental?: boolean;
  hasSpiritual?: boolean;
  hasEmotional?: boolean;
  hasSurvivors?: boolean;
  hasYouth?: boolean;
  completeness?: number;
  lat?: number | null;
  lng?: number | null;
  imageUrl?: string | null;
  published?: boolean;
  staff?: Staff[];
};

type Props = {
  mode: 'create' | 'edit';
  initial?: Initial;
};

export function CommunityForm({ mode, initial = {} }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<Initial>({
    name: '',
    orgType: 'Community',
    regionGroup: 'Pilot',
    direction: 'AllDirections',
    population: null,
    published: true,
    hasPhysical: false,
    hasMental: false,
    hasSpiritual: false,
    hasEmotional: false,
    hasSurvivors: false,
    hasYouth: false,
    completeness: 0,
    ...initial,
  });
  const [staff, setStaff] = useState<Staff[]>(initial.staff || []);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  function set<K extends keyof Initial>(key: K, value: Initial[K]) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = { ...form, staff };
    const url = mode === 'create' ? '/api/admin/communities' : `/api/admin/communities/${initial.id}`;
    const method = mode === 'create' ? 'POST' : 'PUT';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || 'Save failed');
      return;
    }
    const j = await res.json();
    router.push(`/admin/communities/${j.id}`);
    router.refresh();
  }

  async function onDelete() {
    if (!initial.id) return;
    if (!confirm(`Delete "${form.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    const res = await fetch(`/api/admin/communities/${initial.id}`, { method: 'DELETE' });
    setDeleting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || 'Delete failed');
      return;
    }
    router.push('/admin/communities');
    router.refresh();
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/uploads', { method: 'POST', body: fd });
    setUploadingImage(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || 'Upload failed');
      return;
    }
    const j = await res.json();
    set('imageUrl', j.url);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/communities" className="mono text-[11px] uppercase tracking-wider text-ink2 hover:text-accent">← All communities</Link>
          <h1 className="serif mt-1 text-3xl font-medium">{mode === 'create' ? 'New community' : form.name || '(untitled)'}</h1>
          {mode === 'edit' && form.slug && <p className="mono text-xs text-ink3">/{form.slug}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={!!form.published} onChange={e => set('published', e.target.checked)} />
            Published
          </label>
          {mode === 'edit' && (
            <Link href={`/community/${form.slug}`} target="_blank" className="btn">View public ↗</Link>
          )}
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          {mode === 'edit' && (
            <button type="button" onClick={onDelete} disabled={deleting} className="btn-danger">
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="rounded-md border border-accent/30 bg-accent/5 p-3 text-sm text-accent">{error}</div>}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <Card title="Identity">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Name</label>
                <input className="input" required value={form.name || ''} onChange={e => set('name', e.target.value)} />
              </div>
              <div>
                <label className="label">Organization type</label>
                <select className="input" value={form.orgType} onChange={e => set('orgType', e.target.value)}>
                  {ORG_TYPES.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Region group</label>
                <select className="input" value={form.regionGroup} onChange={e => set('regionGroup', e.target.value)}>
                  {REGION_KEYS.map(r => <option key={r} value={r}>{r}</option>)}
                  <option value="Indigenous Health Authorities">Indigenous Health Authorities</option>
                  <option value="Indigenous Organizations">Indigenous Organizations</option>
                  <option value="Indigenous Friendship Centres">Indigenous Friendship Centres</option>
                  <option value="Child and Family Services">Child and Family Services</option>
                  <option value="Umbrella Organizations">Umbrella Organizations</option>
                </select>
              </div>
              <div>
                <label className="label">Sacred direction</label>
                <select className="input" value={form.direction || 'AllDirections'} onChange={e => set('direction', e.target.value)}>
                  {DIR_KEYS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Section (legacy tag)</label>
                <input className="input" value={form.section || ''} onChange={e => set('section', e.target.value)} />
              </div>
              <div>
                <label className="label">Population</label>
                <input
                  className="input"
                  type="number"
                  value={form.population ?? ''}
                  onChange={e => set('population', e.target.value === '' ? null : Number(e.target.value))}
                />
              </div>
              <div>
                <label className="label">Population note</label>
                <input className="input" value={form.popInfo || ''} onChange={e => set('popInfo', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Website</label>
                <input className="input" type="url" value={form.website || ''} onChange={e => set('website', e.target.value)} />
              </div>
              <div>
                <label className="label">Latitude</label>
                <input className="input" type="number" step="any" value={form.lat ?? ''} onChange={e => set('lat', e.target.value === '' ? null : Number(e.target.value))} />
              </div>
              <div>
                <label className="label">Longitude</label>
                <input className="input" type="number" step="any" value={form.lng ?? ''} onChange={e => set('lng', e.target.value === '' ? null : Number(e.target.value))} />
              </div>
            </div>
          </Card>

          <Card title="Service pillars">
            <div className="grid gap-4 sm:grid-cols-2">
              {(['physical', 'mental', 'spiritual', 'emotional'] as const).map(k => (
                <div key={k}>
                  <div className="flex items-center justify-between">
                    <label className="label capitalize">{k}</label>
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={!!form[`has${k[0].toUpperCase()}${k.slice(1)}` as keyof Initial] as any}
                        onChange={e => set(`has${k[0].toUpperCase()}${k.slice(1)}` as keyof Initial, e.target.checked as any)}
                      />
                      Active
                    </label>
                  </div>
                  <textarea
                    className="input min-h-[120px] resize-y"
                    value={(form[k] as string) || ''}
                    onChange={e => set(k, e.target.value as any)}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card title="Programming">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Youth programming"
                value={form.youth}
                onChange={v => set('youth', v)}
                checkbox={{ label: 'Has youth programming', value: !!form.hasYouth, onChange: v => set('hasYouth', v) }}
              />
              <Field
                label="Survivor support"
                value={form.survivors}
                onChange={v => set('survivors', v)}
                checkbox={{ label: 'Has survivor support', value: !!form.hasSurvivors, onChange: v => set('hasSurvivors', v) }}
              />
              <Field label="Connecting survivors & youth" value={form.connect} onChange={v => set('connect', v)} />
              <Field label="Strategic plan" value={form.strategicPlan} onChange={v => set('strategicPlan', v)} />
              <Field label="AGM / governance" value={form.agm} onChange={v => set('agm', v)} />
              <Field label="Financials" value={form.financials} onChange={v => set('financials', v)} />
              <Field label="Internal notes" value={form.notes} onChange={v => set('notes', v)} long />
            </div>
          </Card>

          <Card title="Direct contacts" right={
            <button
              type="button"
              className="btn"
              onClick={() => setStaff(s => [...s, { name: '', role: '', email: '', phone: '', ext: '', order: s.length }])}
            >
              + Add contact
            </button>
          }>
            <div className="space-y-3">
              {staff.length === 0 && <p className="text-sm text-ink3">No structured contacts yet. Use the field below to paste a raw block, or add a structured row.</p>}
              {staff.map((s, i) => (
                <div key={i} className="grid gap-2 rounded-md border border-ink/10 bg-paper p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <input className="input" placeholder="Name" value={s.name} onChange={e => updateStaff(i, { name: e.target.value })} />
                  <input className="input" placeholder="Role" value={s.role || ''} onChange={e => updateStaff(i, { role: e.target.value })} />
                  <input className="input" placeholder="Email" value={s.email || ''} onChange={e => updateStaff(i, { email: e.target.value })} />
                  <input className="input" placeholder="Phone" value={s.phone || ''} onChange={e => updateStaff(i, { phone: e.target.value })} />
                  <input className="input" placeholder="Ext." value={s.ext || ''} onChange={e => updateStaff(i, { ext: e.target.value })} />
                  <button type="button" className="btn-danger" onClick={() => setStaff(staff.filter((_, idx) => idx !== i))}>Remove</button>
                </div>
              ))}

              <div>
                <label className="label">Contacts (raw — paste from source)</label>
                <textarea
                  className="input min-h-[140px] resize-y mono text-xs"
                  value={form.contacts || ''}
                  onChange={e => set('contacts', e.target.value)}
                />
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Hero image">
            {form.imageUrl ? (
              <div className="space-y-2">
                <img src={form.imageUrl} alt="" className="w-full rounded-md border border-ink/10" />
                <button type="button" className="btn w-full" onClick={() => set('imageUrl', null)}>Remove image</button>
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-ink/20 p-6 text-center text-sm text-ink3">
                <p>No image yet</p>
              </div>
            )}
            <label className="btn-primary mt-3 w-full justify-center cursor-pointer">
              {uploadingImage ? 'Uploading…' : 'Upload image'}
              <input type="file" accept="image/*" className="hidden" onChange={onUpload} />
            </label>
          </Card>

          <Card title="Status">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink2">Documented</span>
                <span className="mono">{Math.round((form.completeness || 0) * 100)}%</span>
              </div>
              <input
                type="range" min={0} max={100} step={1}
                value={Math.round((form.completeness || 0) * 100)}
                onChange={e => set('completeness', Number(e.target.value) / 100)}
                className="w-full"
              />
              <p className="text-xs text-ink3">Slug auto-generated from name when blank.</p>
              {mode === 'create' && (
                <p className="mono text-[10px] text-ink3">Will create at /community/{slugify(form.name || '') || '(name)'}</p>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </form>
  );

  function updateStaff(i: number, patch: Partial<Staff>) {
    setStaff(prev => prev.map((s, idx) => idx === i ? { ...s, ...patch } : s));
  }
}

function Card({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-ink/10 bg-paper2/40 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="serif text-lg font-medium">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, long, checkbox }: {
  label: string;
  value: string | null | undefined;
  onChange: (v: string) => void;
  long?: boolean;
  checkbox?: { label: string; value: boolean; onChange: (v: boolean) => void };
}) {
  return (
    <div className={long ? 'sm:col-span-2' : undefined}>
      <div className="flex items-center justify-between">
        <label className="label">{label}</label>
        {checkbox && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={checkbox.value} onChange={e => checkbox.onChange(e.target.checked)} />
            {checkbox.label}
          </label>
        )}
      </div>
      <textarea className="input min-h-[100px] resize-y" value={value || ''} onChange={e => onChange(e.target.value)} />
    </div>
  );
}
