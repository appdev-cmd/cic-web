import React, { useEffect, useMemo, useState } from 'react';
import { X, Monitor, Tablet, Smartphone, Eye, CheckCircle, ExternalLink, Menu as MenuIcon, ChevronDown, ChevronRight, Globe, Layers, Search, Sparkles } from 'lucide-react';
import { MenuItem, MenuGroup } from './types';

function filterVisibleMenuItems(nodes: MenuItem[]): MenuItem[] {
  return nodes
    .filter((node) => node.is_visible !== false)
    .map((node) => ({
      ...node,
      children: node.children ? filterVisibleMenuItems(node.children) : undefined,
    }));
}

interface MenuPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: MenuGroup;
  items: MenuItem[];
}

export const MenuPreviewModal: React.FC<MenuPreviewModalProps> = ({
  isOpen,
  onClose,
  group,
  items,
}) => {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [activeSubMenu, setActiveSubMenu] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleItems = useMemo(() => filterVisibleMenuItems(items), [items]);

  useEffect(() => {
    if (!isOpen) return;
    const defaultItem =
      visibleItems.find((i) => i.display_style === 'mega_menu' && i.children?.length) ??
      visibleItems.find((i) => i.children?.length) ??
      null;
    setActiveSubMenu(defaultItem ? defaultItem.id : null);
  }, [isOpen, visibleItems]);

  const activeMegaNavItem = visibleItems.find(
    (i) => i.id === activeSubMenu && i.display_style === 'mega_menu' && i.children?.length
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs animate-in fade-in p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-preview-modal-title"
        className="w-full max-w-6xl bg-white dark:bg-slate-950 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-150 flex flex-col h-[90vh]"
      >
        {/* Header Bar */}
        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
              <Eye className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="menu-preview-modal-title" className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 truncate">
                Xem Trước Giao Diện Điều Hướng
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                Nhóm: <strong className="text-slate-700 dark:text-slate-300">{group.name}</strong>
              </p>
            </div>
          </div>

          {/* Device Viewport Selector */}
          <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                device === 'desktop'
                  ? 'bg-orange-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop (1280px)</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('tablet')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                device === 'tablet'
                  ? 'bg-orange-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span>Tablet (768px)</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                device === 'mobile'
                  ? 'bg-orange-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile (390px)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng xem trước"
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport Frame Container */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-900/90 p-5 overflow-auto flex justify-center items-start">
          <div
            className={`bg-white dark:bg-slate-900 shadow-xl transition-all duration-300 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col ${
              device === 'desktop'
                ? 'w-full min-h-[500px]'
                : device === 'tablet'
                ? 'w-[768px] min-h-[500px]'
                : 'w-[390px] min-h-[580px]'
            }`}
          >
            {/* Simulated Website Header Bar */}
            <div className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-5 py-2 text-xs flex items-center justify-between border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <span>Hotline: 024 3976 1381</span>
                <span>•</span>
                <span>Email: contact@cic.com.vn</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 font-bold text-[10px]">
                  Bản xem trước
                </span>
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>VIE</span>
              </div>
            </div>

            {/* Simulated Main Navigation Header */}
            <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-3 flex items-center justify-between gap-4 relative">
              {/* Brand Logo */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center font-black text-white text-sm tracking-wider">
                  CIC
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight whitespace-nowrap">
                    CIC TECHNOLOGY
                  </h4>
                  <p className="text-[9px] text-slate-400 whitespace-nowrap">CONSTRUCTION INFORMATICS CONSULTING</p>
                </div>
              </div>

              {/* Desktop Menu */}
              {device !== 'mobile' ? (
                <nav className="flex items-center gap-3.5 xl:gap-5">
                  {visibleItems.map((navItem) => {
                    const hasChildren = navItem.children && navItem.children.length > 0;
                    const isMega = navItem.display_style === 'mega_menu';
                    const isActive = activeSubMenu === navItem.id;

                    return (
                      <div key={navItem.id} className="relative group shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveSubMenu(isActive ? null : navItem.id)}
                          className={`text-xs font-bold py-2 flex items-center gap-1 whitespace-nowrap transition cursor-pointer ${
                            isActive
                              ? 'text-orange-600 dark:text-orange-400'
                              : 'text-slate-700 dark:text-slate-200 hover:text-orange-600'
                          }`}
                        >
                          <span>{navItem.label}</span>
                          {hasChildren && <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />}
                        </button>

                        {/* Classic 1-column Dropdown Preview */}
                        {hasChildren && !isMega && isActive && (
                          <div className="absolute top-full left-0 w-64 bg-white dark:bg-slate-800 shadow-xl rounded-xl border border-slate-200 dark:border-slate-700 py-2 z-20 animate-in fade-in slide-in-from-top-2">
                            {navItem.children!.map((child) => (
                              <div key={child.id} className="px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                <a
                                  href={child.url}
                                  onClick={(e) => e.preventDefault()}
                                  className="text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-orange-600 block"
                                >
                                  {child.label}
                                </a>
                                {child.children && (
                                  <div className="ml-3 mt-1 space-y-1 border-l-2 border-orange-200 dark:border-orange-900/50 pl-2">
                                    {child.children.map((subChild) => (
                                      <a
                                        key={subChild.id}
                                        href={subChild.url}
                                        onClick={(e) => e.preventDefault()}
                                        className="text-[11px] text-slate-500 hover:text-orange-600 block"
                                      >
                                        • {subChild.label}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </nav>
              ) : (
                /* Mobile Menu Toggle */
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  <MenuIcon className="w-5 h-5" />
                </button>
              )}

              {/* Action Button */}
              <button
                type="button"
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-orange-600 rounded-xl hover:bg-orange-500 transition shadow-2xs hidden sm:block shrink-0 whitespace-nowrap"
              >
                Tải Báo Giá
              </button>

              {/* Mega Menu Centered Preview Panel */}
              {device !== 'mobile' && activeMegaNavItem && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-[min(calc(100%-2rem),860px)] z-30 animate-in fade-in slide-in-from-top-2">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div
                      className={`grid divide-x divide-slate-100 dark:divide-slate-800 ${
                        activeMegaNavItem.children!.length === 2
                          ? 'grid-cols-2'
                          : activeMegaNavItem.children!.length >= 4
                          ? 'grid-cols-4'
                          : 'grid-cols-3'
                      }`}
                    >
                      {activeMegaNavItem.children!.map((col) => (
                        <div key={col.id} className="p-4 space-y-2">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                            {col.label}
                          </div>
                          <div className="space-y-1.5">
                            {(col.children && col.children.length > 0 ? col.children : [col]).map((leaf) => (
                              <div key={leaf.id} className="rounded-lg px-2 py-1.5 hover:bg-orange-50/70 dark:hover:bg-slate-800">
                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                  {leaf.label}
                                </div>
                                {leaf.description && (
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                    {leaf.description}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {activeMegaNavItem.mega_footer_config && (
                      <div className="bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 px-5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          {activeMegaNavItem.mega_footer_config.links.map((fl, i) => (
                            <span
                              key={i}
                              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                            >
                              {i > 0 ? '· ' : ''}
                              {fl.label}
                            </span>
                          ))}
                        </div>
                        {activeMegaNavItem.mega_footer_config.cta && (
                          <span className="px-3 py-1 rounded-lg bg-orange-600 text-white text-xs font-bold shrink-0">
                            {activeMegaNavItem.mega_footer_config.cta.label}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </header>

            {/* Mobile Drawer Drawer Simulation */}
            {device === 'mobile' && mobileMenuOpen && (
              <div className="bg-slate-900 text-white p-4 space-y-3 animate-in slide-in-from-top border-b border-slate-800">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Mobile Menu Navigation
                </p>
                <div className="space-y-2">
                  {visibleItems.map((m) => (
                    <div key={m.id} className="border-b border-slate-800 pb-2">
                      <p className="text-xs font-bold text-white flex items-center justify-between">
                        <span>{m.label}</span>
                        {m.children && <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                      </p>
                      {m.children && (
                        <div className="ml-3 mt-1 space-y-1">
                          {m.children.map((c) => (
                            <div key={c.id}>
                              <p className="text-[11px] font-semibold text-orange-400">
                                {c.label}
                              </p>
                              {c.children && c.children.length > 0 && (
                                <div className="ml-2 mt-0.5 space-y-0.5">
                                  {c.children.map((gc) => (
                                    <p key={gc.id} className="text-[11px] text-slate-300">
                                      • {gc.label}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dummy Content Body */}
            <div className="p-8 flex-1 bg-slate-50 dark:bg-slate-900/40 text-center flex flex-col items-center justify-center">
              <Sparkles className="w-10 h-10 text-orange-400 mb-2" />
              <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Khu vực nội dung trang web chính (Simulated Website Content)
              </h5>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Giao diện điều hướng đang được kết nối với cây menu bản thảo hiện tại. Bạn có thể tương tác bấm mở các dropdown để thử nghiệm UX.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
