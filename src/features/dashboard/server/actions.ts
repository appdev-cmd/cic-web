'use server';

import { revalidatePath } from 'next/cache';
import { requireCmsAccess } from '@/server/auth/guards';
import { getPostgresClient } from '@/server/db/postgres';
import { writeAuditEvent } from '@/server/audit/writer';
import {
  addCustomerRequestNote,
  updateCustomerRequestStatus,
} from '@/features/customer-requests/server/mutations';
import {
  invalidateCmsDashboardCache,
  getDashboardOperationsMetrics,
  getRecentDashboardRequests,
} from './queries';
import type {
  ContactMessage,
  DashboardOperationsMetrics,
  DashboardTimeFilterType,
  ProductRegistration,
} from '@/cms/types';
import type { CmsLocale } from '@/cms/data/CmsDataSource';

export async function updateDashboardItemStatusAction(
  type: 'contact' | 'registration' | 'pending',
  id: string,
  newStatus: string,
  note?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const access = await requireCmsAccess();
    const sql = getPostgresClient();
    const numericId = Number.parseInt(id, 10);

    if (!Number.isSafeInteger(numericId) || numericId <= 0) {
      return { success: false, error: 'Mã định danh không hợp lệ.' };
    }

    const trimmedNote = typeof note === 'string' ? note.trim() : '';

    if (type === 'contact') {
      const [existing] = await sql<
        Array<{ id: number; fullname: string | null; email: string | null; locale: string | null }>
      >`
        SELECT id, fullname, email, locale
        FROM cic_contact
        WHERE id = ${numericId}
        LIMIT 1
      `;
      if (!existing) {
        return { success: false, error: 'Không tìm thấy yêu cầu liên hệ cần cập nhật.' };
      }

      const unifiedId = `contact:${numericId}`;
      const targetRequestStatus = newStatus === 'completed' ? 'completed' : 'processing';
      await updateCustomerRequestStatus(unifiedId, targetRequestStatus, access);

      if (trimmedNote) {
        await addCustomerRequestNote(unifiedId, trimmedNote, access);
      }

      const workspace: 'vi' | 'en' = existing.locale === 'en' ? 'en' : 'vi';
      await writeAuditEvent(access, {
        action: 'customer_request.status_changed',
        entityType: 'customer_request',
        entityId: String(numericId),
        entityTitle: existing.fullname || existing.email || `Liên hệ #${numericId}`,
        module: 'dashboard',
        workspace,
        result: 'success',
        metadata: {
          sourceType: 'contact',
          status: targetRequestStatus,
          hasNote: Boolean(trimmedNote),
        },
      });
    } else if (type === 'registration') {
      const [existing] = await sql<
        Array<{ id: number; fullname: string | null; products_name: string | null }>
      >`
        SELECT id, fullname, products_name
        FROM cic_product_contact
        WHERE id = ${numericId}
        LIMIT 1
      `;
      if (!existing) {
        return { success: false, error: 'Không tìm thấy yêu cầu tư vấn sản phẩm cần cập nhật.' };
      }

      const unifiedId = `product_contact:${numericId}`;
      const targetRequestStatus =
        newStatus === 'quoted' || newStatus === 'completed' ? 'completed' : 'contacted';
      await updateCustomerRequestStatus(unifiedId, targetRequestStatus, access);

      if (trimmedNote) {
        await addCustomerRequestNote(unifiedId, trimmedNote, access);
      }

      await writeAuditEvent(access, {
        action: 'customer_request.status_changed',
        entityType: 'customer_request',
        entityId: String(numericId),
        entityTitle: existing.fullname
          ? `${existing.fullname}${existing.products_name ? ` (${existing.products_name})` : ''}`
          : `Tư vấn SP #${numericId}`,
        module: 'dashboard',
        workspace: 'vi',
        result: 'success',
        metadata: {
          sourceType: 'product_contact',
          status: targetRequestStatus,
          hasNote: Boolean(trimmedNote),
        },
      });
    } else if (type === 'pending') {
      const [prod] = await sql<Array<{ id: number; name: string | null }>>`
        UPDATE cic_products
        SET published = true
        WHERE id = ${numericId}
        RETURNING id, name
      `;
      if (prod) {
        await writeAuditEvent(access, {
          action: 'product.status_changed',
          entityType: 'product',
          entityId: String(numericId),
          entityTitle: prod.name || `Sản phẩm #${numericId}`,
          module: 'dashboard',
          workspace: 'vi',
          result: 'success',
        });
      } else {
        const [news] = await sql<Array<{ id: number; title: string | null }>>`
          UPDATE cic_news
          SET published = true
          WHERE id = ${numericId}
          RETURNING id, title
        `;
        if (!news) {
          return { success: false, error: 'Không tìm thấy nội dung cần xuất bản.' };
        }
        await writeAuditEvent(access, {
          action: 'news.status_changed',
          entityType: 'news',
          entityId: String(numericId),
          entityTitle: news.title || `Tin tức #${numericId}`,
          module: 'dashboard',
          workspace: 'vi',
          result: 'success',
        });
      }
    }

    invalidateCmsDashboardCache();
    revalidatePath('/cms/dashboard');
    revalidatePath('/cms/customer-requests');
    return { success: true };
  } catch (err: unknown) {
    console.error('Failed to update dashboard item status:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Có lỗi xảy ra khi cập nhật.',
    };
  }
}

export async function getDashboardOperationsMetricsAction(options: {
  filterType: DashboardTimeFilterType;
  fromDate?: string;
  toDate?: string;
  locale?: CmsLocale;
}): Promise<DashboardOperationsMetrics> {
  await requireCmsAccess();
  return getDashboardOperationsMetrics(options);
}

export async function refreshDashboardCustomerRequestsAction(
  locale: CmsLocale = 'vi'
): Promise<{
  ok: true;
  contacts: ContactMessage[];
  productRegistrations: ProductRegistration[];
} | {
  ok: false;
  error: string;
}> {
  try {
    await requireCmsAccess();
    invalidateCmsDashboardCache();
    const { contacts, productRegistrations } = await getRecentDashboardRequests(locale);
    return { ok: true, contacts, productRegistrations };
  } catch (error) {
    console.error('Failed to refresh dashboard customer requests:', error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Không thể làm mới danh sách yêu cầu.',
    };
  }
}
