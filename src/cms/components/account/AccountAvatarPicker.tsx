import React, { useState } from 'react';
import { FolderOpen, Image as ImageIcon, Trash2 } from 'lucide-react';

interface AccountAvatarPickerProps {
  currentAvatarUrl: string;
  onApplyUrl: (url: string) => void;
  onOpenMediaLibrary: () => void;
  onClearAvatar: () => void;
  onClose: () => void;
}

function isValidAvatarInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const AccountAvatarPicker: React.FC<AccountAvatarPickerProps> = ({
  currentAvatarUrl,
  onApplyUrl,
  onOpenMediaLibrary,
  onClearAvatar,
  onClose,
}) => {
  const [urlInput, setUrlInput] = useState(currentAvatarUrl);
  const [urlError, setUrlError] = useState<string | null>(null);

  const handleApply = () => {
    const trimmed = urlInput.trim();
    if (!isValidAvatarInput(trimmed)) {
      setUrlError('Đường dẫn ảnh cần bắt đầu bằng /api/media/... hoặc https://');
      return;
    }
    setUrlError(null);
    onApplyUrl(trimmed);
  };

  return (
    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 animate-in fade-in duration-150">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-orange-600" />
          Cập nhật ảnh đại diện
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
        >
          Đóng
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenMediaLibrary}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-800/70 dark:bg-orange-950/50 dark:text-orange-300 dark:hover:bg-orange-900/50 dark:hover:text-orange-200 transition-colors cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Chọn từ Thư viện Media</span>
        </button>

        {currentAvatarUrl && (
          <button
            type="button"
            onClick={() => {
              setUrlInput('');
              setUrlError(null);
              onClearAvatar();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ảnh</span>
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Hoặc nhập đường dẫn ảnh trực tiếp:
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="/api/media/... hoặc https://..."
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (urlError) setUrlError(null);
            }}
            className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 text-slate-800 dark:text-slate-200"
          />
          <button
            type="button"
            onClick={handleApply}
            disabled={!urlInput.trim()}
            className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Áp dụng
          </button>
        </div>
        {urlError && <p className="text-[11px] text-red-600 dark:text-red-400">{urlError}</p>}
      </div>
    </div>
  );
};
