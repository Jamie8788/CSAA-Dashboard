import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { requireAdmin } from '@/lib/auth';

export const runtime = 'nodejs';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX = 8 * 1024 * 1024; // 8MB

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const fd = await req.formData();
  const file = fd.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: 'Unsupported file type' }, { status: 415 });
  if (file.size > MAX) return NextResponse.json({ error: 'File too large (max 8MB)' }, { status: 413 });

  const ext = extname(file.name) || `.${file.type.split('/')[1]}`;
  const filename = `${randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  // If running on Vercel with Blob token, prefer Blob storage.
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      // Lazy-require to avoid bundling in local dev when not installed
      const { put } = await import('@vercel/blob');
      const { url } = await put(`communities/${filename}`, buffer, {
        access: 'public',
        contentType: file.type,
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
      return NextResponse.json({ url });
    } catch (e) {
      console.error('[uploads] blob failed, falling back to local fs', e);
    }
  }

  // Local dev fallback — write to public/uploads
  const dir = resolve(process.cwd(), 'public', 'uploads');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, filename), buffer);
  return NextResponse.json({ url: `/uploads/${filename}` });
}
