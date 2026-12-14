import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ThankYouView } from '@/web/components/ThankYouView';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveThankYouAccess } from '@/server/forms/thankYouGate';
import { getPublicProductDownloadsById } from '@/features/products/server/queries';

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

  const numericProductId = Number(access.payload.productId);
  let downloadContext = null;
  if (
    access.payload.leadType === 'download' &&
    access.payload.productId &&
    Number.isInteger(numericProductId) &&
    numericProductId > 0
  ) {
    const productDownloads = await getPublicProductDownloadsById(numericProductId, 'en');
    if (productDownloads && productDownloads.documents.length > 0) {
      downloadContext = {
        ...productDownloads,
        selectedDocumentName: access.payload.selectedDocument,
      };
    }
  }

  return (
    <ThankYouView
      locale="en"
      referenceCode={access.payload.referenceCode}
      customMessage={access.payload.customMessage}
      isPreview={access.mode === 'preview'}
      downloadContext={downloadContext}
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
