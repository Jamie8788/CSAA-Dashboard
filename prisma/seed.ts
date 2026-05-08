import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { slugify, deriveDirection } from '../src/lib/domain';

const prisma = new PrismaClient();

type Raw = {
  row?: number;
  section?: string;
  name: string;
  website?: string;
  contacts?: string;
  physical?: string;
  mental?: string;
  spiritual?: string;
  emotional?: string;
  survivors?: string;
  youth?: string;
  connect?: string;
  population?: number | null;
  popInfo?: string;
  links?: string[] | string;
  strategicPlan?: string;
  agm?: string;
  financials?: string;
  notes?: string;
  populationRaw?: string;
  completeness?: number;
  orgType?: string;
  regionGroup?: string;
  hasPhysical?: boolean;
  hasMental?: boolean;
  hasSpiritual?: boolean;
  hasEmotional?: boolean;
  hasSurvivors?: boolean;
  hasYouth?: boolean;
  lat?: number | null;
  lng?: number | null;
  regionGroups?: string[];
  id?: string;
};

async function main() {
  const file = resolve(process.cwd(), 'data', 'communities-final.json');
  console.log('[seed] loading', file);
  const raw: Raw[] = JSON.parse(readFileSync(file, 'utf8'));
  console.log('[seed] got', raw.length, 'records');

  let created = 0;
  let updated = 0;
  const usedSlugs = new Set<string>();

  for (const r of raw) {
    if (!r.name) continue;
    const rawId = r.id != null ? String(r.id) : '';
    const id = rawId || slugify(r.name) || `c-${r.row ?? Math.random().toString(36).slice(2)}`;
    const baseSlug = slugify(r.name) || id;
    let slug = baseSlug;
    let n = 2;
    while (usedSlugs.has(slug)) slug = `${baseSlug}-${n++}`;
    usedSlugs.add(slug);
    const regionGroup = r.regionGroup || 'Pilot';
    const data = {
      id,
      name: r.name.trim(),
      slug,
      section: r.section ?? null,
      orgType: r.orgType || 'Community',
      regionGroup,
      regionGroups: r.regionGroups ? JSON.stringify(r.regionGroups) : null,
      direction: deriveDirection(regionGroup),
      population: r.population ?? null,
      populationRaw: r.populationRaw != null ? String(r.populationRaw) : null,
      popInfo: r.popInfo ?? null,
      website: r.website ?? null,
      contacts: r.contacts ?? null,
      physical: r.physical ?? null,
      mental: r.mental ?? null,
      spiritual: r.spiritual ?? null,
      emotional: r.emotional ?? null,
      survivors: r.survivors ?? null,
      youth: r.youth ?? null,
      connect: r.connect ?? null,
      strategicPlan: r.strategicPlan ?? null,
      agm: r.agm ?? null,
      financials: r.financials ?? null,
      notes: r.notes ?? null,
      links: r.links ? JSON.stringify(Array.isArray(r.links) ? r.links : [r.links]) : null,
      hasPhysical: !!r.hasPhysical,
      hasMental: !!r.hasMental,
      hasSpiritual: !!r.hasSpiritual,
      hasEmotional: !!r.hasEmotional,
      hasSurvivors: !!r.hasSurvivors,
      hasYouth: !!r.hasYouth,
      completeness: r.completeness ?? 0,
      lat: r.lat ?? null,
      lng: r.lng ?? null,
      published: true,
    };
    const existing = await prisma.community.findUnique({ where: { id } });
    if (existing) {
      await prisma.community.update({ where: { id }, data });
      updated++;
    } else {
      await prisma.community.create({ data });
      created++;
    }
  }
  console.log(`[seed] done. created=${created} updated=${updated}`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
