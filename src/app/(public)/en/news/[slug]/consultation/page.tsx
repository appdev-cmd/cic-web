import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedNewsBySlug } from '@/features/news/server/queries';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { BreadcrumbJsonLd } from '@/features/seo/components';
import { ConsultationPageView } from '@/web/components/ConsultationPageView';
import { buildPublicPageMetadata } from '@/lib/seo/pageMetadata';

export const dynamic = 'force-dynamic';

function formatArticleDate(value: string | null | undefined, locale: 'vi' | 'en'): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'vi-VN', {
    day: '2-digit',
    month: locale === 'en' ? 'short' : '2-digit',
    year: 'numeric',
  }).format(date);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  let item = await getPublishedNewsBySlug(slug, 'en');
  let isFallback = false;
  if (!item) {
    item = await getPublishedNewsBySlug(slug, 'vi');
    isFallback = true;
  }
  if (!item) notFound();
  const canonicalSlug = item.slug || slug;

  return buildPublicPageMetadata({
    locale: isFallback ? 'vi' : 'en',
    title: isFallback
      ? `Tư vấn giải pháp: ${item.title}`
      : `Consultation: ${item.title}`,
    description: item.summary || item.title,
    path: `/en/news/${canonicalSlug}/consultation`,
    image: item.image,
    imageAlt: item.title,
    noIndex: true,
    alternatePaths: isFallback
      ? { vi: `/news/${canonicalSlug}/consultation` }
      : {
          vi: `/news/${canonicalSlug}/consultation`,
          en: `/en/news/${canonicalSlug}/consultation`,
        },
  });
}

export default async function EnNewsConsultationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug);
  let item = await getPublishedNewsBySlug(slug, 'en');
  let isFallback = false;
  if (!item) {
    item = await getPublishedNewsBySlug(slug, 'vi');
    isFallback = true;
  }
  if (!item) notFound();

  const resolvedLocale = isFallback ? 'vi' : 'en';
  const settings = await getPublicSystemSettings(resolvedLocale);
  const headOffice = settings.branches
    .filter((b) => b.published)
    .sort((a, b) => a.ordering - b.ordering)[0];
  const canonicalSlug = item.slug || slug;

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', url: '/en' },
          { name: 'News', url: '/en/news' },
          { name: item.title, url: `/en/news/${canonicalSlug}` },
          { name: isFallback ? 'Đăng ký tư vấn' : 'Consultation' },
        ]}
      />
      <ConsultationPageView
        locale={resolvedLocale}
        hotline={
          settings.values.tel?.trim() ||
          headOffice?.phone?.trim() ||
          '024 3976 1381'
        }
        email={
          settings.values.public_email?.trim() ||
          headOffice?.email?.trim() ||
          'info@cic.com.vn'
        }
        workingHours={headOffice?.workingHours?.trim() || undefined}
        article={{
          id: item.id,
          slug: canonicalSlug,
          title: item.title,
          summary: item.summary,
          image: item.image,
          categoryName: item.categoryName,
          date: formatArticleDate(item.date, resolvedLocale),
        }}
      />
    </>
  );
}
