import { z } from 'zod';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type AppLocale,
} from '@/shared/i18n/config';

/**
 * Single Source of Truth for Public Chatbot contracts, Zod schemas,
 * Gemini structured responseSchema, and pure context helpers.
 */

export const CHATBOT_MAX_MESSAGE_LENGTH = 600;
export const CHATBOT_MAX_HISTORY_TURNS = 6;
export const CHATBOT_MAX_LAST_CITED_IDS = 4;
export const CHATBOT_ENTITY_REF_PATTERN = /^(product|service|project|event):(\d+)$/;

export const ChatbotLocaleSchema = z.enum(SUPPORTED_LOCALES);
export type ChatbotLocale = AppLocale;

export const ChatbotEntityTypeSchema = z.enum(['product', 'service', 'project', 'event']);
export type ChatbotEntityType = z.infer<typeof ChatbotEntityTypeSchema>;

export const ChatbotIntentSchema = z.enum([
  'PRODUCT_CONSULT',
  'SERVICE_CONSULT',
  'PROJECT_OR_EVENT',
  'CONTACT_OR_QUOTE',
  'GREETING',
  'COMPETITOR_MENTION',
  'OUT_OF_SCOPE',
]);
export type ChatbotIntent = z.infer<typeof ChatbotIntentSchema>;

export const ChatbotCitedItemSchema = z.object({
  refId: z.string().regex(CHATBOT_ENTITY_REF_PATTERN),
  type: ChatbotEntityTypeSchema,
  id: z.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  url: z.string().trim().min(1).max(300),
  brand: z.string().trim().max(120).optional(),
});
export type ChatbotCitedItem = z.infer<typeof ChatbotCitedItemSchema>;

export const ChatbotActionDirectiveSchema = z.object({
  type: z.enum(['consultation', 'navigate']),
  label: z.string().trim().min(1).max(80),
  href: z.string().trim().max(300).optional(),
});
export type ChatbotActionDirective = z.infer<typeof ChatbotActionDirectiveSchema>;

export const ChatbotHistoryTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().trim().min(1).max(CHATBOT_MAX_MESSAGE_LENGTH),
});
export type ChatbotHistoryTurn = z.infer<typeof ChatbotHistoryTurnSchema>;

export const ChatbotRequestSchema = z.object({
  message: z.string().trim().min(1).max(CHATBOT_MAX_MESSAGE_LENGTH),
  sessionId: z.string().trim().min(1).max(120).optional(),
  locale: ChatbotLocaleSchema.default(DEFAULT_LOCALE),
  currentPath: z.string().trim().max(260).optional(),
  history: z.array(ChatbotHistoryTurnSchema).max(CHATBOT_MAX_HISTORY_TURNS).optional().default([]),
  lastCitedIds: z
    .array(z.string().regex(CHATBOT_ENTITY_REF_PATTERN))
    .max(CHATBOT_MAX_LAST_CITED_IDS)
    .optional()
    .default([]),
});
export type ChatbotRequest = z.infer<typeof ChatbotRequestSchema>;

export const ChatbotResponseSchema = z.object({
  reply: z.string().trim().min(1),
  intent: ChatbotIntentSchema,
  citations: z.array(ChatbotCitedItemSchema).max(4),
  suggestions: z.array(z.string()).max(3),
  actionBtn: ChatbotActionDirectiveSchema.nullable(),
  mode: z.enum(['grounded_ai', 'external_api', 'rule_fallback']),
});
export type ChatbotResponse = z.infer<typeof ChatbotResponseSchema>;

/**
 * Pluggable engine contract so CIC can switch between grounded local LLM,
 * external dedicated AI Chatbot API, or deterministic rule fallback without touching UI.
 */
export interface ChatbotEngine {
  readonly name: string;
  reply(input: ChatbotRequest): Promise<ChatbotResponse>;
}

