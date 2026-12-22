import 'server-only';
import { getPostgresClient } from '@/server/db/postgres';
import type { CmsDependencyEntityType, CmsDependencyGroup, CmsDependencyReport } from '../types';
import {
  inspectProductApplicationDependencies,
  inspectProductBrandDependencies,
  inspectProductCategoryDependencies,
  inspectProductDependencies,
  inspectProductTypeDependencies,
  inspectSalesOwnerDependencies,
  inspectServiceDependencies,
} from './inspectors/catalogInspectors';
import {
  inspectCtaDependencies,
  inspectEmailTemplateDependencies,
  inspectFormDependencies,
  inspectMenuGroupDependencies,
  inspectNewsCategoryDependencies,
} from './inspectors/contentInspectors';

export async function inspectCmsDependencies(
  entityType: CmsDependencyEntityType,
  entityId: string,
  locale: 'vi' | 'en' = 'vi',
): Promise<CmsDependencyReport> {
  const sql = getPostgresClient();
  let result: { entityLabel: string; groups: CmsDependencyGroup[] };

  switch (entityType) {
    case 'product':
      result = await inspectProductDependencies(sql, entityId, locale);
      break;
    case 'service':
      result = await inspectServiceDependencies(sql, entityId, locale);
      break;
    case 'product_category':
      result = await inspectProductCategoryDependencies(sql, entityId, locale);
      break;
    case 'product_application':
      result = await inspectProductApplicationDependencies(sql, entityId, locale);
      break;
    case 'product_type':
      result = await inspectProductTypeDependencies(sql, entityId, locale);
      break;
    case 'product_brand':
      result = await inspectProductBrandDependencies(sql, entityId, locale);
      break;
    case 'sales_owner':
      result = await inspectSalesOwnerDependencies(sql, entityId, locale);
      break;
    case 'news_category':
      result = await inspectNewsCategoryDependencies(sql, entityId, locale);
      break;
    case 'email_template':
      result = await inspectEmailTemplateDependencies(sql, entityId);
      break;
    case 'form':
      result = await inspectFormDependencies(sql, entityId);
      break;
    case 'cta':
      result = await inspectCtaDependencies(sql, entityId);
      break;
    case 'menu_group':
      result = await inspectMenuGroupDependencies(sql, entityId, locale);
      break;
  }

  const blockingCount = result.groups.filter((g) => g.blocking).reduce((sum, g) => sum + g.totalCount, 0);
  const warningCount = result.groups.filter((g) => !g.blocking).reduce((sum, g) => sum + g.totalCount, 0);

  return {
    entityType,
    entityId: String(entityId),
    entityLabel: result.entityLabel,
    blockingCount,
    warningCount,
    canDeleteNow: blockingCount === 0,
    groups: result.groups,
  };
}
