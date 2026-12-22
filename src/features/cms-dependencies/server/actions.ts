'use server';

import { can, getCurrentCmsPrincipal, type CmsPrincipal } from '@/server/auth/guards';
import { AppError } from '@/server/errors';
import {
  inspectDependencyInputSchema,
  reassignDependencyInputSchema,
  unlinkDependencyInputSchema,
} from '../schemas/dependencyInput';
import type {
  CmsDependencyEntityType,
  CmsDependencyMutationResult,
  CmsDependencyReport,
} from '../types';
import { inspectCmsDependencies } from './inspect';
import { executeReassignDependency, executeUnlinkDependency } from './unlink';

function permissionModulesFor(entityType: CmsDependencyEntityType): string[] {
  switch (entityType) {
    case 'product':
      return ['products'];
    case 'service':
      return ['services'];
    case 'product_category':
    case 'product_application':
    case 'product_type':
    case 'product_brand':
    case 'sales_owner':
      return ['product_settings', 'products'];
    case 'news_category':
      return ['news'];
    case 'email_template':
      return ['email_templates'];
    case 'form':
      return ['forms', 'contents'];
    case 'cta':
      return ['cta', 'contents'];
    case 'menu_group':
      return ['menu', 'frontend_menus', 'contents'];
  }
}

async function authorizeDependencyAction(
  entityType: CmsDependencyEntityType,
  actions: readonly string[],
): Promise<CmsPrincipal> {
  const principal = await getCurrentCmsPrincipal();
  if (principal.isAdministrator) return principal;
  const modules = permissionModulesFor(entityType);
  const allowed = modules.some((mod) => actions.some((action) => can(principal, mod, action)));
  if (!allowed) {
    throw new AppError('Bạn không có quyền xem hoặc xử lý liên kết của mục này.', 'FORBIDDEN');
  }
  return principal;
}

export async function inspectCmsDependenciesAction(rawInput: unknown): Promise<CmsDependencyReport> {
  const input = inspectDependencyInputSchema.parse(rawInput);
  await authorizeDependencyAction(input.entityType, ['view', 'edit', 'delete']);
  return inspectCmsDependencies(input.entityType, input.entityId, input.locale ?? 'vi');
}

export async function unlinkCmsDependencyAction(rawInput: unknown): Promise<CmsDependencyMutationResult> {
  const input = unlinkDependencyInputSchema.parse(rawInput);
  const actor = await authorizeDependencyAction(input.entityType, ['edit', 'delete']);
  const result = await executeUnlinkDependency(input, actor);
  const report = await inspectCmsDependencies(input.entityType, input.entityId, input.locale ?? 'vi');
  return {
    ok: true,
    affectedCount: result.affectedCount,
    message: result.message,
    report,
  };
}

export async function reassignCmsDependenciesAction(rawInput: unknown): Promise<CmsDependencyMutationResult> {
  const input = reassignDependencyInputSchema.parse(rawInput);
  const actor = await authorizeDependencyAction(input.entityType, ['edit', 'delete']);
  const result = await executeReassignDependency(input, actor);
  const report = await inspectCmsDependencies(input.entityType, input.entityId, input.locale ?? 'vi');
  return {
    ok: true,
    affectedCount: result.affectedCount,
    message: result.message,
    report,
  };
}
