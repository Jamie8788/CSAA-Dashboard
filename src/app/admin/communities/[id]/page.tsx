import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { CommunityForm } from '@/components/CommunityForm';

export const dynamic = 'force-dynamic';

export default async function EditCommunity({ params }: { params: { id: string } }) {
  const session = await requireAdmin();
  if (!session) redirect('/admin/login');

  const c = await prisma.community.findUnique({
    where: { id: params.id },
    include: { staff: { orderBy: { order: 'asc' } } },
  });
  if (!c) notFound();

  const initial = {
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    staff: c.staff,
  };

  return (
    <div>
      <CommunityForm initial={initial} mode="edit" />
    </div>
  );
}
