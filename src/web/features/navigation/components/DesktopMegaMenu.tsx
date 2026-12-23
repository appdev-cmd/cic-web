import React from 'react';
import type { NavDropdownItem, NavLink } from '@shared/types';
import { isNavHashHref, resolvePublicNavHref } from '../menuNavigationHandlers';

interface DesktopMegaMenuProps {
  link: NavLink;
  isOpen: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClose: () => void;
  onItemClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    subItem: NavDropdownItem
  ) => void;
  onFooterLinkClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    target?: '_blank' | '_self'
  ) => void;
  onOpenConsultation?: () => void;
}

function resolveGridColumnsClass(columnCount: number): string {
  if (columnCount <= 1) return 'grid-cols-1';
  if (columnCount === 2) return 'grid-cols-2';
  if (columnCount >= 4) return 'grid-cols-4';
  return 'grid-cols-3';
}

/**
 * Multi-column Mega Menu panel rendered when a Level 1 nav item sets displayStyle = 'mega_menu'.
 * Uses Level 2 nodes as column headers, Level 3 nodes as item links with optional short descriptions,
 * and an optional icon-free bottom utility bar.
 */
export const DesktopMegaMenu: React.FC<DesktopMegaMenuProps> = ({
  link,
  isOpen,
  onMouseEnter,
  onMouseLeave,
  onClose,
  onItemClick,
  onFooterLinkClick,
  onOpenConsultation,
}) => {
  const columns = link.dropdown ?? [];
  const hasGroupedChildren = columns.some((col) => col.children && col.children.length > 0);
  const footer = link.megaFooter;
  const hasFooter =
    Boolean(footer) && ((footer?.links?.length ?? 0) > 0 || Boolean(footer?.cta));

  if (columns.length === 0 && !hasFooter) {
    return null;
  }

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-hidden={!isOpen}
      className={`absolute top-full left-1/2 -translate-x-1/2 pt-2.5 w-[min(calc(100vw-2rem),940px)] z-50 transition-all duration-200 ${
        isOpen
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
    >
      <div className="bg-white rounded-2xl shadow-[0_24px_60px_rgba(15,23,42,0.14)] border border-slate-200/85 overflow-hidden">
        {columns.length > 0 && hasGroupedChildren && (
          <div className={`grid ${resolveGridColumnsClass(columns.length)} divide-x divide-slate-100`}>
            {columns.map((column) => {
              const isHash = isNavHashHref(column.href);
              const subItems = column.children ?? [];
              return (
                <div key={`${column.name}-${column.href}`} className="px-6 py-5 flex flex-col">
                  {isHash ? (
                    <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-orange-600 pb-2.5 mb-2.5 border-b border-slate-100">
                      {column.name}
                    </div>
                  ) : (
                    <a
                      href={resolvePublicNavHref(column.href)}
                      target={column.target === '_blank' ? '_blank' : undefined}
                      rel={column.target === '_blank' ? 'noopener noreferrer' : undefined}
                      onClick={(e) => onItemClick(e, column)}
                      className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-orange-600 hover:text-orange-700 pb-2.5 mb-2.5 border-b border-slate-100 transition-colors block"
                    >
                      {column.name}
                    </a>
                  )}

                  {subItems.length > 0 ? (
                    <ul className="space-y-1">
                      {subItems.map((subItem) => {
                        const itemIsHash = isNavHashHref(subItem.href);
                        return (
                          <li key={`${subItem.name}-${subItem.href}`}>
                            <a
                              href={itemIsHash ? '#' : resolvePublicNavHref(subItem.href)}
                              target={subItem.target === '_blank' ? '_blank' : undefined}
                              rel={subItem.target === '_blank' ? 'noopener noreferrer' : undefined}
                              onClick={(e) => onItemClick(e, subItem)}
                              className="block px-3 py-2 -mx-3 rounded-xl hover:bg-orange-50/75 transition-colors group/mega-item"
                            >
                              <span className="block text-[14px] font-semibold text-slate-900 group-hover/mega-item:text-orange-600 leading-snug transition-colors">
                                {subItem.name}
                              </span>
                              {subItem.description && (
                                <span className="block text-[12px] text-slate-500 leading-relaxed mt-0.5">
                                  {subItem.description}
                                </span>
                              )}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    !isHash && (
                      <a
                        href={resolvePublicNavHref(column.href)}
                        onClick={(e) => onItemClick(e, column)}
                        className="text-[13px] font-medium text-slate-600 hover:text-orange-600 transition-colors"
                      >
                        {column.name}
                      </a>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}

        {columns.length > 0 && !hasGroupedChildren && (
          <div className="p-6 grid grid-cols-2 lg:grid-cols-3 gap-2">
            {columns.map((item) => {
              const itemIsHash = isNavHashHref(item.href);
              return (
                <a
                  key={`${item.name}-${item.href}`}
                  href={itemIsHash ? '#' : resolvePublicNavHref(item.href)}
                  target={item.target === '_blank' ? '_blank' : undefined}
                  rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
                  onClick={(e) => onItemClick(e, item)}
                  className="block px-3.5 py-2.5 rounded-xl hover:bg-orange-50/75 transition-colors group/mega-item"
                >
                  <span className="block text-[14px] font-semibold text-slate-900 group-hover/mega-item:text-orange-600 leading-snug transition-colors">
                    {item.name}
                  </span>
                  {item.description && (
                    <span className="block text-[12px] text-slate-500 leading-relaxed mt-0.5">
                      {item.description}
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        )}

        {hasFooter && footer && (
          <div className="bg-slate-50/95 border-t border-slate-100 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 min-w-0">
              {footer.links.map((footerLink, idx) => {
                const isStaticLabel = isNavHashHref(footerLink.href);
                return (
                  <React.Fragment key={`${footerLink.label}-${footerLink.href}-${idx}`}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="h-3.5 w-px bg-slate-200 hidden sm:inline-block" />
                    )}
                    {isStaticLabel ? (
                      <span className="text-[13px] font-semibold text-slate-600 whitespace-nowrap cursor-default select-none">
                        {footerLink.label}
                      </span>
                    ) : (
                      <a
                        href={resolvePublicNavHref(footerLink.href)}
                        target={footerLink.target === '_blank' ? '_blank' : undefined}
                        rel={footerLink.target === '_blank' ? 'noopener noreferrer' : undefined}
                        onClick={(e) => onFooterLinkClick(e, footerLink.href, footerLink.target)}
                        className="text-[13px] font-semibold text-slate-700 hover:text-orange-600 transition-colors whitespace-nowrap"
                      >
                        {footerLink.label}
                      </a>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {footer.cta && (
              <div className="shrink-0">
                {footer.cta.action === 'consultation' && onOpenConsultation ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenConsultation();
                    }}
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[13px] font-bold tracking-wide transition-colors shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    {footer.cta.label}
                  </button>
                ) : (
                  <a
                    href={resolvePublicNavHref(footer.cta.href || '/contact')}
                    target={footer.cta.target === '_blank' ? '_blank' : undefined}
                    rel={footer.cta.target === '_blank' ? 'noopener noreferrer' : undefined}
                    onClick={(e) =>
                      onFooterLinkClick(
                        e,
                        footer.cta?.href || '/contact',
                        footer.cta?.target
                      )
                    }
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[13px] font-bold tracking-wide transition-colors shadow-xs whitespace-nowrap"
                  >
                    {footer.cta.label}
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
