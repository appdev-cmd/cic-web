import React from 'react';
import type { NavDropdownItem, NavLink } from '@shared/types';
import { isNavHashHref, resolvePublicNavHref } from '../menuNavigationHandlers';

interface MobileNavSubmenuProps {
  link: NavLink;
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
  onCloseMobileDrawer: () => void;
}

/**
 * Renders 2-level dropdown items or 3-level Mega Menu groups cleanly inside the mobile drawer.
 */
export const MobileNavSubmenu: React.FC<MobileNavSubmenuProps> = ({
  link,
  onItemClick,
  onFooterLinkClick,
  onOpenConsultation,
  onCloseMobileDrawer,
}) => {
  const items = link.dropdown ?? [];
  const footer = link.displayStyle === 'mega_menu' ? link.megaFooter : null;
  const hasFooter =
    Boolean(footer) && ((footer?.links?.length ?? 0) > 0 || Boolean(footer?.cta));

  if (items.length === 0 && !hasFooter) return null;

  return (
    <div className="flex flex-col gap-1 pl-3 my-1 border-l-2 border-orange-500/40 ml-3 bg-slate-950/30 rounded-r-lg py-1.5 pr-2">
      {items.map((subItem) => {
        const hasGrandchildren = Boolean(subItem.children && subItem.children.length > 0);
        const isHash = isNavHashHref(subItem.href);

        if (hasGrandchildren) {
          return (
            <div key={`${subItem.name}-${subItem.href}`} className="py-1">
              {isHash ? (
                <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-orange-400/90">
                  {subItem.name}
                </div>
              ) : (
                <a
                  href={resolvePublicNavHref(subItem.href)}
                  target={subItem.target === '_blank' ? '_blank' : undefined}
                  rel={subItem.target === '_blank' ? 'noopener noreferrer' : undefined}
                  onClick={(e) => onItemClick(e, subItem)}
                  className="block px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-orange-400 hover:text-orange-300"
                >
                  {subItem.name}
                </a>
              )}
              <div className="flex flex-col gap-0.5 pl-2">
                {subItem.children!.map((grandChild) => {
                  const grandHash = isNavHashHref(grandChild.href);
                  return (
                    <a
                      key={`${grandChild.name}-${grandChild.href}`}
                      href={grandHash ? '#' : resolvePublicNavHref(grandChild.href)}
                      target={grandChild.target === '_blank' ? '_blank' : undefined}
                      rel={grandChild.target === '_blank' ? 'noopener noreferrer' : undefined}
                      onClick={(e) => onItemClick(e, grandChild)}
                      className="text-sm font-normal text-slate-200 hover:text-orange-400 transition-colors py-1.5 px-2 rounded hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      <span className="block">{grandChild.name}</span>
                      {grandChild.description && (
                        <span className="block text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {grandChild.description}
                        </span>
                      )}
                    </a>
                  );
                })}
              </div>
            </div>
          );
        }

        return (
          <a
            key={`${subItem.name}-${subItem.href}`}
            href={isHash ? '#' : resolvePublicNavHref(subItem.href)}
            target={subItem.target === '_blank' ? '_blank' : undefined}
            rel={subItem.target === '_blank' ? 'noopener noreferrer' : undefined}
            onClick={(e) => onItemClick(e, subItem)}
            className="text-sm font-normal text-slate-300 hover:text-orange-400 transition-colors py-1.5 px-2 rounded hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <span className="block">{subItem.name}</span>
            {subItem.description && (
              <span className="block text-[11px] text-slate-400 mt-0.5 leading-snug">
                {subItem.description}
              </span>
            )}
          </a>
        );
      })}

      {hasFooter && footer && (
        <div className="mt-2 pt-2 border-t border-slate-800 flex flex-col gap-1.5 px-2 pb-1">
          {footer.links.map((footerLink, idx) =>
            isNavHashHref(footerLink.href) ? (
              <span
                key={`${footerLink.label}-${footerLink.href}-${idx}`}
                className="text-xs font-semibold text-slate-400 py-1 cursor-default select-none"
              >
                {footerLink.label}
              </span>
            ) : (
              <a
                key={`${footerLink.label}-${footerLink.href}-${idx}`}
                href={resolvePublicNavHref(footerLink.href)}
                target={footerLink.target === '_blank' ? '_blank' : undefined}
                rel={footerLink.target === '_blank' ? 'noopener noreferrer' : undefined}
                onClick={(e) => onFooterLinkClick(e, footerLink.href, footerLink.target)}
                className="text-xs font-semibold text-slate-300 hover:text-orange-400 py-1 transition-colors"
              >
                {footerLink.label}
              </a>
            )
          )}
          {footer.cta && (
            footer.cta.action === 'consultation' && onOpenConsultation ? (
              <button
                type="button"
                onClick={() => {
                  onCloseMobileDrawer();
                  onOpenConsultation();
                }}
                className="mt-1 w-full py-2 px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold text-center transition-colors cursor-pointer"
              >
                {footer.cta.label}
              </button>
            ) : (
              <a
                href={resolvePublicNavHref(footer.cta.href || '/contact')}
                target={footer.cta.target === '_blank' ? '_blank' : undefined}
                rel={footer.cta.target === '_blank' ? 'noopener noreferrer' : undefined}
                onClick={(e) =>
                  onFooterLinkClick(e, footer.cta?.href || '/contact', footer.cta?.target)
                }
                className="mt-1 w-full py-2 px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold text-center transition-colors"
              >
                {footer.cta.label}
              </a>
            )
          )}
        </div>
      )}
    </div>
  );
};
