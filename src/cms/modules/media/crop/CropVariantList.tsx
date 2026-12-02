/* eslint-disable @next/next/no-img-element */
import React from 'react';
import { Copy, ExternalLink, Scissors, Sparkles, Trash2 } from 'lucide-react';
import type { AssetVariant } from '../types';
import { formatMediaSizeKb } from './cropMath';

interface CropVariantListProps {
  assetId: string;
  variants: AssetVariant[];
  canEdit: boolean;
  isPending: boolean;
  onCopyUrl: (permanentUrl: string) => void;
  onRequestDelete: (variantId: string, presetName: string) => void;
}

export const CropVariantList: React.FC<CropVariantListProps> = ({
  assetId,
  variants,
  canEdit,
  isPending,
  onCopyUrl,
  onRequestDelete,
}) => {
  return (
    <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
          <Sparkles className="h-4 w-4 text-orange-500" />
          Danh sách Biến thể Đã Lưu ({variants.length} bản)
        </h4>
        <span className="text-[11px] text-slate-400">Đường dẫn vĩnh viễn /api/media/...</span>
      </div>

      {variants.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {variants.map((variant) => {
            const permanentUrl = `/api/media/${assetId}?variant=${variant.id}`;
            return (
              <div
                key={variant.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xs transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                  <img src={variant.url} alt={variant.preset_name} className="h-full w-full object-contain" />
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-bold uppercase text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                      {variant.preset_name === 'custom' ? 'Tự do' : variant.preset_name}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-500 dark:bg-slate-800">
                      {variant.format}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    {variant.width} × {variant.height} px • {formatMediaSizeKb(variant.file_size_kb)}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={permanentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-white"
                    title="Mở xem kích thước gốc"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onCopyUrl(permanentUrl)}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    title="Sao chép liên kết vĩnh viễn"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onRequestDelete(variant.id, variant.preset_name)}
                      disabled={isPending}
                      className="rounded-lg p-1.5 text-rose-400 transition-colors hover:text-rose-600 cursor-pointer"
                      title="Xóa biến thể này"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-800">
          <Scissors className="mx-auto h-8 w-8 text-slate-400 opacity-50" />
          <p className="font-medium">Chưa có biến thể crop nào cho tệp này.</p>
          <p className="mx-auto max-w-sm text-[11px] text-slate-400">
            Chọn tỉ lệ (16:9, 4:3, 1:1, 3:2 hoặc Tự do), kéo các góc/cạnh để căn khung rồi bấm &quot;Cắt ảnh &amp; Tạo biến thể WebP&quot;.
          </p>
        </div>
      )}
    </div>
  );
};