export const LlmRawChatbotOutputSchema = z.object({
  intent: ChatbotIntentSchema,
  citedRefIds: z.array(z.string().trim()).max(6).default([]),
  replyText: z.string().trim().min(1).max(2000),
  needsConsultation: z.boolean().default(false),
  followUpSuggestions: z.array(z.string().trim().min(1).max(80)).max(3).default([]),
});
export type LlmRawChatbotOutput = z.infer<typeof LlmRawChatbotOutputSchema>;

/**
 * Gemini v1beta responseSchema (OpenAPI-subset JSON Schema without additionalProperties).
 */
export const GEMINI_CHATBOT_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    intent: {
      type: 'STRING',
      enum: [
        'PRODUCT_CONSULT',
        'SERVICE_CONSULT',
        'PROJECT_OR_EVENT',
        'CONTACT_OR_QUOTE',
        'GREETING',
        'COMPETITOR_MENTION',
        'OUT_OF_SCOPE',
      ],
      description: 'Classified user intent strictly from the CIC consultation scope.',
    },
    citedRefIds: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Exact refId strings copied from <db_context> (e.g. product:12, service:3).',
    },
    replyText: {
      type: 'STRING',
      description: 'Concise, grounded response in the requested locale using plain text and short bullets.',
    },
    needsConsultation: {
      type: 'BOOLEAN',
      description: 'True when user asks for pricing, quotation, demo, implementation, or deeper specialist support.',
    },
    followUpSuggestions: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Up to 3 short follow-up questions in the requested locale.',
    },
  },
  required: ['intent', 'citedRefIds', 'replyText', 'needsConsultation', 'followUpSuggestions'],
} as const;

/**
 * Conservative default list of common competing resellers/brands outside CIC's distribution.
 * Note: Any brand actively published in `cic_manufactories` is automatically whitelisted at runtime,
 * and neutral interoperability formats (IFC, DWG, DXF, BIM, CAD, Revit, AutoCAD, Tekla) are excluded.
 */
export const DEFAULT_COMPETITOR_BLACKLIST: string[] = [];

export const INTEROPERABILITY_SAFE_TERMS = new Set<string>([
  'ifc',
  'dwg',
  'dxf',
  'bim',
  'cad',
  'revit',
  'autocad',
  'tekla',
  'pdf',
  'excel',
  'step',
  'iges',
  'obj',
  'fbx',
  'gltf',
]);

/**
 * Normalizes Vietnamese text into lowercase ASCII for diacritic-insensitive matching
 * without relying on Postgres `unaccent`.
 */
export function stripVietnameseDiacritics(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function parseEntityRefId(refId: string): { type: ChatbotEntityType; id: number } | null {
  const match = refId.trim().match(CHATBOT_ENTITY_REF_PATTERN);
  if (!match) return null;
  const id = Number(match[2]);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return { type: match[1] as ChatbotEntityType, id };
}

/**
 * Extracts entity type & canonical slug from a public CIC route path
 * (used for page-context pinning in follow-up retrieval).
 */
export function parsePublicEntityPath(
  pathname?: string
): { type: ChatbotEntityType; slug: string } | null {
  if (!pathname) return null;
  const cleanPath = pathname.split('?')[0].split('#')[0].trim().replace(/\/+$/, '');
  if (!cleanPath) return null;

  const withoutLocale = cleanPath.replace(/^\/en(?=\/|$)/i, '') || '/';
  const match = withoutLocale.match(/^\/(products|services|projects|events)\/([^/]+)$/i);
  if (!match) return null;

  const section = match[1].toLowerCase();
  let slug = decodeURIComponent(match[2]).trim();
  if (!slug) return null;

  const typeMap: Record<string, ChatbotEntityType> = {
    products: 'product',
    services: 'service',
    projects: 'project',
    events: 'event',
  };
  const type = typeMap[section];
  if (!type) return null;

  if (type === 'product' && /-p\d+$/i.test(slug)) {
    slug = slug.replace(/-p\d+$/i, '');
  } else if (type === 'service' && /-s\d+$/i.test(slug)) {
    slug = slug.replace(/-s\d+$/i, '');
  }

  return { type, slug };
}
