import { CANONICAL_SITE_URL, resolvePublicAssetUrl } from '@/lib/seo/siteUrl';
import { JsonLdScript } from '@/lib/seo/jsonLd';

export interface ArticleJsonLdProps {
  headline: string;
  description?: string | null;
  image?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  authorName?: string | null;
  url?: string;
}

function toIsoDate(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function ArticleJsonLd({
  headline,
  description,
  image,
  datePublished,
  dateModified,
  authorName,
  url,
}: ArticleJsonLdProps) {
  const imageUrl = resolvePublicAssetUrl(image);
  const articleUrl = resolvePublicAssetUrl(url);
  const publishedIso = toIsoDate(datePublished);
  const modifiedIso = toIsoDate(dateModified);

  const cleanedAuthor = authorName?.trim();
  const isGenericAuthor =
    !cleanedAuthor ||
    /^(admin|administrator|quantri|quản trị|system|root)$/i.test(cleanedAuthor);
  const author = !isGenericAuthor
    ? { '@type': 'Person', name: cleanedAuthor }
    : { '@id': `${CANONICAL_SITE_URL}/#organization` };

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline,
    description: description || headline,
    ...(imageUrl ? { image: [imageUrl] } : {}),
    ...(publishedIso ? { datePublished: publishedIso } : {}),
    ...(modifiedIso ? { dateModified: modifiedIso } : {}),
    author,
    publisher: { '@id': `${CANONICAL_SITE_URL}/#organization` },
    ...(articleUrl ? { mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl } } : {}),
  };

  return <JsonLdScript data={schema} />;
}
