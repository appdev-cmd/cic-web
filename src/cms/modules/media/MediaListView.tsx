import React from 'react';
import {
  FileText,
  Video,
  Image as ImageIcon,
  Eye,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Folder,
  Layers,
  MoreHorizontal,
  Download,
  RefreshCw,
  Copy,
} from 'lucide-react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { MediaAsset } from './types';
import { CmsIconButton } from '../../components/ui/CmsButton';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { formatMediaSizeKb } from './crop/cropMath';
import { toAbsoluteMediaUrl } from './mediaUrl';

interface MediaListViewProps {
  assets: MediaAsset[];
  selectedAssetIds: string[];
  onToggleSelectAll: (pageIds?: string[]) => void;
  onToggleSelectAsset: (id: string) => void;
  onOpenDetail: (asset: MediaAsset) => void;
  onOpenPreview: (asset: MediaAsset) => void;
  onOpenReplaceModal?: (asset: MediaAsset) => void;
  onDeleteAsset: (id: string) => void;
  canEdit: boolean;
  canDelete: boolean;
  canReplace?: boolean;
}

export const MediaListView: React.FC<MediaListViewProps> = ({
  assets,
  selectedAssetIds,
  onToggleSelectAll,
  onToggleSelectAsset,
  onOpenDetail,
  onOpenPreview,
  onOpenReplaceModal,
  onDeleteAsset,
  canEdit,
  canDelete,
  canReplace = true,
}) => {
  const { toast } = useCmsToast();
  const [currentPage, setCurrentPage] = React.useState(1);

  const handleCopyAssetUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(toAbsoluteMediaUrl(url));
      toast.success('Đã sao chép đường dẫn tệp!');
    } catch {
      toast.error('Không thể sao chép đường dẫn tự động.');
    }
  };
  const [pageSize, setPageSize] = React.useState(10);
  const paginatedAssets = assets.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageIds = paginatedAssets.map((a) => a.id);
  const isAllSelected = pageIds.length > 0 && pageIds.every((id) => selectedAssetIds.includes(id));
  const isIndeterminate = pageIds.some((id) => selectedAssetIds.includes(id)) && !isAllSelected;

  if (assets.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ImageIcon className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1">
          Không tìm thấy tệp media nào trong danh sách
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="cms-data-table w-full text-left">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="p-3 w-10 text-center">
                <CmsSelectionCheckbox
                  checked={isAllSelected}
                  indeterminate={isIndeterminate}
                  onChange={() => onToggleSelectAll(pageIds)}
                  label="Chọn tất cả tệp trên trang"
                />
              </th>
              <th className="p-3">Tên tệp & Thư mục</th>
              <th className="p-3 w-40 hidden md:table-cell">Dung lượng & SEO</th>
              <th className="p-3 w-40 hidden xl:table-cell">Sử dụng & Người đăng</th>
              <th className="p-3 w-36 text-right">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
            {paginatedAssets.map((asset) => {
              const isSelected = selectedAssetIds.includes(asset.id);
              const isDoc = asset.type === 'document';
              const isVid = asset.type === 'video';

              return (
                <tr
                  key={asset.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Selection */}
                  <td className="p-3 text-center align-middle">
                    <CmsSelectionCheckbox
                      checked={isSelected}
                      onChange={() => onToggleSelectAsset(asset.id)}
                      label={`Chọn tệp ${asset.title}`}
                    />
                  </td>

                  {/* Media Item Title, Filename & Folder (No Thumbnail Image in List View) */}
                  <td className="p-3 align-middle">
                    <div className="min-w-0 max-w-[280px] xl:max-w-[380px] space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[10px] shrink-0">
                          {isDoc ? (
                            <>
                              <FileText className="w-3 h-3 text-rose-500" /> Tài liệu
                            </>
                          ) : isVid ? (
                            <>
                              <Video className="w-3 h-3 text-orange-500" /> Video
                            </>
                          ) : (
                            <>
                              <ImageIcon className="w-3 h-3 text-blue-500" /> Hình ảnh
                            </>
                          )}
                        </span>
                        <h4
                          className="font-bold text-slate-900 dark:text-white truncate hover:text-orange-600 cursor-pointer max-w-[230px]"
                          onClick={() => onOpenDetail(asset)}
                          title={asset.title}
                        >
                          {asset.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-400">
                        <span className="font-mono truncate max-w-[180px]">{asset.filename}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                          <Folder className="w-3 h-3 text-amber-500" /> {asset.folder_name}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Size & Metadata Status */}
                  <td className="p-3 align-middle whitespace-nowrap hidden md:table-cell">
                    <div className="space-y-1">
                      <div className="text-slate-700 dark:text-slate-300 font-medium">
                        {formatMediaSizeKb(asset.file_size_kb)}
                        {asset.width && asset.height ? (
                          <span className="text-[11px] text-slate-400 font-mono"> • {asset.width}x{asset.height}</span>
                        ) : null}
                      </div>
                      <div>
                        {asset.metadata_status === 'complete' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
                            <CheckCircle2 className="w-3 h-3" /> Chuẩn SEO
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900">
                            <AlertTriangle className="w-3 h-3" /> Thiếu mô tả
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Used By & Owner (No Avatar Image) */}
                  <td className="p-3 align-middle whitespace-nowrap hidden xl:table-cell">
                    <div className="space-y-1">
                      <div>
                        {asset.used_by_count > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <Layers className="w-3 h-3" /> Đang dùng ở {asset.used_by_count} nơi
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Chưa sử dụng</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[140px]">
                        {asset.owner_name}
                      </div>
                    </div>
                  </td>

                  {/* Action */}
                  <td className="p-3 text-right align-middle whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <CmsIconButton
                        onClick={() => void handleCopyAssetUrl(asset.url)}
                        icon={<Copy />}
                        size="sm"
                        aria-label="Sao chép URL tệp"
                        title="Sao chép URL"
                      />
                      <CmsIconButton
                        onClick={() => onOpenPreview(asset)}
                        icon={<Eye />}
                        size="sm"
                        aria-label="Xem chi tiết tệp"
                        title="Xem chi tiết"
                      />
                      <CmsIconButton
                        onClick={() => onOpenDetail(asset)}
                        disabled={!canEdit}
                        icon={<Edit />}
                        size="sm"
                        aria-label="Chỉnh sửa thông tin tệp"
                        title="Chỉnh sửa thông tin tệp"
                      />
                      {onOpenReplaceModal && (
                        <CmsIconButton
                          onClick={() => onOpenReplaceModal(asset)}
                          disabled={!canReplace}
                          icon={<RefreshCw className="text-blue-600" />}
                          size="sm"
                          aria-label="Thay thế tệp mới"
                          title="Thay thế tệp (Giữ nguyên liên kết ở tất cả các bài viết)"
                        />
                      )}
                      <CmsIconButton
                        onClick={() => onDeleteAsset(asset.id)}
                        disabled={!canDelete}
                        icon={<Trash2 />}
                        size="sm"
                        variant="danger"
                        aria-label="Xóa tệp"
                        title="Xóa tệp"
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <CmsPagination currentPage={currentPage} pageSize={pageSize} totalCount={assets.length} itemLabel="tệp media" onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
    </div>
  );
};
