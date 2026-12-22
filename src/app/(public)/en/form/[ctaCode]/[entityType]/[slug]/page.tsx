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
  return buildEmbedFormRouteMetadata({ locale: 'en', ctaCode, entityType, slug });
}

export default async function EnEmbedFormEntityPage({
  params,
}: {
  params: Promise<{ ctaCode: string; entityType: string; slug: string }>;
}) {
  const { ctaCode, entityType, slug } = await params;
  return renderEmbedFormRoute({ locale: 'en', ctaCode, entityType, slug });
}
