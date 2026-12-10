import React, { useMemo, useState, useTransition } from 'react';
import { Info, RefreshCw, RotateCcw, RotateCw, Scissors } from 'lucide-react';
import type { MediaAsset } from './types';
import { createCropVariantAction, deleteMediaVariantAction } from '@/features/media/server/actions';
import { CmsDeleteConfirmModal } from '@/shared/ui/cms';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import {
  ASPECT_RATIOS,
  computePresetCropRect,
  cropRectToPixels,
  getRotatedDimensions,
  normalizeRotation,
  updateCropByPixelSize,
  type AspectRatioPreset,
  type CropRect,
} from './crop/cropMath';
import { CropInteractiveCanvas } from './crop/CropInteractiveCanvas';
import { CropLivePreview } from './crop/CropLivePreview';
import { CropVariantList } from './crop/CropVariantList';
import { toAbsoluteMediaUrl } from './mediaUrl';

interface AssetCropEditorProps {
  asset: MediaAsset;
  locale: 'vi' | 'en';
  canEdit: boolean;
  onRefreshAsset: () => void;
  onShowToast?: (msg: string) => void;
}

export const AssetCropEditor: React.FC<AssetCropEditorProps> = ({
  asset,
  locale,
  canEdit,
  onRefreshAsset,
  onShowToast,
}) => {
  const [isPending, startTransition] = useTransition();
  const [selectedPreset, setSelectedPreset] = useState<AspectRatioPreset>('16:9');
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({
    width: asset.width || 1200,
    height: asset.height || 800,
  });

  const rotatedDims = useMemo(
    () => getRotatedDimensions(naturalSize.width, naturalSize.height, rotation),
    [naturalSize.width, naturalSize.height, rotation]
  );

  const [cropBox, setCropBox] = useState<CropRect>(() =>
    computePresetCropRect(asset.width || 1200, asset.height || 800, 16 / 9)
  );
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; presetName: string } | null>(null);

  const activePresetOption = useMemo(
    () => ASPECT_RATIOS.find((p) => p.id === selectedPreset) ?? ASPECT_RATIOS[0],
    [selectedPreset]
  );

  const pixelCrop = useMemo(
    () => cropRectToPixels(cropBox, rotatedDims.width, rotatedDims.height),
    [cropBox, rotatedDims.width, rotatedDims.height]
  );

  const handleSelectPreset = (preset: AspectRatioPreset) => {
    setSelectedPreset(preset);
    const ratio = ASPECT_RATIOS.find((p) => p.id === preset)?.ratio ?? null;
    if (ratio !== null) {
      setCropBox(computePresetCropRect(rotatedDims.width, rotatedDims.height, ratio));
    }
  };

  const handleRotate = (delta: 90 | -90) => {
    const nextRot = normalizeRotation(rotation + delta);
    const nextDims = getRotatedDimensions(naturalSize.width, naturalSize.height, nextRot);
    setRotation(nextRot);
    setCropBox(computePresetCropRect(nextDims.width, nextDims.height, activePresetOption.ratio));
  };

  const handleReset = () => {
    setRotation(0);
    setSelectedPreset('16:9');
    setCropBox(computePresetCropRect(naturalSize.width, naturalSize.height, 16 / 9));
    onShowToast?.('Đã đặt lại khung cắt.');
  };

  const handleImageLoad = (w: number, h: number) => {
    if (w === naturalSize.width && h === naturalSize.height) return;
    setNaturalSize({ width: w, height: h });
    const dims = getRotatedDimensions(w, h, rotation);
    if (activePresetOption.ratio !== null) {
      setCropBox(computePresetCropRect(dims.width, dims.height, activePresetOption.ratio));
    }
  };

  const handleChangePixelSize = (nextW: number, nextH: number) => {
    setCropBox((prev) => updateCropByPixelSize(prev, nextW, nextH, rotatedDims.width, rotatedDims.height));
  };

  const handleCreateCropVariant = () => {
    if (!canEdit) return;
    startTransition(async () => {
      try {
        const result = await createCropVariantAction({
          assetId: Number(asset.id),
          locale,
          presetName: selectedPreset,
          crop: pixelCrop,
          rotate: rotation,
        });
        onShowToast?.(
          `Đã tạo biến thể ${selectedPreset === 'custom' ? 'Tự do' : selectedPreset} (${result.width}×${result.height} px)!`
        );
        onRefreshAsset();
      } catch (err: unknown) {
        onShowToast?.(`Lỗi crop: ${sanitizeCmsErrorMessage(err, 'Cắt ảnh thất bại.')}`);
      }
    });
  };

  const confirmDeleteVariant = () => {
    if (!deleteTarget) return;
    const { id, presetName } = deleteTarget;
    startTransition(async () => {
      try {
        await deleteMediaVariantAction(Number(id));
        onShowToast?.(`Đã xóa biến thể "${presetName}".`);
        setDeleteTarget(null);
        onRefreshAsset();
      } catch (err: unknown) {
        onShowToast?.(`Lỗi: ${sanitizeCmsErrorMessage(err, 'Xóa biến thể thất bại.')}`);
      }
    });
  };

  const handleCopyUrl = async (permanentUrl: string) => {
    try {
      await navigator.clipboard.writeText(toAbsoluteMediaUrl(permanentUrl));
      onShowToast?.('Đã sao chép liên kết biến thể vào clipboard.');
    } catch {
      onShowToast?.('Không thể sao chép liên kết tự động.');
    }
  };

  if (asset.type !== 'image') {
    return (
      <div className="space-y-2 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-800">
        <p className="font-bold text-slate-700 dark:text-slate-300">
          Tính năng Cắt ảnh &amp; Biến thể chỉ áp dụng cho tệp hình ảnh.
        </p>
        <p className="text-slate-400">Tệp này có định dạng: {asset.mime_type}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {(asset.filename.toLowerCase().endsWith('.ico') || asset.mime_type.includes('icon')) && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
          <Info className="h-4 w-4 shrink-0 text-amber-500" />
          <span>Tệp Icon (.ico): Hệ thống tự động trích xuất lớp ảnh nét nhất để cắt và xuất WebP chuẩn.</span>
        </div>
      )}

      {/* Toolbar: Aspect Ratio Presets + 90° Rotation + Reset */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Scissors className="h-4 w-4 text-orange-500" /> Tỉ lệ khung cắt &amp; Xoay ảnh
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Chọn tỉ lệ chuẩn hoặc <strong>Tự do</strong> rồi kéo các góc/cạnh trực tiếp trên ảnh.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleRotate(-90)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              title="Xoay trái 90°"
            >
              <RotateCcw className="h-3.5 w-3.5" /> -90°
            </button>
            <button
              type="button"
              onClick={() => handleRotate(90)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              title="Xoay phải 90°"
            >
              <RotateCw className="h-3.5 w-3.5" /> +90°
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Đặt lại
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ASPECT_RATIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPreset(item.id)}
              className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-all cursor-pointer ${
                selectedPreset === item.id
                  ? 'border-orange-500 bg-orange-500/10 font-bold text-orange-600 shadow-xs dark:text-orange-400'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              <span className="text-xs font-bold">{item.label}</span>
              <span className="text-[10px] font-normal text-slate-400">{item.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Interactive Canvas & Pixel-Exact Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CropInteractiveCanvas
            imageUrl={asset.url}
            imageAlt={asset.title}
            rotation={rotation}
            rotatedWidth={rotatedDims.width}
            rotatedHeight={rotatedDims.height}
            cropBox={cropBox}
            pixelCrop={pixelCrop}
            selectedPreset={selectedPreset}
            lockedRatio={activePresetOption.ratio}
            onImageLoad={handleImageLoad}
            onChangeCrop={setCropBox}
          />
        </div>
        <div className="lg:col-span-4">
          <CropLivePreview
            imageUrl={asset.url}
            imageAlt={asset.title}
            rotation={rotation}
            rotatedWidth={rotatedDims.width}
            rotatedHeight={rotatedDims.height}
            cropBox={cropBox}
            pixelCrop={pixelCrop}
            selectedPreset={selectedPreset}
            canEdit={canEdit}
            isPending={isPending}
            onChangePixelSize={handleChangePixelSize}
            onCreateVariant={handleCreateCropVariant}
          />
        </div>
      </div>

      {/* Saved Variants List */}
      <CropVariantList
        assetId={asset.id}
        variants={asset.variants ?? []}
        canEdit={canEdit}
        isPending={isPending}
        onCopyUrl={handleCopyUrl}
        onRequestDelete={(id, presetName) => canEdit && setDeleteTarget({ id, presetName })}
      />

      <CmsDeleteConfirmModal
        isOpen={!!deleteTarget}
        title="Xác nhận xóa biến thể ảnh?"
        itemName={deleteTarget?.presetName}
        description={`Biến thể "${deleteTarget?.presetName}" và tệp ảnh đã crop trong bộ lưu trữ sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa biến thể"
        zIndex="z-[80]"
        isPending={isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteVariant}
      />
    </div>
  );
};
