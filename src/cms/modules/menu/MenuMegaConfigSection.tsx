import React from 'react';
import { Columns3, List, Plus, Trash2 } from 'lucide-react';
import {
  createDefaultMegaFooterConfig,
  type MegaMenuFooterConfig,
  type MegaMenuFooterLink,
  type MenuDisplayStyle,
} from '@/features/menu/domain/megaMenuContract';

interface MenuMegaConfigSectionProps {
  locale: 'vi' | 'en';
  displayStyle: MenuDisplayStyle;
  megaFooterConfig: MegaMenuFooterConfig | null | undefined;
  onChangeDisplayStyle: (style: MenuDisplayStyle) => void;
  onChangeMegaFooterConfig: (config: MegaMenuFooterConfig | null) => void;
}

/**
 * CMS editor section for configuring Level 1 menu layout (classic dropdown vs multi-column Mega Menu)
 * and the optional icon-free Mega Menu bottom utility bar.
 */
export const MenuMegaConfigSection: React.FC<MenuMegaConfigSectionProps> = ({
  locale,
  displayStyle,
  megaFooterConfig,
  onChangeDisplayStyle,
  onChangeMegaFooterConfig,
}) => {
  const isMega = displayStyle === 'mega_menu';
  const hasFooter = Boolean(megaFooterConfig);
  const footerLinks = megaFooterConfig?.links ?? [];
  const footerCta = megaFooterConfig?.cta ?? null;

  const ensureFooterConfig = (): MegaMenuFooterConfig =>
    megaFooterConfig ?? createDefaultMegaFooterConfig(locale);

  const handleToggleFooter = (enabled: boolean) => {
    if (!enabled) {
      onChangeMegaFooterConfig(null);
      return;
    }
    onChangeMegaFooterConfig(createDefaultMegaFooterConfig(locale));
  };

  const handleUpdateLink = (index: number, patch: Partial<MegaMenuFooterLink>) => {
    const base = ensureFooterConfig();
    const nextLinks = base.links.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    onChangeMegaFooterConfig({ ...base, links: nextLinks });
  };

  const handleAddLink = () => {
    const base = ensureFooterConfig();
    if (base.links.length >= 6) return;
    onChangeMegaFooterConfig({
      ...base,
      links: [
        ...base.links,
        {
          label: locale === 'en' ? 'New utility link' : 'Liên kết mới',
          href: '/services',
          open_in_new_tab: false,
        },
      ],
    });
  };

  const handleRemoveLink = (index: number) => {
    const base = ensureFooterConfig();
    const nextLinks = base.links.filter((_, idx) => idx !== index);
    onChangeMegaFooterConfig({ ...base, links: nextLinks });
  };

  const handleToggleCta = (enabled: boolean) => {
    const base = ensureFooterConfig();
    onChangeMegaFooterConfig({
      ...base,
      cta: enabled
        ? {
            label: locale === 'en' ? 'Request Consultation' : 'Nhận tư vấn',
            action: 'consultation',
          }
        : null,
    });
  };

  return (
    <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
      <div>
        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
          Kiểu hiển thị menu con (Desktop)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeDisplayStyle('dropdown')}
            className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
              !isMega
                ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/40 text-orange-900 dark:text-orange-200 shadow-2xs'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-slate-300'
            }`}
          >
            <div
              className={`p-1.5 rounded-lg shrink-0 ${
                !isMega
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
              }`}
            >
              <List className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold">Dropdown 1 cột</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                Danh sách thả xuống truyền thống, phù hợp cho menu 1–2 cấp.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChangeDisplayStyle('mega_menu')}
            className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
              isMega
                ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/40 text-orange-900 dark:text-orange-200 shadow-2xs'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-slate-300'
            }`}
          >
            <div
              className={`p-1.5 rounded-lg shrink-0 ${
                isMega
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
              }`}
            >
              <Columns3 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold">Mega Menu đa cột</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                Mục cấp 2 làm tiêu đề cột nhóm, mục cấp 3 hiển thị bên trong kèm mô tả phụ.
              </div>
            </div>
          </button>
        </div>
      </div>

      {isMega && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Thanh tiện ích đáy Mega Menu (không icon)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hiển thị hàng liên kết nhanh và nút CTA ở phía dưới khung Mega Menu ({locale.toUpperCase()}).
              </p>
            </div>
            <input
              type="checkbox"
              checked={hasFooter}
              onChange={(e) => handleToggleFooter(e.target.checked)}
              className="w-4 h-4 text-orange-600 rounded-sm focus:ring-orange-500 cursor-pointer"
            />
          </div>

          {hasFooter && (
            <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-700">
              {/* Footer utility links */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Liên kết bên trái ({footerLinks.length}/6)
                  </span>
                  {footerLinks.length < 6 && (
                    <button
                      type="button"
                      onClick={handleAddLink}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-300 transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Thêm liên kết</span>
                    </button>
                  )}
                </div>

                {footerLinks.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic">
                    Chưa có liên kết phụ nào ở thanh đáy.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {footerLinks.map((linkItem, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={linkItem.label}
                            onChange={(e) => handleUpdateLink(idx, { label: e.target.value })}
                            placeholder="Nhãn liên kết (VD: Đào tạo & chuyển giao)"
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={linkItem.href}
                            onChange={(e) => handleUpdateLink(idx, { href: e.target.value })}
                            placeholder="/products hoặc # (nhãn tĩnh không bấm)"
                            className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(linkItem.open_in_new_tab)}
                              onChange={(e) =>
                                handleUpdateLink(idx, { open_in_new_tab: e.target.checked })
                              }
                              className="w-3.5 h-3.5 text-orange-600 rounded-sm"
                            />
                            <span>Mở tab mới</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveLink(idx)}
                            className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md transition cursor-pointer"
                            title="Xóa liên kết này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer CTA config */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Nút CTA bên phải
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(footerCta)}
                    onChange={(e) => handleToggleCta(e.target.checked)}
                    className="w-4 h-4 text-orange-600 rounded-sm focus:ring-orange-500 cursor-pointer"
                  />
                </div>

                {footerCta && (
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Nhãn nút CTA
                        </label>
                        <input
                          type="text"
                          value={footerCta.label}
                          onChange={(e) => {
                            const base = ensureFooterConfig();
                            onChangeMegaFooterConfig({
                              ...base,
                              cta: { ...footerCta, label: e.target.value },
                            });
                          }}
                          placeholder="Nhận tư vấn"
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Hành động khi bấm
                        </label>
                        <select
                          value={footerCta.action}
                          onChange={(e) => {
                            const base = ensureFooterConfig();
                            const action = e.target.value === 'link' ? 'link' : 'consultation';
                            onChangeMegaFooterConfig({
                              ...base,
                              cta: {
                                ...footerCta,
                                action,
                                href:
                                  action === 'link'
                                    ? footerCta.href || (locale === 'en' ? '/en/contact' : '/contact')
                                    : undefined,
                              },
                            });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          <option value="consultation">Mở form Tư vấn ngay</option>
                          <option value="link">Chuyển hướng đường dẫn</option>
                        </select>
                      </div>
                    </div>

                    {footerCta.action === 'link' && (
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          value={footerCta.href || ''}
                          onChange={(e) => {
                            const base = ensureFooterConfig();
                            onChangeMegaFooterConfig({
                              ...base,
                              cta: { ...footerCta, href: e.target.value },
                            });
                          }}
                          placeholder="/contact"
                          className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={Boolean(footerCta.open_in_new_tab)}
                            onChange={(e) => {
                              const base = ensureFooterConfig();
                              onChangeMegaFooterConfig({
                                ...base,
                                cta: { ...footerCta, open_in_new_tab: e.target.checked },
                              });
                            }}
                            className="w-3.5 h-3.5 text-orange-600 rounded-sm"
                          />
                          <span>Tab mới</span>
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
