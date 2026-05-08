import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/domain';
import { CommunitySchema } from '@/lib/validation';

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const list = await prisma.community.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json(list);
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = CommunitySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid' }, { status: 400 });
  const data = parsed.data;

  const baseSlug = data.slug?.trim() || slugify(data.name);
  let slug = baseSlug;
  let n = 2;
  while (await prisma.community.findUnique({ where: { slug } })) slug = `${baseSlug}-${n++}`;

  const id = `${slug}-${Date.now().toString(36)}`;
  const { staff, ...rest } = data;

  const created = await prisma.community.create({
    data: { ...rest, id, slug, staff: { create: staff.map((s, i) => ({
      name: s.name, role: s.role ?? null, email: s.email ?? null,
      phone: s.phone ?? null, ext: s.ext ?? null, notes: s.notes ?? null,
      order: s.order ?? i,
    })) } },
  });

  await prisma.auditLog.create({
    data: {
      actor: session.user?.email || 'admin',
      action: 'create',
      entity: 'Community',
      entityId: created.id,
      payload: JSON.stringify({ name: created.name }),
    },
  });

  return NextResponse.json({ id: created.id, slug: created.slug });
}
