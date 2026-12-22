import { z } from 'zod';
import {
  CMS_DEPENDENCY_ENTITY_TYPES,
  DEPENDENCY_RELATION_KEYS,
} from '../types';

export const dependencyEntityTypeSchema = z.enum(CMS_DEPENDENCY_ENTITY_TYPES);
export const dependencyRelationKeySchema = z.enum(DEPENDENCY_RELATION_KEYS);
export const dependencyLocaleSchema = z.enum(['vi', 'en']).default('vi');
export const dependencyIdSchema = z.union([z.string(), z.number()]).transform((value) => String(value).trim()).pipe(z.string().min(1).max(120));

export const inspectDependencyInputSchema = z.object({
  entityType: dependencyEntityTypeSchema,
  entityId: dependencyIdSchema,
  locale: dependencyLocaleSchema.optional(),
});

export const unlinkDependencyInputSchema = z.object({
  entityType: dependencyEntityTypeSchema,
  entityId: dependencyIdSchema,
  locale: dependencyLocaleSchema.optional(),
  relationKey: dependencyRelationKeySchema,
  dependentId: dependencyIdSchema.optional(),
  extra: z.string().max(120).optional(),
  unlinkAllInGroup: z.boolean().optional(),
});

export const reassignDependencyInputSchema = z.object({
  entityType: dependencyEntityTypeSchema,
  entityId: dependencyIdSchema,
  locale: dependencyLocaleSchema.optional(),
  relationKey: dependencyRelationKeySchema,
  replacementId: dependencyIdSchema,
  dependentId: dependencyIdSchema.optional(),
});

export type InspectDependencyInput = z.infer<typeof inspectDependencyInputSchema>;
export type UnlinkDependencyInput = z.infer<typeof unlinkDependencyInputSchema>;
export type ReassignDependencyInput = z.infer<typeof reassignDependencyInputSchema>;
