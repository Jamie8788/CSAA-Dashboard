import { prisma } from '@/lib/prisma';
import { AtlasShell } from '@/components/AtlasShell';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const communities = await prisma.community.findMany({
    where: { published: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      orgType: true,
      regionGroup: true,
      direction: true,
      population: true,
      hasPhysical: true,
      hasMental: true,
      hasSpiritual: true,
      hasEmotional: true,
      hasYouth: true,
      hasSurvivors: true,
      completeness: true,
      imageUrl: true,
      website: true,
    },
  });

  return <AtlasShell communities={communities} />;
}
