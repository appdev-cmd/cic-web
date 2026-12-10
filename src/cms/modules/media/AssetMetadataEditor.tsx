import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import React, { useState, useRef } from 'react';
import { Globe, Wand2, RotateCcw, CheckCircle2 } from 'lucide-react';

import type { MediaAsset, MediaFolder } from './types';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';
import { generateMediaMetadataAction } from '@/features/ai-operator/server/shared-actions';

const plainInputClassName = 'min-h-11 w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-base sm:text-xs';
const inputClassName = `${plainInputClassName} focus:ring-2 focus:ring-orange-500 focus:outline-none`;

interface AssetMetadataEditorProps {
  asset: MediaAsset;
  folders: readonly MediaFolder[];
  onChange: (asset: MediaAsset) => void;
  onShowToast?: (msg: string) => void;
}

export function AssetMetadataEditor({ asset, folders, onChange, onShowToast }: AssetMetadataEditorProps) {
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [hasAiFilled, setHasAiFilled] = useState(false);
  const previousStateRef = useRef<MediaAsset | null>(null);

  const patch = (values: Partial<MediaAsset>) => onChange({ ...asset, ...values });

  const currentFolder = folders.find((f) => f.id === asset.folder_id)?.name;

  // 1-Click All-in-One Tự động điền
  const handleAutoFillAllWithAi = async () => {
    try {
      setIsAiLoading(true);
      previousStateRef.current = { ...asset };

      const result = await generateMediaMetadataAction({
        filename: asset.filename,
        currentTitle: asset.title,
        folderName: currentFolder,
        mediaType: asset.type,
        locale: 'vi',
      });

      patch({
        title: result.title,
        alt_text: result.alt_text,
        caption: result.caption,
        description: result.description || asset.description,
        tags: Array.from(new Set([...asset.tags, ...result.tags])),
      });

      setHasAiFilled(true);
      if (onShowToast) {
        onShowToast('Đã điền gợi ý Tiêu đề, Alt Text và Thẻ từ khóa.');
      }
    } catch (err) {
      if (onShowToast) {
        onShowToast(sanitizeCmsErrorMessage(err, 'Không thể tự động điền thông tin.'));
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleUndoAi = () => {
    if (previousStateRef.current) {
      onChange(previousStateRef.current);
      previousStateRef.current = null;
      setHasAiFilled(false);
      if (onShowToast) {
        onShowToast('Đã hoàn tác dữ liệu về trạng thái ban đầu.');
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Auto-fill Bar */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Điền nhanh thông tin ảnh
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Gợi ý tự động tiêu đề, mô tả Alt và thẻ tìm kiếm từ tệp ảnh.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasAiFilled && (
              <button
                type="button"
                onClick={handleUndoAi}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" /> Hoàn tác
              </button>
            )}

            <button
              type="button"
              onClick={handleAutoFillAllWithAi}
              disabled={isAiLoading}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {isAiLoading ? 'Đang xử lý...' : 'Tự động điền'}
            </button>
          </div>
        </div>

        {hasAiFilled && (
          <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Đã điền gợi ý thông tin. Bạn có thể chỉnh sửa thêm bên dưới rồi bấm <strong>Lưu Metadata</strong>.</span>
          </div>
        )}
      </div>

      {/* Fields */}
      <div className="space-y-4">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tiêu đề hiển thị (Asset Title) *
            </label>
            <AiMagicWand
              label="Gợi ý tiêu đề"
              title="Tạo tiêu đề tự nhiên từ tên tệp"
              onTrigger={async () => {
                const res = await generateMediaMetadataAction({
                  filename: asset.filename,
                  currentTitle: asset.title,
                  folderName: currentFolder,
                  mediaType: asset.type,
                });
                patch({ title: res.title });
              }}
            />
          </div>
          <input
            type="text"
            value={asset.title}
            onChange={(event) => patch({ title: event.target.value })}
            className={`${inputClassName} font-medium`}
            placeholder="Ví dụ: Hội thảo Chuyển đổi số & Giải pháp BIM Autodesk"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Mô tả ghi chú (Internal Description)
          </label>
          <textarea
            rows={2}
            value={asset.description || ''}
            onChange={(event) => patch({ description: event.target.value })}
            placeholder="Ghi chú thêm về bối cảnh chụp hoặc mục đích sử dụng..."
            className={inputClassName}
          />
        </div>
      </div>

      {/* WCAG Alt Text & Caption Section */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-orange-500" />
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Văn bản thay thế cho Trình đọc màn hình & SEO (Alt Text)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400">WCAG 2.2 AA Standard</span>
            <AiMagicWand
              label="Gợi ý Alt Text"
              title="Tạo mô tả ngắn cho hình ảnh"
              onTrigger={async () => {
                const res = await generateMediaMetadataAction({
                  filename: asset.filename,
                  currentTitle: asset.title,
                  folderName: currentFolder,
                  mediaType: asset.type,
                });
                patch({ alt_text: res.alt_text });
              }}
            />
          </div>
        </div>

        <input
          type="text"
          value={asset.alt_text}
          onChange={(event) => patch({ alt_text: event.target.value })}
          placeholder="Mô tả súc tích nội dung hình ảnh (Ví dụ: Chuyên gia CIC thuyết trình về phần mềm BIM)"
          className={inputClassName}
        />

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Chú thích hiển thị (Caption)
          </label>
          <input
            type="text"
            value={asset.caption || ''}
            onChange={(event) => patch({ caption: event.target.value })}
            placeholder="Dòng chữ chú thích hiển thị dưới chân ảnh khi chèn vào bài viết..."
            className={inputClassName}
          />
        </div>
      </div>

      {/* Copyright & Folder */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Tác giả / Nguồn ảnh (Credit)
          </label>
          <input
            type="text"
            value={asset.credit_author || ''}
            onChange={(event) => patch({ credit_author: event.target.value })}
            placeholder="Ví dụ: Phòng Marketing CIC / Shutterstock"
            className={inputClassName}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Bản quyền & License
          </label>
          <select
            value={asset.license_type || 'internal'}
            onChange={(event) => patch({ license_type: event.target.value as MediaAsset['license_type'] })}
            className={inputClassName}
          >
            <option value="internal">Sở hữu nội bộ (Internal Corporate)</option>
            <option value="purchased">Bản quyền mua (Stock License)</option>
            <option value="cc_by">Creative Commons (CC-BY)</option>
            <option value="editorial">Dùng riêng cho báo chí (Editorial Only)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Ngày hết hạn bản quyền
          </label>
          <input
            type="date"
            value={asset.license_expiry?.slice(0, 10) || ''}
            onChange={(event) => patch({ license_expiry: event.target.value || undefined })}
            className={plainInputClassName}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Thư mục phân loại
          </label>
          <select
            value={asset.folder_id}
            onChange={(event) =>
              patch({
                folder_id: event.target.value,
                folder_name: folders.find((folder) => folder.id === event.target.value)?.name || 'Chưa phân loại',
              })
            }
            className={plainInputClassName}
          >
            <option value="">Chưa phân loại</option>
            {folders
              .filter((folder) => folder.id !== 'f_all')
              .map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Tags */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Thẻ tìm kiếm (Tags - phân cách bằng dấu phẩy)
          </label>
          <AiMagicWand
            label="Gợi ý thẻ"
            title="Tạo thẻ từ khóa liên quan"
            onTrigger={async () => {
              const res = await generateMediaMetadataAction({
                filename: asset.filename,
                currentTitle: asset.title,
                folderName: currentFolder,
                mediaType: asset.type,
              });
              patch({ tags: Array.from(new Set([...asset.tags, ...res.tags])) });
            }}
          />
        </div>
        <input
          type="text"
          value={asset.tags.join(', ')}
          onChange={(event) =>
            patch({
              tags: event.target.value
                .split(',')
                .map((value) => value.trim())
                .filter(Boolean),
            })
          }
          placeholder="Ví dụ: bim, autodesk, hoi-thao, phan-mem"
          className={plainInputClassName}
        />
      </div>
    </div>
  );
}
