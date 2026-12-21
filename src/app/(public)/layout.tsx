import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Script from 'next/script';
import type { ReactNode } from 'react';
import { WebsiteShell } from './WebsiteShell';
import { PageViewTracker } from '@/web/components/PageViewTracker';
import { OrganizationJsonLd } from '@/features/seo/components';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { getNavigationDataFromDb } from '@/features/menu/server/queries';
import { CANONICAL_SITE_URL, cleanSeoTitle } from '@/lib/seo/siteUrl';

const DEFAULT_SOCIAL_IMAGE = {
  url: '/banner_hero/doi_tac_cong_nghe_chien_luoc.png',
  width: 1690,
  height: 931,
  alt: 'CIC Technology',
};

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const locale = headersList.get('x-locale') === 'en' ? 'en' : 'vi';
  const settings = await getPublicSystemSettings(locale);
  const values = settings.values;

  const siteName = values.site_name || 'CIC Technology';
  const suffix = values.main_title || 'CIC';
  const fallbackTitle =
    locale === 'en'
      ? `${siteName} — Strategic Engineering Technology Partner`
      : `${siteName} — Đối tác công nghệ chiến lược`;
  const fallbackDescription =
    locale === 'en'
      ? 'Licensed engineering software, BIM technologies, digital transformation, and specialized consulting by CIC Technology.'
      : 'Sản phẩm, dịch vụ tư vấn và dự án công nghệ của CIC Technology.';
  const metaTitle = cleanSeoTitle(values.title || fallbackTitle);
  const metaDes = values.meta_des || fallbackDescription;
  const favicon = values.favicon || '/favicon.ico';
  const configuredOgImage = values.og_image?.trim();
  const socialImages = configuredOgImage
    ? [{ url: configuredOgImage, alt: siteName }]
    : [DEFAULT_SOCIAL_IMAGE];

  return {
    title: {
      default: metaTitle,
      template: `%s | ${suffix}`,
    },
    description: metaDes,
    keywords: values.meta_key ? values.meta_key.split(',').map((s) => s.trim()) : undefined,
    icons: {
      icon: favicon,
    },
    openGraph: {
      title: metaTitle,
      description: metaDes,
      siteName,
      locale: locale === 'en' ? 'en_US' : 'vi_VN',
      alternateLocale: locale === 'en' ? ['vi_VN'] : ['en_US'],
      url: locale === 'en' ? `${CANONICAL_SITE_URL}/en` : CANONICAL_SITE_URL,
      images: socialImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDes,
      images: [configuredOgImage || DEFAULT_SOCIAL_IMAGE.url],
    },
  };
}

export default async function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  const headersList = await headers();
  const locale = headersList.get('x-locale') === 'en' ? 'en' : 'vi';
  const [settingsVi, settingsEn, navigationVi, navigationEn] = await Promise.all([
    getPublicSystemSettings('vi'),
    getPublicSystemSettings('en'),
    getNavigationDataFromDb('vi'),
    getNavigationDataFromDb('en'),
  ]);
  const values = settingsVi.values;
  const gaId = values.google_analytics?.trim() || '';
  const googleAdsId = values.google_ads_id?.trim() || '';
  const gtagPrimaryId = gaId || googleAdsId;
  const gtmId = values.gtm_id?.trim() || '';
  const metaPixelId = values.meta_pixel_id?.trim() || '';

  return (
    <>
      {/* Google Analytics GA4 / Google Ads (single shared gtag.js loader) */}
      {gtagPrimaryId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagPrimaryId)}`}
            strategy="afterInteractive"
          />
          <Script id="ga-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              ${gaId ? `gtag('config', ${JSON.stringify(gaId)});` : ''}
              ${googleAdsId ? `gtag('config', ${JSON.stringify(googleAdsId)});` : ''}
            `}
          </Script>
        </>
      )}

      {/* Google Tag Manager GTM */}
      {gtmId && (
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${gtmId}');
          `}
        </Script>
      )}

      {/* Meta Pixel */}
      {metaPixelId && (
        <Script id="fb-pixel-init" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}

      <OrganizationJsonLd locale={locale} />
      <WebsiteShell
        settingsMap={{ vi: settingsVi, en: settingsEn }}
        navigationMap={{ vi: navigationVi, en: navigationEn }}
      >
        {children}
      </WebsiteShell>
      <PageViewTracker />
      <Script
        id="cic-erp-touch"
        src={`${process.env.NEXT_PUBLIC_ERP_ORIGIN || 'https://erp.cic.com.vn'}/mkt-touch.js`}
        data-site="cic-web"
        strategy="afterInteractive"
      />
    </>
  );
}
