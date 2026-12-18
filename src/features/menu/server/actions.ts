'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { getPostgresClient, withTransaction } from '@/server/db/postgres';
import { requireMenuPermission } from '../permissions';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from '@/server/audit/registry';
import { writeAuditEvent } from '@/server/audit/writer';
import { invalidateNavigationCache } from './queries';
import {
  normalizeMenuDisplayStyle,
  parseMegaMenuFooterConfig,
  saveMenuItemInputSchema,
} from '../domain/megaMenuContract';
import type { MenuGroupDto, MenuItemDto, ReorderMenuItemInput, SaveMenuGroupInput, SaveMenuItemInput } from '../domain/types';

function refreshMenuCaches() {
  invalidateNavigationCache();
  try {
    revalidateTag('public-navigation', 'max');
  } catch {
    // Ignore outside request context
  }
  revalidatePath('/cms/frontend-menus');
  revalidatePath('/cms/menu');
  revalidatePath('/');
  revalidatePath('/en');
}

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Server Action: Creates or updates a menu item.
 */
export async function saveMenuItemAction(
  input: SaveMenuItemInput,
  workspace: 'vi' | 'en' = 'vi'
): Promise<ActionResult<MenuItemDto>> {
  try {
    const parsed = saveMenuItemInputSchema.parse(input);
    const isEn = workspace === 'en';
    const isCreate = !parsed.id || parsed.id.startsWith('item_') || isNaN(Number(parsed.id));
    const actor = await requireMenuPermission(isCreate ? 'create' : 'edit');
    const sql = getPostgresClient();

    const groupId = Number(parsed.group_id);
    const parentId = parsed.parent_id ? Number(parsed.parent_id) : null;
    const target = parsed.open_in_new_tab ? '_blank' : '_self';
    const ordering = Number(parsed.display_order || 1);
    const level = Number(parsed.depth || 0);
    const published = parsed.is_visible !== false;
    const icon = parsed.icon_name || null;
    const name = parsed.label.trim();
    const link = parsed.url.trim();
    const displayStyle =
      parentId === null && level === 0
        ? normalizeMenuDisplayStyle(parsed.display_style)
        : 'dropdown';
    const description = parsed.description?.trim() ? parsed.description.trim() : null;
    const megaFooterConfig =
      displayStyle === 'mega_menu' ? parseMegaMenuFooterConfig(parsed.mega_footer_config) : null;

    let resultItem: MenuItemDto;

    if (isCreate) {
      const rows = isEn
        ? await sql`
            INSERT INTO cic_menus_items (
              group_id, parent_id, name, link, name_en, link_en, target, ordering, level, published, icon,
              display_style, description, description_en, mega_footer_config, mega_footer_config_en,
              show_admin, is_rewrite, created_time, updated_time
            ) VALUES (
              ${groupId}, ${parentId}, ${name}, ${link}, ${name}, ${link}, ${target}, ${ordering}, ${level}, ${published}, ${icon},
              ${displayStyle}, ${description}, ${description}, ${megaFooterConfig ? sql.json(megaFooterConfig as never) : null}, ${megaFooterConfig ? sql.json(megaFooterConfig as never) : null},
              true, true, now(), now()
            ) RETURNING id
          `
        : await sql`
            INSERT INTO cic_menus_items (
              group_id, parent_id, name, link, target, ordering, level, published, icon,
              display_style, description, mega_footer_config,
              show_admin, is_rewrite, created_time, updated_time
            ) VALUES (
              ${groupId}, ${parentId}, ${name}, ${link}, ${target}, ${ordering}, ${level}, ${published}, ${icon},
              ${displayStyle}, ${description}, ${megaFooterConfig ? sql.json(megaFooterConfig as never) : null},
              true, true, now(), now()
            ) RETURNING id
          `;

      const newId = String(rows[0].id);
      resultItem = {
        id: newId,
        group_id: String(groupId),
        parent_id: parentId != null ? String(parentId) : null,
        depth: level,
        display_order: ordering,
        label: name,
        url: link,
        open_in_new_tab: parsed.open_in_new_tab,
        icon_name: icon || undefined,
        is_visible: published,
        display_style: displayStyle,
        description: description || undefined,
        mega_footer_config: megaFooterConfig,
      };

      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.MENU_CREATED,
        entityType: AUDIT_ENTITY_TYPES.MENU,
        entityId: newId,
        entityTitle: name,
        module: 'menu',
        workspace,
        result: 'success',
        after: resultItem,
      });
    } else {
      const itemId = Number(parsed.id);
      if (isEn) {
        await sql`
          UPDATE cic_menus_items
          SET group_id = ${groupId},
              parent_id = ${parentId},
              name_en = ${name},
              link_en = ${link},
              target = ${target},
              ordering = ${ordering},
              level = ${level},
              published = ${published},
              icon = ${icon},
              display_style = ${displayStyle},
              description_en = ${description},
              mega_footer_config_en = ${megaFooterConfig ? sql.json(megaFooterConfig as never) : null},
              updated_time = now()
          WHERE id = ${itemId}
        `;
      } else {
        await sql`
          UPDATE cic_menus_items
          SET group_id = ${groupId},
              parent_id = ${parentId},
              name = ${name},
              link = ${link},
              target = ${target},
              ordering = ${ordering},
              level = ${level},
              published = ${published},
              icon = ${icon},
              display_style = ${displayStyle},
              description = ${description},
              mega_footer_config = ${megaFooterConfig ? sql.json(megaFooterConfig as never) : null},
              updated_time = now()
          WHERE id = ${itemId}
        `;
      }

      resultItem = {
        id: String(itemId),
        group_id: String(groupId),
        parent_id: parentId != null ? String(parentId) : null,
        depth: level,
        display_order: ordering,
        label: name,
        url: link,
        open_in_new_tab: parsed.open_in_new_tab,
        icon_name: icon || undefined,
        is_visible: published,
        display_style: displayStyle,
        description: description || undefined,
        mega_footer_config: megaFooterConfig,
      };

      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.MENU_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.MENU,
        entityId: String(itemId),
        entityTitle: name,
        module: 'menu',
        workspace,
        result: 'success',
        after: resultItem,
      });
    }

    refreshMenuCaches();
    return { success: true, data: resultItem };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể lưu mục menu.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Deletes a menu item.
 */
