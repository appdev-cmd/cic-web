import { z } from 'zod';
import { serviceDomainKeySchema } from '../domain/serviceCatalogContract';
import {
  parseServiceLandingConfig,
  serviceLayoutModeSchema,
  serviceThemeAccentSchema,
  serviceVisualPresetSchema,
} from '../domain/serviceLandingContract';

const optionalLandingConfigJsonSchema = z
  .string()
  .max(500_000)
  .nullable()
  .optional()
  .default('')
  .refine(
    (val) => {
      if (!val || !val.trim()) return true;
      return parseServiceLandingConfig(val) !== null;
    },
    { message: 'Cấu trúc Landing Page (landingConfig) không hợp lệ.' },
  );

export const serviceLocaleSchema = z.enum(['vi', 'en']);
export const serviceIdSchema = z.coerce.number().int().positive();
export const serviceInputSchema = z.object({
  title: z.string().trim().min(1).max(255),
  alias: z.string().trim().min(1).max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  summary: z.string().trim().max(10000),
  content: z.string().max(1_000_000),
  tags: z.string().trim().max(255),
  categoryKey: serviceDomainKeySchema.optional().default('construction_bim'),
  image: z.string().trim().max(2000),
  seoTitle: z.string().trim().max(255),
  seoKeywords: z.string().trim().max(255),
  seoDescription: z.string().trim().max(255),
  published: z.boolean(),
  ordering: z.coerce.number().int().min(0).max(1_000_000),
  relatedProductIds: z.array(z.coerce.number().int().positive()).max(100),
  layoutMode: serviceLayoutModeSchema.optional().default('article'),
  themeAccent: serviceThemeAccentSchema.optional().default('orange'),
  cardVisualPreset: serviceVisualPresetSchema.optional().default('image'),
  landingConfig: optionalLandingConfigJsonSchema,
  landingConfigEn: optionalLandingConfigJsonSchema,
  title_en: z.string().trim().max(255).optional().default(''),
  alias_en: z.string().trim().max(255).optional().default(''),
  summary_en: z.string().trim().max(10000).optional().default(''),
  content_en: z.string().max(1_000_000).optional().default(''),
  seo_title_en: z.string().trim().max(255).optional().default(''),
  seo_keyword_en: z.string().trim().max(255).optional().default(''),
  seo_description_en: z.string().trim().max(255).optional().default(''),
});

export type ServiceInput = z.infer<typeof serviceInputSchema>;
