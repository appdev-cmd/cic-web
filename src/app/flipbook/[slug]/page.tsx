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
  const doc = await resolveFlipbookDocument(slug, 'vi');
  return {
    title: doc ? `${doc.title} | CIC Technology` : 'Tài liệu Flipbook | CIC Technology',
  };
}

export default async function FlipbookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = await resolveFlipbookDocument(slug, 'vi');
  if (!doc) notFound();

  return <FlipbookViewer doc={doc} />;
}
