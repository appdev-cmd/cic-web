import React from 'react';
import type { NavDropdownItem, NavLink } from '@shared/types';
import { isNavHashHref, resolvePublicNavHref } from '../menuNavigationHandlers';

interface DesktopDropdownMenuProps {
  link: NavLink;
  onItemClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    subItem: NavDropdownItem
  ) => void;
}

/**
 * Classic single-column desktop dropdown menu panel.
 */
export const DesktopDropdownMenu: React.FC<DesktopDropdownMenuProps> = ({
  link,
  onItemClick,
}) => {
  if (!link.dropdown || link.dropdown.length === 0) return null;

  return (
    <div className="absolute top-full left-0 pt-2 opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-200 z-50">
      <div className="bg-white rounded-[8px] shadow-2xl border border-slate-100 py-3 px-2 min-w-[240px] flex flex-col gap-1">
        {link.dropdown.map((subItem) => {
          const isHash = isNavHashHref(subItem.href);
          return (
            <a
              key={`${subItem.name}-${subItem.href}`}
              href={isHash ? '#' : resolvePublicNavHref(subItem.href)}
              target={subItem.target === '_blank' ? '_blank' : undefined}
              rel={subItem.target === '_blank' ? 'noopener noreferrer' : undefined}
              onClick={(e) => onItemClick(e, subItem)}
              className="block px-4 py-2 text-[15px] font-normal text-slate-800 hover:text-orange-600 hover:bg-slate-50 transition-all text-left whitespace-nowrap rounded-[8px]"
            >
              {subItem.name}
            </a>
          );
        })}
      </div>
    </div>
  );
};
