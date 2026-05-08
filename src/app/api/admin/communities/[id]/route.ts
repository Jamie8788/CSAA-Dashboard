import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { CommunitySchema } from '@/lib/validation';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const c = await prisma.community.findUnique({ where: { id: params.id }, include: { staff: { orderBy: { order: 'asc' } } } });
  if (!c) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(c);
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = CommunitySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid' }, { status: 400 });
  const { staff, ...rest } = parsed.data;

  const existing = await prisma.community.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Replace staff (simple strategy: delete + recreate)
  await prisma.staff.deleteMany({ where: { communityId: params.id } });
  await prisma.community.update({
    where: { id: params.id },
    data: {
      ...rest,
      slug: existing.slug, // never change slug on update — keeps URLs stable
      staff: { create: staff.map((s, i) => ({
        name: s.name, role: s.role ?? null, email: s.email ?? null,
        phone: s.phone ?? null, ext: s.ext ?? null, notes: s.notes ?? null,
        order: s.order ?? i,
      })) },
    },
  });

  await prisma.auditLog.create({
    data: {
      actor: session.user?.email || 'admin',
      action: 'update',
      entity: 'Community',
      entityId: params.id,
      payload: JSON.stringify({ name: rest.name }),
    },
  });

  return NextResponse.json({ id: params.id, slug: existing.slug });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const existing = await prisma.community.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await prisma.community.delete({ where: { id: params.id } });
  await prisma.auditLog.create({
    data: {
      actor: session.user?.email || 'admin',
      action: 'delete',
      entity: 'Community',
      entityId: params.id,
      payload: JSON.stringify({ name: existing.name }),
    },
  });
  return NextResponse.json({ ok: true });
}
