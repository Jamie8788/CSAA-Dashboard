'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/communities', label: 'Communities' },
  { href: '/admin/communities/new', label: 'Add new' },
  { href: '/admin/audit', label: 'Audit log' },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-1 text-sm">
      {items.map(it => {
        const active = pathname === it.href || (it.href !== '/admin' && pathname.startsWith(it.href));
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`rounded-md px-2.5 py-1 transition ${active ? 'bg-ink text-paper' : 'text-ink2 hover:bg-paper3/50 hover:text-ink'}`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
