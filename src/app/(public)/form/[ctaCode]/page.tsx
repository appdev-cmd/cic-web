import type { Metadata } from 'next';
import {
  buildEmbedFormRouteMetadata,
  renderEmbedFormRoute,
} from '@/web/components/embed-form/embedFormRouteHelpers';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ ctaCode: string }>;
}): Promise<Metadata> {
  const { ctaCode } = await params;
  return buildEmbedFormRouteMetadata({ locale: 'vi', ctaCode });
}

export default async function EmbedFormStandalonePage({
  params,
}: {
  params: Promise<{ ctaCode: string }>;
}) {
  const { ctaCode } = await params;
  return renderEmbedFormRoute({ locale: 'vi', ctaCode });
}
