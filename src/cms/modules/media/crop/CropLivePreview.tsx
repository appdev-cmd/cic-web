/* eslint-disable @next/next/no-img-element */
import React from 'react';
import { Info, Layers, RefreshCw, Scissors } from 'lucide-react';
import {
  normalizeRotation,
  type AspectRatioPreset,
  type CropRect,
  type PixelCropRect,
} from './cropMath';

interface CropLivePreviewProps {
  imageUrl: string;
  imageAlt: string;
  rotation: number;
  rotatedWidth: number;
  rotatedHeight: number;
  cropBox: CropRect;
  pixelCrop: PixelCropRect;
  selectedPreset: AspectRatioPreset;
  canEdit: boolean;
  isPending: boolean;
  onChangePixelSize: (width: number, height: number) => void;
  onCreateVariant: () => void;
}

export const CropLivePreview: React.FC<CropLivePreviewProps> = ({
  imageUrl,
  imageAlt,
  rotation,
  rotatedWidth,
  rotatedHeight,
  cropBox,
  pixelCrop,
  selectedPreset,
  canEdit,
  isPending,
  onChangePixelSize,
  onCreateVariant,
}) => {
  const deg = normalizeRotation(rotation);
  const isSwapped = deg === 90 || deg === 270;

  const safeW = Math.max(0.1, cropBox.width);
  const safeH = Math.max(0.1, cropBox.height);

  // Exact virtual rotated stage positioned so the cropped sub-rectangle fills 100% of the preview frame.
  const virtualStageStyle: React.CSSProperties = {
    position: 'absolute',
    width: `${(100 / safeW) * 100}%`,
    height: `${(100 / safeH) * 100}%`,
    left: `${-(cropBox.x / safeW) * 100}%`,
    top: `${-(cropBox.y / safeH) * 100}%`,
  };

  const imgStyle: React.CSSProperties = isSwapped
    ? {
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: `${(rotatedHeight / rotatedWidth) * 100}%`,
        height: `${(rotatedWidth / rotatedHeight) * 100}%`,
        maxWidth: 'none',
        maxHeight: 'none',
        transform: `translate(-50%, -50%) rotate(${deg}deg)`,
      }
    : {
        width: '100%',
        height: '100%',
        transform: deg !== 0 ? `rotate(${deg}deg)` : undefined,
      };

  return (
    <div className="flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
          <Layers className="h-4 w-4 text-orange-500" /> Xem trước kết quả (100% khớp thực tế)
        </span>

        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2.5 shadow-md">
          <div className="flex max-h-56 items-center justify-center overflow-hidden rounded-xl bg-slate-900">
            <div
              style={{
                aspectRatio: `${Math.max(1, pixelCrop.width)} / ${Math.max(1, pixelCrop.height)}`,
                width: pixelCrop.width >= pixelCrop.height ? '100%' : undefined,
                height: pixelCrop.height > pixelCrop.width ? '220px' : undefined,
                maxHeight: '220px',
                maxWidth: '100%',
              }}
              className="relative overflow-hidden bg-slate-900"
            >
              <div style={virtualStageStyle}>
                <img
                  src={imageUrl}
                  alt={imageAlt}
                  draggable={false}
                  style={imgStyle}
                  className="pointer-events-none select-none object-fill"
                />
              </div>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1 px-1 font-mono text-[11px] text-slate-400">
            <div>
              Kích thước:{' '}
              <strong className="text-slate-200">
                {pixelCrop.width}×{pixelCrop.height}
              </strong>
            </div>
            <div>
              Định dạng: <strong className="text-emerald-400">WebP</strong>
            </div>
          </div>
        </div>

        {/* Precision pixel inputs in Free-form ("Tự do") mode */}
        {selectedPreset === 'custom' && (
          <div className="rounded-xl border border-orange-200/80 bg-orange-50/50 p-3 dark:border-orange-900/50 dark:bg-orange-950/20">
            <p className="mb-2 text-[11px] font-bold text-orange-800 dark:text-orange-300">
              Nhập kích thước cắt chính xác (px)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="block text-[10px] font-semibold text-slate-500">Rộng (tối đa {rotatedWidth})</span>
                <input
                  type="number"
                  min={16}
                  max={rotatedWidth}
                  value={pixelCrop.width}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (Number.isFinite(val)) onChangePixelSize(val, pixelCrop.height);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] font-semibold text-slate-500">Cao (tối đa {rotatedHeight})</span>
                <input
                  type="number"
                  min={16}
                  max={rotatedHeight}
                  value={pixelCrop.height}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (Number.isFinite(val)) onChangePixelSize(pixelCrop.width, val);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
          <p className="mb-1 flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
            <Info className="h-3.5 w-3.5 text-blue-500" /> Ảnh gốc luôn được giữ nguyên
          </p>
          Bản cắt được xuất chuẩn WebP nén tối ưu và lưu thành biến thể riêng biệt.
        </div>
      </div>

      <button
        type="button"
        onClick={onCreateVariant}
        disabled={!canEdit || isPending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs font-bold text-white shadow-lg transition-all hover:bg-orange-500 hover:shadow-orange-500/20 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        {isPending ? (
          <>
            <RefreshCw className="h-4 w-4 animate-spin" />
            Đang cắt &amp; tạo biến thể WebP...
          </>
        ) : (
          <>
            <Scissors className="h-4 w-4" />
            Cắt ảnh &amp; Tạo biến thể WebP ({selectedPreset === 'custom' ? 'Tự do' : selectedPreset})
          </>
        )}
      </button>
    </div>
  );
};
