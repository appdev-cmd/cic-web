export const CMS_DEPENDENCY_ENTITY_TYPES = [
  'product',
  'service',
  'product_category',
  'product_application',
  'product_type',
  'product_brand',
  'sales_owner',
  'news_category',
  'email_template',
  'form',
  'cta',
  'menu_group',
] as const;

export type CmsDependencyEntityType = (typeof CMS_DEPENDENCY_ENTITY_TYPES)[number];

export type DependencyActionKind = 'unlink' | 'reassign' | 'navigate';

export const DEPENDENCY_RELATION_KEYS = [
  'product.related_by_products',
  'product.used_by_projects',
  'product.used_by_services',
  'product.referenced_by_pages',
  'service.used_by_projects',
  'service.referenced_by_pages',
  'product_category.child_categories',
  'product_category.used_by_products',
  'product_application.used_by_products',
  'product_type.used_by_products',
  'product_brand.used_by_products',
  'sales_owner.assigned_products',
  'news_category.child_categories',
  'news_category.used_by_news',
  'email_template.used_by_forms',
  'email_template.used_by_ctas',
  'form.used_by_ctas',
  'form.used_by_embeds',
  'form.submissions',
  'cta.used_by_embeds',
  'menu_group.menu_items',
] as const;

export type DependencyRelationKey = (typeof DEPENDENCY_RELATION_KEYS)[number];

export interface CmsDependencyRecord {
  id: string;
  label: string;
  secondaryLabel?: string;
  status?: string;
  cmsHref: string;
  extra?: string;
}

export interface CmsDependencyReassignOption {
  id: string;
  label: string;
}

export interface CmsDependencyGroup {
  relationKey: DependencyRelationKey;
  title: string;
  description: string;
  blocking: boolean;
  actionKind: DependencyActionKind;
  totalCount: number;
  items: CmsDependencyRecord[];
  reassignOptions?: CmsDependencyReassignOption[];
  reassignLabel?: string;
  unlinkItemLabel?: string;
  unlinkAllLabel?: string;
}

export interface CmsDependencyReport {
  entityType: CmsDependencyEntityType;
  entityId: string;
  entityLabel: string;
  blockingCount: number;
  warningCount: number;
  canDeleteNow: boolean;
  groups: CmsDependencyGroup[];
}

export interface CmsDependencyMutationResult {
  ok: boolean;
  affectedCount: number;
  message: string;
  report: CmsDependencyReport;
}
