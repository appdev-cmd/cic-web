import type { Metadata } from 'next';
import {
  buildEmbedFormRouteMetadata,
  renderEmbedFormRoute,
} from '@/web/components/embed-form/embedFormRouteHelpers';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ ctaCode: string; entityType: string; slug: string }>;
}): Promise<Metadata> {
  const { ctaCode, entityType, slug } = await params;
  return buildEmbedFormRouteMetadata({ locale: 'vi', ctaCode, entityType, slug });
}

export default async function EmbedFormEntityPage({
  params,
}: {
  params: Promise<{ ctaCode: string; entityType: string; slug: string }>;
}) {
  const { ctaCode, entityType, slug } = await params;
  return renderEmbedFormRoute({ locale: 'vi', ctaCode, entityType, slug });
}
