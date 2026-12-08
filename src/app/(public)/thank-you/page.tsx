import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ThankYouView } from '@/web/components/ThankYouView';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';
import { resolveThankYouAccess } from '@/server/forms/thankYouGate';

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

  return (
    <ThankYouView
      locale="vi"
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
