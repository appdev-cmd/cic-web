'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ServiceLightboxModalProps {
  image: { url: string; caption?: string } | null;
  onClose: () => void;
  isEn?: boolean;
}

export function ServiceLightboxModal({ image, onClose, isEn = false }: ServiceLightboxModalProps) {
  useEffect(() => {
    if (!image) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.caption || (isEn ? 'Enlarged image view' : 'Xem ảnh phóng to')}
      className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full bg-white rounded-[10px] shadow-2xl p-4 pt-12 sm:p-6 sm:pt-12 max-h-[92vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close image preview' : 'Đóng xem ảnh'}
          className="absolute right-3 top-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
        >
          <X size={14} />
          <span>{isEn ? 'Close' : 'Đóng'}</span>
        </button>
        <img
          src={image.url}
          alt={image.caption || ''}
          referrerPolicy="no-referrer"
          className="block max-h-[72vh] w-auto max-w-full mx-auto object-contain rounded-[8px]"
        />
        {image.caption && (
          <p className="mt-3 text-[13px] italic text-slate-500 text-center max-w-3xl mx-auto leading-snug">
            {image.caption}
          </p>
        )}
      </div>
    </div>
  );
}
