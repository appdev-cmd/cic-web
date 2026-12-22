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
  locale: 'vi',
  title: 'Đăng ký tư vấn giải pháp',
  description:
    'Để lại thông tin liên hệ để đội ngũ chuyên gia CIC tư vấn giải pháp phần mềm, thiết bị, BIM và chuyển đổi số phù hợp nhất.',
  path: BILINGUAL_ROUTE_PAIRS.consultation.vi,
  alternatePaths: BILINGUAL_ROUTE_PAIRS.consultation,
});

export default async function ConsultationPage() {
  const settings = await getPublicSystemSettings('vi');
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
          { name: 'Trang chủ', url: '/' },
          { name: 'Đăng ký tư vấn' },
        ]}
      />
      <ConsultationPageView
        locale="vi"
        hotline={hotline}
        email={email}
        workingHours={workingHours}
      />
    </>
  );
}
