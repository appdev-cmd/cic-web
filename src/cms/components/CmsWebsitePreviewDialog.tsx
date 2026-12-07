'use client';

import React, { useState } from 'react';
import { Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { PublicSitePreviewFooter, PublicSitePreviewHeader } from './PublicSitePreviewChrome';
import { ResponsiveWebsitePreviewFrame } from './ResponsiveWebsitePreviewFrame';

type PreviewPublicView = 'products' | 'services' | 'projects' | 'news' | 'events';
type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

interface CmsWebsitePreviewDialogProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  ariaLabel: string;
  view: PreviewPublicView;
  onClose: () => void;
  children: React.ReactNode;
}

const DEVICE_OPTIONS: readonly [PreviewDevice, typeof Monitor][] = [
  ['desktop', Monitor],
  ['tablet', Tablet],
  ['mobile', Smartphone],
];

export const CmsWebsitePreviewDialog: React.FC<CmsWebsitePreviewDialogProps> = ({
  isOpen,
  title = 'Xem trước trên Website',
  subtitle,
  ariaLabel,
  view,
  onClose,
  children,
}) => {
  const [device, setDevice] = useState<PreviewDevice>('desktop');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-slate-950/85"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-700 bg-slate-900 px-5 text-white">
        <div className="min-w-0">
          <p className="text-xs font-bold">{title}</p>
          {subtitle ? <p className="truncate text-[10px] text-slate-400">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg bg-slate-800 p-1">
            {DEVICE_OPTIONS.map(([value, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => setDevice(value)}
                className={`cursor-pointer rounded-md p-1.5 transition-colors ${
                  device === value ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                aria-label={`Xem ${value}`}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-2 hover:bg-slate-800"
            aria-label="Đóng xem trước"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-slate-800 p-5">
        <ResponsiveWebsitePreviewFrame device={device}>
          <PublicSitePreviewHeader view={view} />
          {children}
          <PublicSitePreviewFooter />
        </ResponsiveWebsitePreviewFrame>
      </div>
    </div>
  );
};
