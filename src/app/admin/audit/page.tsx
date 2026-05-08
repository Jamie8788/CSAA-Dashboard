import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AuditPage() {
  const session = await requireAdmin();
  if (!session) redirect('/admin/login');

  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-3xl font-medium">Audit log</h1>
        <p className="text-sm text-ink2">Last 200 admin actions.</p>
      </div>
      <div className="overflow-hidden rounded-lg border border-ink/10 bg-paper">
        <table className="w-full text-sm">
          <thead className="bg-paper2/60 text-left">
            <tr>
              <th className="px-4 py-2 font-medium">When</th>
              <th className="px-4 py-2 font-medium">Actor</th>
              <th className="px-4 py-2 font-medium">Action</th>
              <th className="px-4 py-2 font-medium">Entity</th>
              <th className="px-4 py-2 font-medium">Payload</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/5">
            {logs.map(l => (
              <tr key={l.id}>
                <td className="px-4 py-2 mono text-[11px] text-ink3">{new Date(l.createdAt).toLocaleString('en-CA')}</td>
                <td className="px-4 py-2">{l.actor}</td>
                <td className="px-4 py-2"><span className="pill capitalize">{l.action}</span></td>
                <td className="px-4 py-2 text-ink2">{l.entity} {l.entityId && <span className="mono text-[10px] text-ink3">· {l.entityId}</span>}</td>
                <td className="px-4 py-2 mono text-[11px] text-ink2">{l.payload || '—'}</td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-ink3">Nothing yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
