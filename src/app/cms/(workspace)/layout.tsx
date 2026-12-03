import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { requireCmsPageAccess } from '@/server/auth/page-guards';
import type { CmsUser } from '@/cms/types';
import type { CmsLocale } from '@/cms/data/CmsDataSource';
import { getPermittedCmsMenuGroups } from '@/cms/config/navigation';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { getShellUserSummary } from '@/features/users/server/self-account-queries';
import { CmsShellClient } from '../CmsShellClient';

export default async function CmsWorkspaceLayout({ children }: Readonly<{ children: ReactNode }>) {
  await cookies();
  const initialWorkspaceLocale: CmsLocale = 'vi';
  const [access, publicSettings] = await Promise.all([
    requireCmsPageAccess(),
    getPublicSystemSettings('vi'),
  ]);
  const shellUserSummary = await getShellUserSummary(access.legacyUserId);
  const brandLogoUrl = (publicSettings.values.logo || publicSettings.values.logo_white || '').trim();
  const userRole: CmsUser['role'] = access.roleCodes.includes('superadmin')
    ? 'superadmin'
    : access.roleCodes.includes('admin')
    ? 'admin'
    : 'viewer';
  const allowedModules = access.isAdministrator
    ? null
    : [...new Set(access.permissions.filter((item) => item.action === 'view').map((item) => item.module))];

  const currentUser: CmsUser = {
    id: String(access.legacyUserId),
    username: access.username,
    full_name: access.fullName,
    email: access.email,
    role: userRole,
    user_avatar: shellUserSummary.avatar || undefined,
    last_login_time: shellUserSummary.lastVisitTime || undefined,
    status: 'active',
  };
  const menuGroups = getPermittedCmsMenuGroups(allowedModules);

  return (
    <CmsShellClient
      currentUser={currentUser}
      menuGroups={menuGroups}
      userRole={userRole}
      initialWorkspaceLocale={initialWorkspaceLocale}
      brandLogoUrl={brandLogoUrl}
    >
      {children}
    </CmsShellClient>
  );
}
