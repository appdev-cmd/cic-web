import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ThankYouView } from '@/web/components/ThankYouView';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveThankYouAccess } from '@/server/forms/thankYouGate';
import { getPublicProductDownloadsById } from '@/features/products/server/queries';
import {
  buildProductDownloadApiUrl,
  isInternalDownloadUrl,
} from '@/shared/lib/productDownloads';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'vi',
  title: 'Cảm ơn đã đăng ký tư vấn',
  description: 'CIC đã tiếp nhận thông tin và yêu cầu tư vấn của bạn.',
  path: '/thank-you',
  alternatePaths: { vi: '/thank-you', en: '/en/thank-you' },
  noIndex: true,
});

interface ThankYouPageProps {
  searchParams: Promise<{ preview?: string }>;
}

export default async function ThankYouPage({ searchParams }: ThankYouPageProps) {
  const params = await searchParams;
  const isPreviewRequested = params.preview === '1' || params.preview === 'true';
  const access = await resolveThankYouAccess('vi', isPreviewRequested);

  if (!access) {
    redirect('/');
  }

  const numericProductId = Number(access.payload.productId);
  let downloadContext = null;
  if (
    access.payload.leadType === 'download' &&
    access.payload.productId &&
    Number.isInteger(numericProductId) &&
    numericProductId > 0
  ) {
    const productDownloads = await getPublicProductDownloadsById(numericProductId, 'vi');
    if (productDownloads && productDownloads.documents.length > 0) {
      downloadContext = {
        productId: productDownloads.productId,
        productName: productDownloads.productName,
        productSlug: productDownloads.productSlug,
        selectedDocumentName: access.payload.selectedDocument,
        documents: productDownloads.documents.map((doc) => ({
          id: doc.id,
          name: doc.name,
          ...(doc.size ? { size: doc.size } : {}),
          downloadUrl: buildProductDownloadApiUrl(productDownloads.productId, doc.id),
          isExternal: !isInternalDownloadUrl(doc.url),
        })),
      };
    }
  }

  return (
    <ThankYouView
      locale="vi"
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
