import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resolveFlipbookDocument } from '@/features/flipbook/server/queries';
import { FlipbookViewer } from '@/web/features/flipbook/FlipbookViewer';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = await resolveFlipbookDocument(slug, 'en');
  return {
    title: doc ? `${doc.title} | CIC Technology` : 'Flipbook Document | CIC Technology',
  };
}

export default async function EnFlipbookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = await resolveFlipbookDocument(slug, 'en');
  if (!doc) notFound();

  return <FlipbookViewer doc={doc} />;
}
