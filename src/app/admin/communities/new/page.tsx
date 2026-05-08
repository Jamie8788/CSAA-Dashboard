import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { CommunityForm } from '@/components/CommunityForm';

export const dynamic = 'force-dynamic';

export default async function NewCommunity() {
  const session = await requireAdmin();
  if (!session) redirect('/admin/login');
  return <CommunityForm mode="create" />;
}
