import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  ExternalLink,
  FileArchive,
  FileCode,
  FileText,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { uploadMediaAction } from '@/features/media/server/actions';
import type { MediaDefaultFolderKey } from '@/features/media/folderAliases';
import { MEDIA_MAX_FILE_BYTES } from '@/features/media/constants';
import { buildProductDownloadHref } from '@/shared/lib/productDownloads';
import { useCmsToast } from '@/cms/context/CmsToastContext';

interface ProductFileInputProps {
  label: string;
  value: string;
  onChange: (fileUrlOrPath: string) => void;
  placeholder?: string;
  accept?: string;
  onAutoFillName?: (name: string) => void;
  hint?: string;
  isUploading?: boolean;
  folderKey?: MediaDefaultFolderKey;
  locale?: 'vi' | 'en';
}

const DEFAULT_DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip';
const ALLOWED_DOCUMENT_EXTS = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip']);
const EXECUTABLE_EXTS = new Set(['exe', 'msi', 'dmg', 'pkg', 'bat', 'sh', 'php', 'js']);

export const ProductFileInput: React.FC<ProductFileInputProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Chọn tệp tài liệu từ máy tính...',
  accept = DEFAULT_DOCUMENT_ACCEPT,
  onAutoFillName,
  hint,
  isUploading: externalUploading = false,
  folderKey = 'products',
  locale = 'vi',
}) => {
  const { showToast } = useCmsToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isManualEdit, setIsManualEdit] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [internalUploading, setInternalUploading] = useState(false);
  const [uploadedNameHint, setUploadedNameHint] = useState('');

  const uploading = externalUploading || internalUploading;

  const cleanFileName = (filename: string) =>
    filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

  const processSelectedFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (EXECUTABLE_EXTS.has(ext) || !ALLOWED_DOCUMENT_EXTS.has(ext)) {
      const guidance = EXECUTABLE_EXTS.has(ext)
        ? 'Bộ cài .exe/.msi dung lượng lớn vui lòng dán link tải trực tuyến (dutoancic.vn / Google Drive / link hãng) ở ô bên cạnh.'
        : 'Định dạng không hỗ trợ upload trực tiếp. Vui lòng chọn .pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx hoặc .zip.';
      showToast(guidance, 'error');
      return;
    }

    if (file.size > MEDIA_MAX_FILE_BYTES) {
      showToast('Tệp vượt quá giới hạn tối đa 100 MB.', 'error');
      return;
    }

    setInternalUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('locale', locale);
      fd.append('folderKey', folderKey);
      fd.append('title', cleanFileName(file.name) || file.name);

      const asset = await uploadMediaAction(fd);
      const mediaUrl = `/api/media/${asset.id}`;
      setUploadedNameHint(file.name);
      onChange(mediaUrl);
      if (onAutoFillName) {
        onAutoFillName(cleanFileName(file.name));
      }
      setIsManualEdit(false);
      showToast(`Đã tải lên thành công: ${file.name}`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tải tệp lên kho Media.';
      showToast(msg, 'error');
    } finally {
      setInternalUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const getFileIcon = (fileNameOrUrl: string) => {
    const ext = fileNameOrUrl.split('?')[0].split('.').pop()?.toLowerCase();
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext || '')) {
      return <FileArchive className="w-4 h-4 text-amber-500 shrink-0" />;
    }
    if (['exe', 'msi', 'dmg', 'pkg', 'bat', 'sh', 'apk'].includes(ext || '')) {
      return <FileCode className="w-4 h-4 text-emerald-500 shrink-0" />;
    }
    if (ext === 'pdf') {
      return <FileText className="w-4 h-4 text-red-500 shrink-0" />;
    }
    if (['doc', 'docx'].includes(ext || '')) {
      return <FileText className="w-4 h-4 text-blue-500 shrink-0" />;
    }
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) {
      return <FileText className="w-4 h-4 text-emerald-600 shrink-0" />;
    }
    return <FileText className="w-4 h-4 text-orange-500 shrink-0" />;
  };

  const displayLabel = value.startsWith('/api/media/') && uploadedNameHint
    ? `${uploadedNameHint} (${value})`
    : value;
  const previewHref = value ? buildProductDownloadHref(value) : '';

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between min-h-[18px]">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </label>
        {value && !isManualEdit && (
          <div className="flex items-center gap-2">
            {previewHref && (
              <a
                href={previewHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-slate-500 hover:text-orange-600 dark:text-slate-400 flex items-center gap-1"
                title="Kiểm tra mở/tải tệp"
              >
                <ExternalLink className="w-3 h-3" />
                Mở thử
              </a>
            )}
            <button
              type="button"
              onClick={() => setIsManualEdit(true)}
              className="text-[11px] font-semibold text-slate-500 hover:text-orange-600 dark:text-slate-400 flex items-center gap-1 cursor-pointer"
            >
              <Edit2 className="w-3 h-3" />
              Sửa link
            </button>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      {isManualEdit ? (
        <div className="flex h-[42px] items-center gap-1.5">
          <input
            type="text"
            value={value}
            onChange={(e) => {
              setUploadedNameHint('');
              onChange(e.target.value);
            }}
            placeholder="Nhập đường dẫn tệp (/api/media/..., images/upload_file/...)"
            className="w-full h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => setIsManualEdit(false)}
            className="h-[42px] px-3 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold shrink-0 flex items-center justify-center cursor-pointer border border-slate-200 dark:border-slate-700"
            title="Xong"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </button>
        </div>
      ) : uploading ? (
        <div className="flex h-[42px] items-center justify-between px-3 rounded-xl border border-orange-300 bg-orange-50/50 dark:border-orange-900/50 dark:bg-orange-950/20">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Loader2 className="w-4 h-4 text-orange-500 animate-spin shrink-0" />
            <span className="text-sm text-orange-700 dark:text-orange-300 font-medium truncate">
              Đang tải tệp lên kho Media...
            </span>
          </div>
        </div>
      ) : value ? (
        <div className="flex h-[42px] items-center justify-between gap-2 px-3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {getFileIcon(uploadedNameHint || value)}
            <span
              className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate"
              title={displayLabel}
            >
              {displayLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2 py-0.5 text-xs font-bold text-orange-600 dark:text-orange-400 bg-orange-50 border border-orange-200/60 dark:bg-orange-950/40 dark:border-orange-900/50 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-950/70 transition-colors cursor-pointer"
            >
              Đổi tệp
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadedNameHint('');
                onChange('');
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="p-1 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
              title="Xóa tệp"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`group flex h-[42px] items-center justify-between px-3 rounded-xl border transition-all cursor-pointer ${
            isDragging
              ? 'border-orange-500 bg-orange-50/60 dark:bg-orange-950/20'
              : 'border-slate-300 bg-white hover:border-orange-500 dark:border-slate-700 dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Upload className="w-4 h-4 text-slate-400 group-hover:text-orange-500 transition-colors shrink-0" />
            <span className="text-sm text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 truncate font-normal">
              {placeholder}
            </span>
          </div>
          <span className="text-xs font-bold text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-lg bg-orange-50 border border-orange-200/60 dark:bg-orange-950/40 dark:border-orange-900/50 shrink-0 ml-2 group-hover:bg-orange-100 dark:group-hover:bg-orange-950/70 transition-colors">
            Chọn tệp
          </span>
        </div>
      )}

      {hint && <p className="mt-1 text-[10px] text-slate-400">{hint}</p>}
    </div>
  );
};
