import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // /admin/login is a sibling of admin/layout — but Next.js applies layout to all admin/* pages.
  // We allow login through by checking pathname via header; simpler: render children unauthenticated
  // and let each page handle its own gate. We render the chrome only when signed in.
  if (!session) {
    return <>{children}</>;
  }
  if ((session.user as any)?.role !== 'admin') {
    redirect('/admin/login');
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-ink/10 bg-paper2/40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="serif text-lg font-medium">CSAA · Admin</Link>
            <AdminNav />
          </div>
          <div className="flex items-center gap-3 text-xs text-ink2">
            <span className="mono">{session.user?.email}</span>
            <Link href="/" className="btn">View site</Link>
            <Link href="/api/auth/signout" className="btn">Sign out</Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
