import type { Metadata } from 'next';
import { ThankYouView } from '@/web/components/ThankYouView';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'en',
  title: 'Thank You for Your Inquiry',
  description: 'CIC has received your request and will contact you shortly.',
  path: '/en/thank-you',
  alternatePaths: { vi: '/cam-on-dang-ky', en: '/en/thank-you' },
  noIndex: true,
});

interface EnThankYouPageProps {
  searchParams: Promise<{ ref?: string; message?: string }>;
}

export default async function EnThankYouPage({ searchParams }: EnThankYouPageProps) {
  const params = await searchParams;
  return (
    <ThankYouView
      locale="en"
      referenceCode={params.ref}
      customMessage={params.message}
    />
  );
}