export async function deleteMenuItemAction(
  itemId: string,
  workspace: 'vi' | 'en' = 'vi'
): Promise<ActionResult<void>> {
  try {
    const actor = await requireMenuPermission('delete');
    const sql = getPostgresClient();
    const id = Number(itemId);

    await sql`DELETE FROM cic_menus_items WHERE id = ${id}`;

    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.MENU_DELETED,
      entityType: AUDIT_ENTITY_TYPES.MENU,
      entityId: itemId,
      entityTitle: `Mục menu #${itemId}`,
      module: 'menu',
      workspace,
      result: 'success',
    });

    refreshMenuCaches();
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể xóa mục menu.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Batch reorders menu items.
 */
export async function reorderMenuItemsAction(
  items: ReorderMenuItemInput[],
  workspace: 'vi' | 'en' = 'vi'
): Promise<ActionResult<void>> {
  try {
    const actor = await requireMenuPermission('reorder');

    await withTransaction(async (sql) => {
      for (const item of items) {
        const id = Number(item.id);
        if (isNaN(id)) continue;
        const parentId = item.parent_id ? Number(item.parent_id) : null;
        const ordering = Number(item.display_order);
        const depth = Number(item.depth);

        await sql`
          UPDATE cic_menus_items
          SET parent_id = ${parentId},
              ordering = ${ordering},
              level = ${depth},
              updated_time = now()
          WHERE id = ${id}
        `;
      }

      await writeAuditEvent(
        actor,
        {
          action: AUDIT_ACTIONS.MENU_REORDERED,
          entityType: AUDIT_ENTITY_TYPES.MENU,
          entityId: 'batch',
          entityTitle: `Sắp xếp ${items.length} mục menu`,
          module: 'menu',
          workspace,
          result: 'success',
          after: { count: items.length },
        },
        sql
      );
    });

    refreshMenuCaches();
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể sắp xếp menu.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Toggles menu item visibility.
 */
export async function toggleMenuItemVisibilityAction(
  itemId: string,
  isVisible: boolean,
  workspace: 'vi' | 'en' = 'vi'
): Promise<ActionResult<void>> {
  try {
    const actor = await requireMenuPermission('publish');
    const sql = getPostgresClient();
    const id = Number(itemId);

    await sql`UPDATE cic_menus_items SET published = ${isVisible}, updated_time = now() WHERE id = ${id}`;

    await writeAuditEvent(actor, {
      action: AUDIT_ACTIONS.MENU_UPDATED,
      entityType: AUDIT_ENTITY_TYPES.MENU,
      entityId: itemId,
      entityTitle: `Mục menu #${itemId}`,
      module: 'menu',
      workspace,
      result: 'success',
      after: { published: isVisible },
    });

    refreshMenuCaches();
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể đổi trạng thái hiển thị.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Creates or updates a menu group.
 */
export async function saveMenuGroupAction(
  input: SaveMenuGroupInput,
  workspace: 'vi' | 'en' = 'vi'
): Promise<ActionResult<MenuGroupDto>> {
  try {
    const isCreate = !input.id || input.id.startsWith('grp_') || isNaN(Number(input.id));
    const actor = await requireMenuPermission(isCreate ? 'create' : 'edit');
    const sql = getPostgresClient();
    const isEn = workspace === 'en';
    const name = input.name.trim();
    const ordering = Number(input.ordering || 1);
    const published = input.published !== false;

    let resultGroup: MenuGroupDto;

    if (isCreate) {
      const rows = isEn
        ? await sql`
            INSERT INTO cic_menus_groups (group_name, group_name_en, published, ordering)
            VALUES (${name}, ${name}, ${published}, ${ordering})
            RETURNING id
          `
        : await sql`
            INSERT INTO cic_menus_groups (group_name, published, ordering)
            VALUES (${name}, ${published}, ${ordering})
            RETURNING id
          `;

      const newId = String(rows[0].id);
      resultGroup = { id: newId, name, published, ordering };

      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.MENU_CREATED,
        entityType: AUDIT_ENTITY_TYPES.MENU,
        entityId: newId,
        entityTitle: `Nhóm menu: ${name}`,
        module: 'menu',
        workspace,
        result: 'success',
        after: resultGroup,
      });
    } else {
      const id = Number(input.id);
      if (isEn) {
        await sql`
          UPDATE cic_menus_groups
          SET group_name_en = ${name}, published = ${published}, ordering = ${ordering}
          WHERE id = ${id}
        `;
      } else {
        await sql`
          UPDATE cic_menus_groups
          SET group_name = ${name}, published = ${published}, ordering = ${ordering}
          WHERE id = ${id}
        `;
      }

      resultGroup = { id: String(id), name, published, ordering };

      await writeAuditEvent(actor, {
        action: AUDIT_ACTIONS.MENU_UPDATED,
        entityType: AUDIT_ENTITY_TYPES.MENU,
        entityId: String(id),
        entityTitle: `Nhóm menu: ${name}`,
        module: 'menu',
        workspace,
        result: 'success',
        after: resultGroup,
      });
    }

    refreshMenuCaches();
    return { success: true, data: resultGroup };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể lưu nhóm menu.';
    return { success: false, error: message };
  }
}

/**
 * Server Action: Deletes a menu group and all its items.
 */
export async function deleteMenuGroupAction(
  groupId: string,
  workspace: 'vi' | 'en' = 'vi'
): Promise<ActionResult<void>> {
  try {
    const actor = await requireMenuPermission('delete');
    const id = Number(groupId);

    await withTransaction(async (tx) => {
      await tx`DELETE FROM cic_menus_items WHERE group_id = ${id}`;
      await tx`DELETE FROM cic_menus_groups WHERE id = ${id}`;

      await writeAuditEvent(
        actor,
        {
          action: AUDIT_ACTIONS.MENU_DELETED,
          entityType: AUDIT_ENTITY_TYPES.MENU,
          entityId: groupId,
          entityTitle: `Nhóm menu #${groupId}`,
          module: 'menu',
          workspace,
          result: 'success',
        },
        tx
      );
    });

    refreshMenuCaches();
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không thể xóa nhóm menu.';
    return { success: false, error: message };
  }
}
