import { normalizeHtmlContent } from '@/shared/lib/content';
import { RichTextContent } from '@/shared/components/rich-text/RichTextContent';

export function LegacyHtml({ html, className = '' }: { html?: string | null; className?: string }) {
  if (!html) return null;
  return <RichTextContent html={normalizeHtmlContent(html)} className={`legacy-html-content ck-content ${className}`} />;
}
