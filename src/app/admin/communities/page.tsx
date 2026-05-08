import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { CommunityListClient } from './client';

export const dynamic = 'force-dynamic';

export default async function CommunitiesPage() {
  const session = await requireAdmin();
  if (!session) redirect('/admin/login');

  const communities = await prisma.community.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true, slug: true, name: true, orgType: true, regionGroup: true,
      population: true, completeness: true, published: true, updatedAt: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="serif text-3xl font-medium">Communities</h1>
          <p className="text-sm text-ink2">{communities.length} records · click any row to edit.</p>
        </div>
        <Link href="/admin/communities/new" className="btn-primary">+ Add new</Link>
      </div>
      <CommunityListClient
        communities={communities.map(c => ({ ...c, updatedAt: c.updatedAt.toISOString() }))}
      />
    </div>
  );
}
