import type { Metadata } from 'next';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { BreadcrumbJsonLd } from '@/features/seo/components';
import { ConsultationPageView } from '@/web/components/ConsultationPageView';
import {
  BILINGUAL_ROUTE_PAIRS,
  buildPublicPageMetadata,
} from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPublicPageMetadata({
  locale: 'en',
  title: 'Request a Solution Consultation',
  description:
    'Leave your contact information for CIC specialists to advise on software, equipment, BIM, and digital transformation solutions.',
  path: BILINGUAL_ROUTE_PAIRS.consultation.en,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.consultation,
});

export default async function EnConsultationPage() {
  const settings = await getPublicSystemSettings('en');
  const headOffice = settings.branches
    .filter((b) => b.published)
    .sort((a, b) => a.ordering - b.ordering)[0];

  const hotline =
    settings.values.tel?.trim() || headOffice?.phone?.trim() || '024 3976 1381';
  const email =
    settings.values.public_email?.trim() ||
    headOffice?.email?.trim() ||
    'info@cic.com.vn';
  const workingHours = headOffice?.workingHours?.trim() || undefined;

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'Consultation' },
        ]}
      />
      <ConsultationPageView
        locale="en"
        hotline={hotline}
        email={email}
        workingHours={workingHours}
      />
    </>
  );
}
