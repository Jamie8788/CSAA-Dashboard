import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const session = await requireAdmin();
  if (!session) redirect('/admin/login');

  const [total, published, drafts, recent, audit] = await Promise.all([
    prisma.community.count(),
    prisma.community.count({ where: { published: true } }),
    prisma.community.count({ where: { published: false } }),
    prisma.community.findMany({ orderBy: { updatedAt: 'desc' }, take: 5, select: { id: true, slug: true, name: true, updatedAt: true, published: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
  ]);

  const completenessAgg = await prisma.community.aggregate({ _avg: { completeness: true } });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="serif text-3xl font-medium">Dashboard</h1>
        <p className="text-sm text-ink2">Manage communities, contacts, and content for the public atlas.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total records" value={total} />
        <Stat label="Published" value={published} />
        <Stat label="Drafts" value={drafts} />
        <Stat label="Avg documented" value={`${Math.round((completenessAgg._avg.completeness || 0) * 100)}%`} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border border-ink/10 bg-paper2/40 p-5">
          <h2 className="serif mb-3 text-lg font-medium">Recently edited</h2>
          <ul className="divide-y divide-ink/10">
            {recent.map(c => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <Link href={`/admin/communities/${c.id}`} className="text-sm hover:text-accent">{c.name}</Link>
                <span className="mono text-[10px] text-ink3">{new Date(c.updatedAt).toLocaleDateString('en-CA')}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-ink/10 bg-paper2/40 p-5">
          <h2 className="serif mb-3 text-lg font-medium">Recent admin actions</h2>
          {audit.length === 0 && <p className="text-sm text-ink3">No actions logged yet.</p>}
          <ul className="divide-y divide-ink/10">
            {audit.map(a => (
              <li key={a.id} className="py-2 text-sm">
                <span className="mono text-[10px] uppercase tracking-wider text-ink3">{a.action}</span>{' '}
                <span className="text-ink2">{a.entity}</span>{' '}
                <span className="text-ink3">· {new Date(a.createdAt).toLocaleString('en-CA')}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="flex gap-3">
        <Link href="/admin/communities/new" className="btn-primary">+ Add community</Link>
        <Link href="/admin/communities" className="btn">Manage all</Link>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-ink/10 bg-paper2/40 p-5">
      <div className="mono text-[10px] uppercase tracking-wider text-ink2">{label}</div>
      <div className="serif mt-1 text-3xl font-medium">{value}</div>
    </div>
  );
}
