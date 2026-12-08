import type { Metadata } from 'next';
import { ThankYouView } from '@/web/components/ThankYouView';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'vi',
  title: 'Cảm ơn đã đăng ký tư vấn',
  description: 'CIC đã tiếp nhận thông tin và yêu cầu tư vấn của bạn.',
  path: '/cam-on-dang-ky',
  alternatePaths: { vi: '/cam-on-dang-ky', en: '/en/thank-you' },
  noIndex: true,
});

interface ThankYouPageProps {
  searchParams: Promise<{ ref?: string; message?: string }>;
}

export default async function ThankYouPage({ searchParams }: ThankYouPageProps) {
  const params = await searchParams;
  return (
    <ThankYouView
      locale="vi"
      referenceCode={params.ref}
      customMessage={params.message}
    />
  );
}
