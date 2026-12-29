import type {
  ContactCtaBlock,
  ServiceLandingConfig,
  SolutionsGroupBlock,
} from '@/features/services/domain/serviceLandingContract';
import { JsonLdScript } from '@/lib/seo/jsonLd';
import { buildCanonicalUrl } from '@/lib/seo/siteUrl';

interface ServiceJsonLdProps {
  name: string;
  description?: string | null;
  image?: string | null;
  url: string;
  author?: string | null;
  locale?: 'vi' | 'en';
  landingConfig?: ServiceLandingConfig | null;
}

function stripHtmlToPlainText(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizePhoneForSchema(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/[^\d+]/g, '');
  if (!digits) return undefined;
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('0')) return `+84-${digits.slice(1)}`;
  return digits;
}

export function ServiceJsonLd({
  name,
  description,
  image,
  url,
  author,
  locale = 'vi',
  landingConfig,
}: ServiceJsonLdProps) {
  const canonicalUrl = buildCanonicalUrl(url);
  const imageUrl = image
    ? /^https?:\/\//i.test(image)
      ? image
      : buildCanonicalUrl(image)
    : undefined;

  const visibleBlocks = (landingConfig?.blocks ?? []).filter((b) => b.visible !== false);

  const catalogBlock = visibleBlocks.find(
    (b): b is SolutionsGroupBlock =>
      b.type === 'solutions_group' &&
      (b.displayMode === 'workbench' || b.displayMode === 'tabs') &&
      b.items.length > 0,
  );

  const contactBlock = visibleBlocks.find(
    (b): b is ContactCtaBlock => b.type === 'contact_cta',
  );

  const faqBlock = visibleBlocks.find(
    (b): b is SolutionsGroupBlock =>
      b.type === 'solutions_group' &&
      (b.displayMode === 'editorial_faq' || b.id === 'faq') &&
      b.items.length > 0,
  );

  const contactPhone = normalizePhoneForSchema(contactBlock?.hotline);
  const contactEmail = contactBlock?.email?.trim() || 'info@cic.com.vn';
  const contactName = author?.trim();

  const serviceData: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${canonicalUrl}#service`,
    name,
    url: canonicalUrl,
    areaServed: { '@type': 'Country', name: 'Vietnam' },
    provider: { '@id': `${buildCanonicalUrl()}/#organization` },
    ...(description?.trim() ? { description: description.trim() } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(contactName || contactPhone
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'sales',
            ...(contactName ? { name: contactName } : {}),
            ...(contactPhone ? { telephone: contactPhone } : {}),
            email: contactEmail,
            areaServed: 'VN',
            availableLanguage: locale === 'en' ? ['English', 'Vietnamese'] : ['Vietnamese', 'English'],
          },
        }
      : {}),
    ...(catalogBlock
      ? {
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: catalogBlock.title || name,
            itemListElement: catalogBlock.items.map((item) => ({
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: item.title,
              },
            })),
          },
        }
      : {}),
  };

  const faqItems = (faqBlock?.items ?? [])
    .map((item) => ({
      question: item.title.trim(),
      answer: stripHtmlToPlainText(item.bodyHtml),
    }))
    .filter((entry) => entry.question && entry.answer);

  return (
    <>
      <JsonLdScript data={serviceData} />
      {faqItems.length > 0 && (
        <JsonLdScript
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            mainEntity: faqItems.map((entry) => ({
              '@type': 'Question',
              name: entry.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: entry.answer,
              },
            })),
          }}
        />
      )}
    </>
  );
}
