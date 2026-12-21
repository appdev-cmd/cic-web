import { z } from 'zod';
import {
  parseProjectPageConfig,
  PROJECT_LAYOUT_MODES,
} from '../domain/projectLayoutContract';

/** Write contract mirrors cic_projects constraints; UI-only fields are excluded. */
export const projectInputSchema = z.object({
  title: z.string().trim().min(1).max(255),
  alias: z.string().trim().min(1).max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  tagline: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  layout_mode: z.enum(PROJECT_LAYOUT_MODES).default('classic'),
  layout_config: z.string().nullable().optional(),
  layout_config_en: z.string().nullable().optional(),
  sector: z.string().max(150).nullable().optional(),
  solution: z.string().max(255).nullable().optional(),
  technologies: z.array(z.string().trim().min(1)).default([]),
  customer_name: z.string().max(255).nullable().optional(),
  location: z.string().max(255).nullable().optional(),
  start_year: z.number().int().min(1).max(9999).nullable().optional(),
  end_year: z.number().int().min(1).max(9999).nullable().optional(),
  is_ongoing: z.boolean().default(false),
  image: z.string().max(500).nullable().optional(),
  is_featured: z.boolean().default(false),
  published: z.boolean().default(false),
  ordering: z.number().int().min(0).default(0),
  seo_title: z.string().max(255).nullable().optional(),
  seo_keyword: z.string().max(500).nullable().optional(),
  seo_description: z.string().nullable().optional(),
  title_en: z.string().max(255).nullable().optional(),
  alias_en: z.string().max(255).nullable().optional(),
  tagline_en: z.string().nullable().optional(),
  summary_en: z.string().nullable().optional(),
  content_en: z.string().nullable().optional(),
  sector_en: z.string().max(150).nullable().optional(),
  solution_en: z.string().max(255).nullable().optional(),
  location_en: z.string().max(255).nullable().optional(),
  seo_title_en: z.string().max(255).nullable().optional(),
  seo_keyword_en: z.string().max(500).nullable().optional(),
  seo_description_en: z.string().nullable().optional(),
}).refine((value) => value.end_year == null || value.start_year == null || value.end_year >= value.start_year, { path: ['end_year'], message: 'end_year must be greater than or equal to start_year' })
  .refine((value) => !value.is_ongoing || value.end_year == null, { path: ['end_year'], message: 'Ongoing projects cannot have an end_year' })
  .refine((value) => !value.layout_config?.trim() || Boolean(parseProjectPageConfig(value.layout_config)), { path: ['layout_config'], message: 'Invalid project layout_config JSON schema' })
  .refine((value) => !value.layout_config_en?.trim() || Boolean(parseProjectPageConfig(value.layout_config_en)), { path: ['layout_config_en'], message: 'Invalid project layout_config_en JSON schema' });

export type ProjectInput = z.infer<typeof projectInputSchema>;
