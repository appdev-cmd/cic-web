/* eslint-disable @next/next/no-img-element */
import { Check, Copy, Crop, ExternalLink, FileText, History, Image as ImageIcon, Info, Layers, RefreshCw, Trash2, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsButton } from '../../components/ui/CmsButton';

import type { MediaAsset } from './types';
import { formatMediaSizeKb } from './crop/cropMath';
import { toAbsoluteMediaUrl } from './mediaUrl';

export type AssetDetailTab = 'details' | 'variants' | 'used_by' | 'versions' | 'activity';

export function AssetDetailHeader({ asset, canReplace, onReplace, onClose }: { asset: MediaAsset; canReplace: boolean; onReplace: () => void; onClose: () => void }) {
  return <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-4 dark:border-slate-800 dark:bg-slate-800/80 sm:items-center sm:px-6"><div className="flex min-w-0 flex-1 items-center gap-3"><div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-300 flex items-center justify-center font-bold"><ImageIcon className="w-5 h-5" /></div><div className="min-w-0"><h2 className="max-w-md break-words text-base font-bold text-slate-900 line-clamp-3 dark:text-white sm:truncate">{asset.title}</h2><p className="text-xs text-slate-400 font-mono">{asset.filename}</p></div></div><div className="flex shrink-0 items-center gap-1 sm:gap-2"><button type="button" onClick={onReplace} disabled={!canReplace} className="flex min-h-11 items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-orange-700 transition-colors hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300 dark:hover:bg-orange-900/50 dark:hover:text-orange-200" title="Thay thế tệp này bằng file mới (Tự động giữ nguyên link ở tất cả các bài viết & lưu phiên bản cũ)"><RefreshCw className="w-3.5 h-3.5 text-orange-600" /> Thay thế tệp (Replace)</button><button type="button" onClick={onClose} className="flex min-h-11 min-w-11 items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl transition-colors" aria-label="Đóng chi tiết Media"><X className="w-5 h-5" /></button></div></div>;
}

export function AssetPreviewSummary({ asset }: { asset: MediaAsset }) {
  const { toast } = useCmsToast();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const initial = (asset.owner_name || 'A').trim().slice(0, 1).toUpperCase();
  const showAvatar = Boolean(asset.owner_avatar && !avatarFailed);
  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(toAbsoluteMediaUrl(asset.url));
      setCopiedUrl(true);
      toast.success('Đã sao chép đường dẫn tệp!');
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast.error('Không thể sao chép đường dẫn tự động.');
    }
  };
  return <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-800"><div className="md:col-span-6 aspect-16/10 bg-slate-100 border border-slate-200 dark:bg-slate-900 dark:border-slate-800 rounded-xl overflow-hidden relative flex items-center justify-center group">{asset.type === 'document' ? <div className="text-center p-6 text-slate-800 dark:text-white"><FileText className="w-16 h-16 text-rose-500 mx-auto mb-2" /><p className="text-sm font-bold truncate max-w-xs">{asset.filename}</p><p className="text-xs text-slate-500 dark:text-slate-400">{asset.mime_type}</p></div> : asset.type === 'video' ? <video src={asset.url} controls className="w-full h-full object-contain" /> : <img src={asset.url} alt={asset.title} className="w-full h-full object-contain" />}<div className="absolute bottom-3 right-3 flex items-center gap-1.5"><button type="button" onClick={() => void handleCopyUrl()} className="flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-xs transition-colors hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer" title="Sao chép đường dẫn URL tệp">{copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} {copiedUrl ? 'Đã sao chép' : 'Sao chép URL'}</button><a href={asset.url} target="_blank" rel="noreferrer" className="flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-xs transition-colors hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-200 dark:hover:bg-slate-700"><ExternalLink className="w-3.5 h-3.5" /> Mở gốc</a></div></div><div className="md:col-span-6 flex flex-col justify-between space-y-3"><div><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Thông số kỹ thuật</span><div className="mt-2 grid grid-cols-2 gap-2 text-xs"><Summary label="Dung lượng" valueClassName="font-bold text-slate-800 dark:text-slate-200">{formatMediaSizeKb(asset.file_size_kb)}</Summary><Summary label="Độ phân giải" valueClassName="font-bold text-slate-800 dark:text-slate-200 font-mono">{asset.width && asset.height ? `${asset.width} x ${asset.height}` : 'N/A'}</Summary><Summary label="MIME Type" valueClassName="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">{asset.mime_type}</Summary><Summary label="Số nơi sử dụng" valueClassName="font-bold text-emerald-600 dark:text-emerald-400">{asset.used_by_count} vị trí</Summary></div></div><div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500"><div className="flex items-center gap-2">{showAvatar ? <img src={asset.owner_avatar} onError={() => setAvatarFailed(true)} className="w-5 h-5 rounded-full object-cover" alt="" /> : <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-100 text-[10px] font-bold text-orange-700 dark:bg-orange-950 dark:text-orange-300">{initial}</span>}<span>Đăng bởi {asset.owner_name}</span></div><span>{new Date(asset.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span></div></div></div>;
}

function Summary({ label, children, valueClassName }: { label: string; children: ReactNode; valueClassName: string }) {
  return <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800"><span className="text-slate-400 text-[11px] block">{label}</span><span className={valueClassName}>{children}</span></div>;
}

export function AssetDetailNavigation({ activeTab, asset, onChange }: { activeTab: AssetDetailTab; asset: MediaAsset; onChange: (tab: AssetDetailTab) => void }) {
  const tabs = [{ id: 'details', label: '1. Metadata & SEO Alt', icon: Info }, { id: 'variants', label: '2. Cắt ảnh & Biến thể', icon: Crop }, { id: 'used_by', label: `3. Nơi sử dụng (${asset.used_by_count})`, icon: Layers }, { id: 'versions', label: `4. Lịch sử phiên bản (${asset.versions.length})`, icon: History }] as const;
  return <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-2">{tabs.map((tab) => { const Icon = tab.icon; return <button key={tab.id} onClick={() => onChange(tab.id)} className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${activeTab === tab.id ? 'bg-orange-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}><Icon className="w-4 h-4" /><span>{tab.label}</span></button>; })}</div>;
}

export function AssetDetailFooter({ assetId, canEdit, canDelete, isSaving = false, onClose, onDelete, onSave }: { assetId: string; canEdit: boolean; canDelete: boolean; isSaving?: boolean; onClose: () => void; onDelete: (id: string) => void; onSave: () => void }) {
  return (
    <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-col-reverse items-stretch justify-between gap-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={() => onDelete(assetId)}
        disabled={!canDelete || isSaving}
        className="flex min-h-11 items-center gap-1.5 rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/70"
      >
        <Trash2 className="w-4 h-4" /> Xóa tệp này
      </button>
      <div className="flex items-center justify-end gap-2">
        <CmsButton
          type="button"
          variant="secondary"
          className="min-h-11 px-4 text-xs font-bold"
          onClick={onClose}
          disabled={isSaving}
        >
          Hủy
        </CmsButton>
        <CmsButton
          type="button"
          variant="primary"
          className="min-h-11 px-5 text-xs font-bold"
          onClick={onSave}
          disabled={!canEdit}
          loading={isSaving}
          loadingText="Đang lưu..."
          leadingIcon={<Check className="w-4 h-4" />}
        >
          Lưu Metadata
        </CmsButton>
      </div>
    </div>
  );
}
