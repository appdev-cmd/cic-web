import React, { Suspense, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

import { CmsHeader } from './CmsHeader';
import { CmsSidebar } from './CmsSidebar';
import { CmsBreadcrumb } from './CmsBreadcrumb';
import { CmsFooter } from './CmsFooter';
import { CmsCommandPalette } from './CmsCommandPalette';
import { CmsRightDrawer, DrawerItem } from './CmsRightDrawer';
import { MyAccountModal } from './MyAccountModal';
import { ChangePasswordModal } from './ChangePasswordModal';
import { CmsDrawerContext } from '../context/CmsDrawerContext';

import { CmsUser, type CmsMenuGroup } from '../types';
import { resolveCmsModule } from '../routing';
import type { CmsLocale } from '../data/CmsDataSource';
import { CmsWorkspaceLocaleProvider } from '../context/CmsWorkspaceLocaleContext';
import { getCmsDictionary } from '../i18n/cmsDictionary';
import { useCmsToast } from '../context/CmsToastContext';
import { CmsRouteProgressBar, startCmsProgressBar, stopCmsProgressBar } from './ui/CmsRouteProgressBar';
import { updateDashboardItemStatusAction } from '@/features/dashboard/server/actions';

export interface CmsDashboardProps {
  initialPath?: string;
  onSwitchToWebsite?: () => void;
  onLogout?: () => void;
  onNavigate?: (path: string) => void;
  currentUser: CmsUser;
  menuGroups: CmsMenuGroup[];
  userRole?: string;
  children?: ReactNode;
  moduleContent?: ReactNode;
  navigationPending?: boolean;
  initialWorkspaceLocale?: CmsLocale;
  brandLogoUrl?: string;
}

export const CmsDashboard: React.FC<CmsDashboardProps> = ({
  initialPath = '/cms/dashboard',
  children,
  onSwitchToWebsite,
  onLogout,
  onNavigate,
  currentUser: authenticatedUser,
  menuGroups,
  userRole = 'authenticated',
  moduleContent,
  navigationPending = false,
  initialWorkspaceLocale = 'vi',
  brandLogoUrl,
}) => {
  // Theme & Layout States (Default Light on SSR/initial render, then sync from localStorage on mount)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [hasHydratedTheme, setHasHydratedTheme] = useState<boolean>(false);

  useEffect(() => {
    let resolvedDark = false;
    try {
      const savedTheme = localStorage.getItem('cms_theme');
      if (savedTheme !== null) {
        resolvedDark = savedTheme === 'dark';
      } else {
        resolvedDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      }
    } catch {
      resolvedDark = false;
    }
    setIsDarkMode(resolvedDark);
    setHasHydratedTheme(true);
  }, []);

  useEffect(() => {
    if (!hasHydratedTheme) return;
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      document.body.classList.remove('dark');
    }
    try {
      localStorage.setItem('cms_theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDarkMode, hasHydratedTheme]);

  useEffect(() => {
    if (navigationPending) {
      startCmsProgressBar();
    } else {
      stopCmsProgressBar();
    }
  }, [navigationPending]);

  const workspaceLocale: CmsLocale = initialWorkspaceLocale;
  const handleToggleWorkspaceLocale = () => {};
  const cmsDict = getCmsDictionary(workspaceLocale);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const pathname = usePathname();
  const activePath = pathname || initialPath;
  const normalizedActivePath = activePath.split(/[?#]/, 1)[0].replace(/\/$/, '') || '/';
  const matchedMenuItem = menuGroups
    .flatMap((group) => group.items)
    .flatMap((item) => [item, ...(item.children ?? [])])
    .sort((left, right) => (right.path?.length ?? 0) - (left.path?.length ?? 0))
    .find(
      (item) =>
        item.path &&
        (normalizedActivePath === item.path || normalizedActivePath.startsWith(`${item.path}/`))
    );
  const currentPageTitle =
    activePath.includes('/brands') || activePath.includes('/manufacturers')
      ? 'Hãng sản xuất'
      : matchedMenuItem
      ? cmsDict.menu.items[matchedMenuItem.id] || matchedMenuItem.title
      : resolveCmsModule(activePath) === 'dashboard'
      ? 'Tổng quan CMS'
      : 'CMS';

  // Command Palette & Right Drawer
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [drawerItem, setDrawerItem] = useState<DrawerItem | null>(null);

  // User Profile & Account Modals
  const [currentUser, setCurrentUser] = useState<CmsUser>(authenticatedUser);
  const [isMyAccountOpen, setIsMyAccountOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const { showToast: setToastMessage } = useCmsToast();

  useEffect(() => {
    setCurrentUser(authenticatedUser);
  }, [authenticatedUser]);

  const activeModule = resolveCmsModule(activePath);

  // Global Keyboard Shortcuts (Ctrl+K / Cmd+K and '/' key)
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInputActive =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if (e.key === '/' && !isInputActive && !isCommandPaletteOpen) {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, [isCommandPaletteOpen]);

  const navigateToCmsPath = (path: string, title: string) => {
    if (path === activePath) return;
    onNavigate?.(path);
    void title;
  };

  // Status updates handler (awaits real DB persistence before confirming)
  const handleUpdateStatus = async (
    type: 'contact' | 'registration' | 'pending',
    id: string,
    newStatus: string,
    note?: string
  ): Promise<boolean> => {
    const result = await updateDashboardItemStatusAction(type, id, newStatus, note);
    if (!result.success) {
      setToastMessage(result.error || 'Không thể cập nhật trạng thái dữ liệu.', 'error');
      return false;
    }

    if (type === 'contact') {
      setToastMessage(
        note
          ? 'Đã đánh dấu liên hệ Đã xử lý và lưu ghi chú nội bộ!'
          : 'Đã đánh dấu yêu cầu liên hệ là Đã xử lý!',
        'success'
      );
    } else if (type === 'registration') {
      setToastMessage(
        note
          ? 'Đã cập nhật báo giá và lưu ghi chú Sale vào hệ thống!'
          : 'Đã cập nhật trạng thái báo giá sản phẩm!',
        'success'
      );
    } else if (type === 'pending') {
      setToastMessage('Đã xuất bản nội dung thành công!', 'success');
    }

    return true;
  };

  return (
    <CmsWorkspaceLocaleProvider locale={workspaceLocale}>
      <CmsDrawerContext.Provider
        value={{
          openDrawer: (type, data) => setDrawerItem({ type, data }),
          closeDrawer: () => setDrawerItem(null),
        }}
      >
        <CmsRouteProgressBar />
        <div
          className={`cms-shell min-h-screen transition-colors ${
            isDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
          }`}
        >
          {/* 1. HEADER */}
          <CmsHeader
            user={currentUser}
            brandLogoUrl={brandLogoUrl}
            initialNotifications={[]}
            isDarkMode={isDarkMode}
            onToggleTheme={() => setIsDarkMode(!isDarkMode)}
            workspaceLocale={workspaceLocale}
            onToggleWorkspaceLocale={handleToggleWorkspaceLocale}
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onQuickAction={(type) => {
              const actionConfig: Record<
                'product' | 'news' | 'service' | 'event',
                { path: string; title: string; label: string }
              > = {
                product: { path: '/cms/products', title: 'Quản lý Sản phẩm', label: 'Sản phẩm' },
                news: { path: '/cms/news', title: 'Quản lý Tin tức', label: 'Tin tức' },
                service: { path: '/cms/services', title: 'Quản lý Dịch vụ', label: 'Dịch vụ' },
                event: { path: '/cms/events', title: 'Quản trị Sự kiện & Hội thảo', label: 'Sự kiện' },
              };
              const target = actionConfig[type];
              if (target) {
                navigateToCmsPath(target.path, target.title);
                setToastMessage(`Đã chuyển tới phân hệ tạo mới ${target.label}`, 'info');
              }
            }}
            onToggleMobileSidebar={() => setIsMobileSidebarOpen(true)}
            onSwitchToWebsite={onSwitchToWebsite}
            onOpenMyAccount={() => setIsMyAccountOpen(true)}
            onOpenChangePassword={() => setIsChangePasswordOpen(true)}
            onLogout={() => {
              onLogout?.();
            }}
          />

          {/* 2. SIDEBAR */}
          <CmsSidebar
            isCollapsed={isSidebarCollapsed}
            menuGroups={menuGroups}
            onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            activePath={activePath}
            onSelectMenu={(path, title) => {
              navigateToCmsPath(path, title);
            }}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            user={currentUser}
            isDarkMode={isDarkMode}
            onToggleTheme={() => setIsDarkMode(!isDarkMode)}
            onOpenMyAccount={() => setIsMyAccountOpen(true)}
            onOpenChangePassword={() => setIsChangePasswordOpen(true)}
            onSwitchToWebsite={onSwitchToWebsite}
            onLogout={() => {
              onLogout?.();
            }}
          />

          {/* MAIN CONTENT WRAPPER */}
          <div
            className={`transition-all duration-300 pt-4 px-4 sm:px-6 lg:px-8 pb-12 ${
              isSidebarCollapsed ? 'lg:ml-18' : 'lg:ml-60'
            }`}
          >
            <div className="max-w-7xl mx-auto space-y-6">
              {/* Breadcrumb & Page Title */}
              <CmsBreadcrumb
                items={
                  activeModule === 'dashboard'
                    ? [{ label: cmsDict.menu.items.menu_dashboard || 'Tổng quan' }]
                    : [
                        { label: cmsDict.menu.items.menu_dashboard || 'Tổng quan' },
                        { label: currentPageTitle },
                      ]
                }
                pageTitle={currentPageTitle}
                hideHeaderBar
              />

              <Suspense
                fallback={
                  <div
                    className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900"
                    aria-busy="true"
                  >
                    <div className="h-5 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
                    <div className="mt-4 h-32 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                  </div>
                }
              >
                {children ?? moduleContent ?? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                    <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                      Không tìm thấy trang
                    </h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      Đường dẫn này không thuộc module CMS đang được hỗ trợ.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateToCmsPath('/cms/dashboard', 'Tổng quan CMS')}
                      className="mt-5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 cursor-pointer"
                    >
                      Về Dashboard
                    </button>
                  </div>
                )}
              </Suspense>
            </div>

            {/* FOOTER */}
            <CmsFooter />
          </div>

          {/* COMMAND PALETTE MODAL */}
          <CmsCommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            userRole={userRole}
            workspaceLocale={workspaceLocale}
            onSelectAction={(path, label) => {
              navigateToCmsPath(path, label);
              setToastMessage(`Đã chuyển sang: ${label}`, 'info');
            }}
            onViewAllResults={(query, module) => {
              const targetUrl = `/cms/search?q=${encodeURIComponent(query)}${
                module && module !== 'all' ? `&module=${module}` : ''
              }`;
              navigateToCmsPath(targetUrl, `Tìm kiếm: "${query}"`);
            }}
          />

          {/* RIGHT DETAIL DRAWER */}
          <CmsRightDrawer
            item={drawerItem}
            onClose={() => setDrawerItem(null)}
            onUpdateStatus={handleUpdateStatus}
          />

          {/* MY ACCOUNT MODAL */}
          <MyAccountModal
            isOpen={isMyAccountOpen}
            onClose={() => setIsMyAccountOpen(false)}
            user={currentUser}
            onSave={(updatedUser) => {
              setCurrentUser(updatedUser);
              setToastMessage('Đã cập nhật thông tin tài khoản cá nhân thành công!', 'success');
            }}
          />

          {/* CHANGE PASSWORD MODAL */}
          <ChangePasswordModal
            isOpen={isChangePasswordOpen}
            onClose={() => setIsChangePasswordOpen(false)}
            onSuccess={() => {
              setToastMessage('Đổi mật khẩu thành công! Mật khẩu mới đã được cập nhật an toàn.', 'success');
            }}
          />
        </div>
      </CmsDrawerContext.Provider>
    </CmsWorkspaceLocaleProvider>
  );
};
