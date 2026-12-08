import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ThankYouView } from '@/web/components/ThankYouView';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveThankYouAccess } from '@/server/forms/thankYouGate';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'en',
  title: 'Thank You for Your Inquiry',
  description: 'CIC has received your request and will contact you shortly.',
  path: '/en/thank-you',
  alternatePaths: { vi: '/thank-you', en: '/en/thank-you' },
  noIndex: true,
});

interface EnThankYouPageProps {
  searchParams: Promise<{ preview?: string }>;
}

export default async function EnThankYouPage({ searchParams }: EnThankYouPageProps) {
  const params = await searchParams;
  const isPreviewRequested = params.preview === '1' || params.preview === 'true';
  const access = await resolveThankYouAccess('en', isPreviewRequested);

  if (!access) {
    redirect('/en');
  }

  return (
    <ThankYouView
      locale="en"
      referenceCode={access.payload.referenceCode}
      customMessage={access.payload.customMessage}
      isPreview={access.mode === 'preview'}
      conversion={
        access.mode === 'verified'
          ? {
              requestId: access.payload.requestId,
              formId: access.payload.formId,
              formName: access.payload.formName,
              leadType: access.payload.leadType,
              productId: access.payload.productId,
              productName: access.payload.productName,
            }
          : undefined
      }
    />
  );
}
