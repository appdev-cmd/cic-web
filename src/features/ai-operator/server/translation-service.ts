import 'server-only';
import { convertInlineMarkdownBoldInHtml } from '@/shared/lib/rich-text-normalize';
import { getLlmProvider } from './llm-provider';

const HTML_BLOCK_TAG_REGEX = /<(?:p|div|h[1-6]|ul|ol|li|table|section|article|blockquote)\b/i;
const RICH_HTML_CHAR_THRESHOLD = 1000;
const HTML_CHUNK_MAX_CHARS = 9000;

export interface ExecuteTranslationOptions {
  fields: Record<string, string>;
  targetLang?: 'en' | 'vi';
  domainContext?: string;
}

/**
 * Splits large HTML strings cleanly on top-level closing block tags so long articles
 * never exceed LLM output token limits or risk partial truncation.
 */
function splitHtmlIntoChunks(html: string, maxChars = HTML_CHUNK_MAX_CHARS): string[] {
  const trimmed = html.trim();
  if (trimmed.length <= maxChars) return [trimmed];

  const blocks = trimmed.split(/(?=<(?:h[1-6]|p|div|table|ul|ol|section|blockquote)\b)/i);
  const chunks: string[] = [];
  let buffer = '';

  for (const block of blocks) {
    if (!block) continue;
    if (buffer.length > 0 && buffer.length + block.length > maxChars) {
      chunks.push(buffer);
      buffer = block;
    } else {
      buffer += block;
    }
  }
  if (buffer) chunks.push(buffer);

  return chunks.length > 0 ? chunks : [trimmed];
}

function shouldUseDirectHtmlChannel(key: string, value: string): boolean {
  if (value.length >= RICH_HTML_CHAR_THRESHOLD) return true;
  if (/(?:content|description|feature_details)/i.test(key) && HTML_BLOCK_TAG_REGEX.test(value)) {
    return true;
  }
  return false;
}

/**
 * Shared translation service for all CMS bilingual workflows (`BilingualTranslationPanel`
 * and `translateAndCreateEn*Action`).
 *
 * Strategy:
 * - Short metadata / plain-text fields are translated in one structured JSON call.
 * - Long or rich-HTML fields are translated in parallel via direct text/HTML mode (chunked
 *   when oversized) to eliminate JSON string-escaping errors and token truncation on long HTML.
 */
export async function translateStructuredContentFields(
  options: ExecuteTranslationOptions
): Promise<Record<string, string>> {
  const {
    fields,
    targetLang = 'en',
    domainContext = 'B2B AEC, BIM, CAD, structural/geotechnical engineering software and enterprise consulting',
  } = options;

  const shortFields: Record<string, string> = {};
  const richEntries: Array<[string, string]> = [];

  for (const [key, rawVal] of Object.entries(fields)) {
    const val = typeof rawVal === 'string' ? rawVal.trim() : '';
    if (!val) continue;
    if (shouldUseDirectHtmlChannel(key, val)) {
      richEntries.push([key, val]);
    } else {
      shortFields[key] = val;
    }
  }

  if (Object.keys(shortFields).length === 0 && richEntries.length === 0) {
    return {};
  }

  const targetLanguageName =
    targetLang === 'en'
      ? 'English (Professional Engineering & Business tone)'
      : 'Tiếng Việt (chuyên ngành kỹ thuật xây dựng & phần mềm)';
  const llm = getLlmProvider();
  const tasks: Array<Promise<[string, string] | Record<string, string>>> = [];

  if (Object.keys(shortFields).length > 0) {
    const jsonPrompt = `You are a professional technical translator for CIC Technology (a leading distributor of AEC & engineering solutions in Vietnam).
Domain context: ${domainContext}.
Translate all values in \`fieldsToTranslate\` into ${targetLanguageName}.
CRITICAL RULES:
1. Keep exact JSON keys unchanged.
2. Preserve any inline HTML tags or brand names (e.g. CIC, IDEA StatiCa, KOMPAS-3D, HiCAD, SIGNAX, PLAXIS, ETABS, BIM, CDE) accurately.
3. Return ONLY a JSON object with shape: { "translations": { ...exact same keys... } }`;

    tasks.push(
      llm
        .generateStructured<Record<string, unknown>>({
          systemPrompt: jsonPrompt,
          userPrompt: JSON.stringify({
            fieldsToTranslate: shortFields,
            targetLanguage: targetLang,
          }),
          temperature: 0.2,
          allowStubFallback: false,
        })
        .then((raw) => {
          const candidate =
            raw && typeof raw === 'object' && 'translations' in raw && typeof raw.translations === 'object' && raw.translations !== null
              ? (raw.translations as Record<string, unknown>)
              : raw && typeof raw === 'object'
              ? raw
              : {};
          const normalized: Record<string, string> = {};
          for (const key of Object.keys(shortFields)) {
            const val = candidate[key];
            if (typeof val === 'string' && val.trim()) {
              normalized[key] = val.trim();
            }
          }
          return normalized;
        })
    );
  }

  for (const [key, htmlValue] of richEntries) {
    const htmlPrompt = `You are a professional technical translator for CIC Technology.
Domain context: ${domainContext}.
Translate the user-supplied HTML/rich-text content accurately into ${targetLanguageName}.
CRITICAL RULES:
1. Preserve ALL HTML tags, attributes, inline styles, classes, image URLs, links, tables, and embed shortcodes (e.g. [CTA:...], [FORM:...], [VIDEO:...]) completely intact.
2. Output ONLY the translated HTML content — do NOT wrap in Markdown fences or JSON.
3. NEVER use Markdown formatting such as **bold**, *italic*, or ### headings inside HTML — always use proper HTML tags (<strong>, <em>, <h2>, <h3>).`;

    const chunks = splitHtmlIntoChunks(htmlValue);
    tasks.push(
      Promise.all(
        chunks.map((chunk) =>
          llm.generateText
            ? llm.generateText({
                systemPrompt: htmlPrompt,
                userPrompt: chunk,
                temperature: 0.2,
                maxTokens: 32768,
                responseFormat: 'text',
                allowStubFallback: false,
              })
            : llm
                .generateStructured<{ html?: string }>({
                  systemPrompt: `${htmlPrompt}\nReturn JSON: { "html": "..." }`,
                  userPrompt: chunk,
                  temperature: 0.2,
                  maxTokens: 32768,
                  allowStubFallback: false,
                })
                .then((res) => String(res?.html ?? ''))
        )
      ).then((translatedChunks): [string, string] => [
        key,
        convertInlineMarkdownBoldInHtml(
          translatedChunks.map((part) => part.trim()).filter(Boolean).join('\n'),
        ),
      ])
    );
  }

  const results = await Promise.all(tasks);
  const merged: Record<string, string> = {};

  for (const item of results) {
    if (Array.isArray(item)) {
      const [key, translatedHtml] = item;
      if (translatedHtml) merged[key] = translatedHtml;
    } else {
      Object.assign(merged, item);
    }
  }

  if (Object.keys(merged).length === 0) {
    throw new Error('AI chưa trả về kết quả dịch hợp lệ. Vui lòng thử lại.');
  }

  return merged;
}
