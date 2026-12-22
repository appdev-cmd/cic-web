import React, { useEffect, useMemo, useState } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { BriefcaseBusiness, CheckCircle2, Edit3, Eye, ListOrdered, Plus, RotateCcw, Search, Star, Trash2, X } from 'lucide-react';
import { CmsBulkActionBar } from '../../components/ui/CmsBulkActionBar';
import { CmsButton, CmsIconButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { ProjectFormView } from './ProjectFormView';
import { ProjectPreviewModal } from './ProjectPreviewModal';
import type { CmsProject, ProjectsModuleData, ProjectRelationOption } from './types';
import { FEATURED_CONTENT_LIMITS, PROJECT_SPOTLIGHT_SLOT_LABELS } from '../featuredContentPolicy';
import {
  CmsFeaturedOrderModal,
  type CmsUnifiedOrderSavePayload,
} from '../../components/ui/CmsFeaturedOrderModal';
import { toggleQuickPinInLists } from '../../components/ui/cmsFeaturedReorderHelpers';
import {
  createProjectAction,
  updateProjectAction,
  deleteProjectAction,
  bulkUpdateProjectsAction,
  bulkDeleteProjectsAction,
  saveProjectsUnifiedOrderAction,
} from '@/features/projects/server/actions';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';

import { useRouter } from 'next/navigation';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';

interface Props {
  workspaceLocale?: 'vi' | 'en';
  data?: ProjectsModuleData;
  capabilities?: { create: boolean; edit: boolean; delete: boolean };
}
type StatusFilter = 'all' | 'published' | 'draft';

export const ProjectsManager: React.FC<Props> = ({
  data,
  capabilities = { create: true, edit: true, delete: true },
}) => {
  const router = useRouter();
  const workspaceLocale = useCmsWorkspaceLocale();
  const [projects, setProjects] = useState<CmsProject[]>(() => data?.projects || []);
  const [productOptions, setProductOptions] = useState<ProjectRelationOption[]>(() => data?.productOptions || []);
  const [serviceOptions, setServiceOptions] = useState<ProjectRelationOption[]>(() => data?.serviceOptions || []);
  const [loading, setLoading] = useState(() => !data?.projects?.length);

  const fetchProjects = async () => {
    try {
      router.refresh();
      const response = await fetch('/api/cms/projects');
      if (response.ok) {
        const body = (await response.json()) as {
          projects?: CmsProject[];
          productOptions?: ProjectRelationOption[];
          serviceOptions?: ProjectRelationOption[];
        };
        if (body.projects) setProjects(body.projects);
        if (body.productOptions) setProductOptions(body.productOptions);
        if (body.serviceOptions) setServiceOptions(body.serviceOptions);
      }
    } catch {
      // Ignored: router.refresh() handles server component re-rendering
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (data?.projects?.length) {
      setProjects(data.projects);
      if (data.productOptions) setProductOptions(data.productOptions);
      if (data.serviceOptions) setServiceOptions(data.serviceOptions);
      setLoading(false);
    } else {
      void fetchProjects();
    }
  }, [data]);

  const [editing, setEditing] = useState<CmsProject | null | undefined>(undefined);
  const [previewProject, setPreviewProject] = useState<CmsProject | null>(null);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialSearch = new URLSearchParams(window.location.search).get('search');
    if (initialSearch) setQuery(initialSearch);
  }, []);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sector, setSector] = useState('all');
  const [featured, setFeatured] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const dict = getCmsDictionary(workspaceLocale);
  const [pageSize, setPageSize] = useState(10);
  const { showToast } = useCmsToast();

  const [isFeaturedModalOpen, setIsFeaturedModalOpen] = useState(false);
  const [quickPinProjectId, setQuickPinProjectId] = useState<string | null>(null);
  const [isSavingFeatured, setIsSavingFeatured] = useState(false);

  const orderedFeaturedIds = useMemo(
    () =>
      projects
        .filter((p) => p.published && p.is_featured)
        .sort((a, b) => (a.ordering || 50) - (b.ordering || 50))
        .slice(0, FEATURED_CONTENT_LIMITS.project)
        .map((p) => p.id),
    [projects]
  );

  const featuredRankById = useMemo(
    () => new Map(orderedFeaturedIds.map((id, idx) => [id, idx + 1])),
    [orderedFeaturedIds]
  );

  const orderedNonFeaturedIds = useMemo(() => {
    const pinnedSet = new Set(orderedFeaturedIds);
    return projects
      .filter((p) => p.published && !pinnedSet.has(p.id))
      .sort((a, b) => {
        const aOrd = (a.ordering ?? 50) >= 100 ? a.ordering : 999999;
        const bOrd = (b.ordering ?? 50) >= 100 ? b.ordering : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return a.title.localeCompare(b.title);
      })
      .map((p) => p.id);
  }, [projects, orderedFeaturedIds]);

  const sectors = useMemo(
    () =>
      Array.from(new Set(projects.map((item) => item.sector?.trim()).filter(Boolean) as string[])).sort(
        (a, b) => a.localeCompare(b, 'vi')
      ),
    [projects]
  );

  const filtered = useMemo(() => {
    return projects
      .filter((project) => {
        const keyword = query.trim().toLowerCase();
        if (
          keyword &&
          !`${project.title} ${project.summary} ${project.customer_name} ${project.location}`
            .toLowerCase()
            .includes(keyword)
        )
          return false;
        if (status === 'published' && !project.published) return false;
        if (status === 'draft' && project.published) return false;
        if (sector !== 'all' && project.sector !== sector) return false;
        if (featured === 'yes' && !project.is_featured) return false;
        if (featured === 'no' && project.is_featured) return false;
        return true;
      })
      .sort((a, b) => {
        const rankA = featuredRankById.get(a.id);
        const rankB = featuredRankById.get(b.id);
        if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
        if (rankA !== undefined) return -1;
        if (rankB !== undefined) return 1;
        const aOrd = (a.ordering ?? 50) >= 100 ? a.ordering : 999999;
        const bOrd = (b.ordering ?? 50) >= 100 ? b.ordering : 999999;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return a.title.localeCompare(b.title);
      });
  }, [projects, query, status, sector, featured, featuredRankById]);

  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageIds = pageItems.map((item) => item.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
  const isFilterActive = Boolean(query || status !== 'all' || sector !== 'all' || featured !== 'all');

  const reset = () => {
    setQuery('');
    setStatus('all');
    setSector('all');
    setFeatured('all');
    setCurrentPage(1);
  };

  const [deleteTargets, setDeleteTargets] = useState<CmsProject[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const notify = (message: string) => {
    showToast(message);
  };

  const save = async (saved: CmsProject) => {
    const existingId =
      editing?.id && !editing.id.startsWith('project_')
        ? editing.id
        : !saved.id.startsWith('project_')
        ? saved.id
        : null;
    const isNew = !existingId;
    const payload = {
      ...saved,
      products_related: saved.products_related.map(Number).filter((n) => !isNaN(n) && n > 0),
      services_related: saved.services_related.map(Number).filter((n) => !isNaN(n) && n > 0),
    };

    try {
      let savedId = existingId;
      if (isNew) {
        const created = await createProjectAction(payload);
        savedId = String(created?.id ?? saved.id);
      } else {
        await updateProjectAction(existingId, payload);
      }
      setEditing({ ...saved, id: savedId || saved.id });
      void fetchProjects();
      notify(
        saved.published
          ? isNew
            ? 'Đã tạo và xuất bản dự án mới.'
            : 'Đã lưu và xuất bản dự án.'
          : isNew
          ? 'Đã tạo bản nháp dự án mới.'
          : 'Đã lưu bản nháp dự án.'
      );
    } catch (error) {
      const sanitized = sanitizeCmsErrorMessage(error, 'Không thể lưu dự án. Vui lòng kiểm tra lại thông tin.');
      notify(sanitized);
      throw new Error(sanitized);
    }
  };

  const applyLocalProjectsOrder = (
    nextPinnedIds: string[],
    nextNonFeaturedIds: string[],
    nonFeaturedChanged: boolean
  ) => {
    const pinnedRank = new Map(nextPinnedIds.map((id, idx) => [id, idx + 1]));
    const normalRank = new Map(nextNonFeaturedIds.map((id, idx) => [id, 100 + idx]));
    setProjects((prev) =>
      prev.map((p) => {
        const pRank = pinnedRank.get(p.id);
        if (pRank !== undefined) {
          return { ...p, is_featured: true, ordering: pRank };
        }
        const nRank = normalRank.get(p.id);
        if (nonFeaturedChanged && nRank !== undefined) {
          return { ...p, is_featured: false, ordering: nRank };
        }
        if (p.is_featured) {
          return { ...p, is_featured: false, ordering: (p.ordering ?? 50) < 50 ? 50 : p.ordering };
        }
        return p;
      })
    );
  };

  const handleSaveAllOrder = async ({
    pinnedIds,
    nonFeaturedIds,
    nonFeaturedChanged,
  }: CmsUnifiedOrderSavePayload) => {
    if (!capabilities.edit) return notify('Bạn không có quyền cập nhật dự án.');
    setIsSavingFeatured(true);
    try {
      await saveProjectsUnifiedOrderAction({
        pinnedIds,
        nonFeaturedIds,
        nonFeaturedChanged,
      });
      applyLocalProjectsOrder(pinnedIds, nonFeaturedIds, nonFeaturedChanged);
      setIsFeaturedModalOpen(false);
      setQuickPinProjectId(null);
      notify('Đã lưu danh sách và thứ tự Dự án Tiêu biểu & Nhóm Thường thành công!');
      await fetchProjects();
    } catch (error) {
      notify(sanitizeCmsErrorMessage(error, 'Không thể lưu thứ tự dự án.'));
    } finally {
      setIsSavingFeatured(false);
    }
  };

  const toggleFeatured = async (id: string) => {
    if (!capabilities.edit) return notify('Bạn không có quyền cập nhật dự án.');
    const target = projects.find((item) => item.id === id);
    if (!target) return;
    if (!target.published) {
      return notify('Chỉ ghim được dự án Đã xuất bản.');
    }
    const next = toggleQuickPinInLists({
      pinnedIds: orderedFeaturedIds,
      nonFeaturedIds: orderedNonFeaturedIds,
      targetId: id,
      maxSlots: FEATURED_CONTENT_LIMITS.project,
    });
    try {
      await saveProjectsUnifiedOrderAction({
        pinnedIds: next.pinnedIds,
        nonFeaturedIds: next.nonFeaturedIds,
        nonFeaturedChanged: false,
      });
      applyLocalProjectsOrder(next.pinnedIds, next.nonFeaturedIds, false);
      notify(
        next.wasPinned
          ? `Đã gỡ dự án "${target.title}" khỏi nhóm Nổi bật.`
          : `Đã ghim dự án "${target.title}" lên vị trí #1 Dự án Tiêu biểu!`
      );
      await fetchProjects();
    } catch (error) {
      notify(sanitizeCmsErrorMessage(error, 'Không thể cập nhật dự án.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargets || deleteTargets.length === 0) return;
    setIsDeleting(true);
    try {
      if (deleteTargets.length === 1) {
        const id = deleteTargets[0].id;
        await deleteProjectAction(id);
        setSelectedIds((curr) => curr.filter((item) => item !== id));
        notify('Đã chuyển dự án vào Thùng rác.');
      } else {
        const ids = deleteTargets.map((item) => item.id);
        await bulkDeleteProjectsAction(ids);
        setSelectedIds((curr) => curr.filter((id) => !ids.includes(id)));
        notify(`Đã chuyển ${ids.length} dự án vào Thùng rác.`);
      }
      setDeleteTargets(null);
      await fetchProjects();
    } catch (error) {
      notify(sanitizeCmsErrorMessage(error, 'Không thể chuyển dự án vào Thùng rác.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const updateSelected = async (patch: { published?: boolean; is_featured?: boolean }, message: string) => {
    try {
      await bulkUpdateProjectsAction(selectedIds, patch);
      setSelectedIds([]);
      await fetchProjects();
      notify(message);
    } catch (error) {
      notify(sanitizeCmsErrorMessage(error, 'Không thể cập nhật các dự án.'));
    }
  };

  return (
    <div className="relative space-y-6 pb-16">
      {editing !== undefined ? (
        <>
          <ProjectFormView
            project={editing}
            allProjects={projects}
            productOptions={productOptions}
            serviceOptions={serviceOptions}
            sectorOptions={sectors}
            featuredCount={orderedFeaturedIds.filter((id) => id !== editing?.id).length}
            onSave={save}
            onPreview={setPreviewProject}
            onCancel={() => setEditing(undefined)}
            onOpenFeaturedModal={() => {
              setQuickPinProjectId(editing?.id ?? null);
              setIsFeaturedModalOpen(true);
            }}
          />
        </>
      ) : (
        <>
          <CmsPageHeader
        icon={<BriefcaseBusiness />}
        title={dict.modules.projects.title}
        description={dict.modules.projects.description}
        meta={
          <span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
            {projects.length} {dict.modules.projects.itemUnit}
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setQuickPinProjectId(null);
                setIsFeaturedModalOpen(true);
              }}
              className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ListOrdered className="h-4 w-4 text-orange-600" />
              <span>
                Quản lý Thứ tự &amp; Nổi bật ({orderedFeaturedIds.length}/{FEATURED_CONTENT_LIMITS.project})
              </span>
            </button>
            <CmsButton
              size="sm"
              variant="primary"
              leadingIcon={<Plus />}
              onClick={() => setEditing(null)}
            >
              {dict.modules.projects.createButton}
            </CmsButton>
          </div>
        }
      />

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center w-full sm:w-56 lg:w-64 shrink-0">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={dict.modules.projects.searchPlaceholder}
              className="w-full h-9.5 pl-9 pr-8 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCurrentPage(1);
                }}
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="min-w-[140px] flex-1 max-w-[200px]">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as StatusFilter);
                setCurrentPage(1);
              }}
              className="w-full h-9.5 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 transition-colors cursor-pointer truncate"
            >
              <option value="all">{dict.common.allStatus}</option>
              <option value="published">{dict.common.published}</option>
              <option value="draft">{dict.common.draft}</option>
            </select>
          </div>

          <div className="min-w-[140px] flex-1 max-w-[200px]">
            <select
              value={sector}
              onChange={(e) => {
                setSector(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9.5 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 transition-colors cursor-pointer truncate"
            >
              <option value="all">{workspaceLocale === 'en' ? 'All Sectors' : 'Tất cả lĩnh vực'}</option>
              {sectors.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="min-w-[140px] flex-1 max-w-[200px]">
            <select
              value={featured}
              onChange={(e) => {
                setFeatured(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9.5 px-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 transition-colors cursor-pointer truncate"
            >
              <option value="all">{workspaceLocale === 'en' ? 'All Featured' : 'Tất cả hiển thị'}</option>
              <option value="yes">{workspaceLocale === 'en' ? 'Featured Only' : 'Dự án nổi bật'}</option>
              <option value="no">{workspaceLocale === 'en' ? 'Standard Only' : 'Không nổi bật'}</option>
            </select>
          </div>

          <div className="flex items-center gap-2 ml-auto shrink-0">
            <button
              type="button"
              disabled={!isFilterActive}
              onClick={reset}
              className={`flex h-9.5 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isFilterActive
                  ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-900/60 hover:bg-orange-100 dark:hover:bg-orange-900/80 shadow-xs'
                  : 'text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 disabled:cursor-not-allowed disabled:opacity-50'
              }`}
              title="Đặt lại tất cả bộ lọc và tìm kiếm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{dict.common.reset}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Bulk Actions Bar */}
      <CmsBulkActionBar
        selectedCount={selectedIds.length}
        itemLabel={dict.modules.projects.itemUnit}
        onClear={() => setSelectedIds([])}
        actions={[
          {
            label: dict.common.publish,
            icon: CheckCircle2,
            variant: 'primary',
            onClick: () => updateSelected({ published: true }, 'Đã xuất bản các dự án đã chọn.'),
          },
          {
            label: dict.common.revertDraft,
            icon: RotateCcw,
            onClick: () => updateSelected({ published: false }, 'Đã chuyển các dự án về bản nháp.'),
          },
          {
            label: dict.common.delete,
            icon: Trash2,
            variant: 'danger',
            onClick: () => {
              const selectedProjects = projects.filter((p) => selectedIds.includes(p.id));
              if (selectedProjects.length > 0) {
                setDeleteTargets(selectedProjects);
              }
            },
          },
        ]}
      />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="cms-data-table w-full text-left">
            <thead>
              <tr>
                <th className="w-10 px-3 py-3 text-center">
                  <CmsSelectionCheckbox
                    checked={allPageSelected}
                    indeterminate={!allPageSelected && pageIds.some((id) => selectedIds.includes(id))}
                    onChange={() =>
                      setSelectedIds((current) =>
                        allPageSelected
                          ? current.filter((id) => !pageIds.includes(id))
                          : Array.from(new Set([...current, ...pageIds]))
                      )
                    }
                    label={dict.common.selectAll}
                  />
                </th>
                <th className="px-3 py-3">Dự án & Chủ đầu tư / Địa điểm</th>
                <th className="px-3 py-3 hidden md:table-cell">Lĩnh vực & Giải pháp</th>
                <th className="w-36 px-3 py-3 hidden sm:table-cell">Trạng thái</th>
                <th className="w-36 px-3 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pageItems.map((project) => {
                const hasEn = Boolean(project.title_en && project.title_en.trim());
                return (
                  <tr key={project.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-3 text-center align-middle">
                      <CmsSelectionCheckbox
                        checked={selectedIds.includes(project.id)}
                        onChange={() =>
                          setSelectedIds((current) =>
                            current.includes(project.id)
                              ? current.filter((id) => id !== project.id)
                              : [...current, project.id]
                          )
                        }
                        label={`Chọn ${project.title}`}
                      />
                    </td>

                    {/* Col 1: Stacked Project Title + Client / Location + Featured */}
                    <td className="px-3 py-3 align-middle">
                      <div className="min-w-0 max-w-[280px] xl:max-w-[360px] space-y-1">
                        <button
                          type="button"
                          onClick={() => setEditing(project)}
                          title={project.title}
                          className="block text-left text-xs font-bold text-slate-900 hover:text-orange-600 dark:text-white cursor-pointer transition-colors line-clamp-2 leading-snug"
                        >
                          {project.title}
                        </button>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          {project.customer_name ? (
                            <span className="font-medium text-slate-600 dark:text-slate-300 truncate max-w-[160px]">
                              {project.customer_name}
                            </span>
                          ) : (
                            <span className="font-mono text-slate-400">/{project.alias}</span>
                          )}
                          {project.location && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="truncate max-w-[110px]">{project.location}</span>
                            </>
                          )}
                          {featuredRankById.has(project.id) && (
                            <button
                              type="button"
                              onClick={() => {
                                setQuickPinProjectId(project.id);
                                setIsFeaturedModalOpen(true);
                              }}
                              title="Nhấn để quản lý thứ tự Dự án Tiêu biểu (#1 → #4)"
                              className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-orange-400 cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              ★ Nổi bật #{featuredRankById.get(project.id)}
                            </button>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Col 2: Stacked Sector & Solution / Period */}
                    <td className="px-3 py-3 text-xs align-middle hidden md:table-cell">
                      <div className="min-w-0 max-w-[220px] xl:max-w-[280px] space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                            {project.sector || '—'}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {formatPeriod(project)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate" title={project.solution || ''}>
                          {project.solution ? `Giải pháp: ${project.solution}` : `/${project.alias}`}
                        </p>
                      </div>
                    </td>

                    {/* Col 3: Status & EN translation state */}
                    <td className="px-3 py-3 align-middle whitespace-nowrap hidden sm:table-cell">
                      <div className="space-y-1">
                        <div>
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                              project.published
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                                : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
                            }`}
                          >
                            {project.published ? 'Đã xuất bản' : 'Bản nháp'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] pl-1">
                          <span className="text-slate-400">EN:</span>
                          {hasEn ? (
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Đã dịch</span>
                          ) : (
                            <span className="text-slate-400">Chưa dịch</span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Col 4: Compact Actions */}
                    <td className="px-3 py-3 text-right align-middle whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={!project.published}
                          onClick={() => void toggleFeatured(project.id)}
                          aria-pressed={featuredRankById.has(project.id)}
                          title={
                            !project.published
                              ? 'Chỉ ghim được dự án Đã xuất bản'
                              : featuredRankById.has(project.id)
                              ? 'Đang ghim Nổi bật — Bấm để bỏ ghim ngay'
                              : 'Bấm để ghim dự án lên vị trí Nổi bật'
                          }
                          className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            featuredRankById.has(project.id)
                              ? 'border-orange-300 bg-orange-50 text-orange-600 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300'
                              : 'border-slate-200 bg-white text-slate-400 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800'
                          }`}
                        >
                          <Star className={`size-3.5 ${featuredRankById.has(project.id) ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditing(project)}
                          className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-400 hover:text-orange-600 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          Sửa
                        </button>

                        <CmsIconButton
                          size="sm"
                          aria-label={`Xem trước ${project.title}`}
                          icon={<Eye />}
                          onClick={() => setPreviewProject(project)}
                        />
                        <CmsIconButton
                          size="sm"
                          aria-label={`Xóa ${project.title}`}
                          icon={<Trash2 />}
                          variant="danger"
                          onClick={() => setDeleteTargets([project])}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {pageItems.length === 0 && (
          <div className="py-14 text-center text-sm text-slate-500">
            {loading ? 'Đang tải dữ liệu...' : 'Không tìm thấy dự án phù hợp.'}
          </div>
        )}

        <CmsPagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalCount={filtered.length}
          itemLabel="dự án"
          pageSizeOptions={[10, 20, 50]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </section>
        </>
      )}

      <ProjectPreviewModal
        project={previewProject}
        allProjects={projects}
        productOptions={productOptions}
        serviceOptions={serviceOptions}
        onClose={() => setPreviewProject(null)}
      />

      <CmsTrashConfirmDialog
        open={Boolean(deleteTargets && deleteTargets.length > 0)}
        entityLabel="dự án"
        items={(deleteTargets ?? []).map((item) => ({
          id: item.id,
          label: item.title || `Dự án #${item.id}`,
          sublabel: item.customer_name || (item.alias ? `/${item.alias}` : undefined),
        }))}
        busy={isDeleting}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleConfirmDelete}
      />

      <CmsFeaturedOrderModal
        open={isFeaturedModalOpen}
        title="Quản lý & Sắp xếp thứ tự Dự án"
        description="Ghim 4 dự án Tiêu biểu (#1 → #4) phía trên và kéo thả sắp xếp nhóm Thường ngay bên dưới trong cùng 1 bảng."
        maxSlots={FEATURED_CONTENT_LIMITS.project}
        slotLabels={PROJECT_SPOTLIGHT_SLOT_LABELS}
        items={
          isFeaturedModalOpen
            ? projects.map((p) => ({
                id: p.id,
                title: p.title,
                subtitle: p.customer_name || p.location || `/${p.alias}`,
                badge: p.sector || null,
                published: Boolean(p.published),
              }))
            : []
        }
        initialPinnedIds={orderedFeaturedIds}
        initialNonFeaturedIds={orderedNonFeaturedIds}
        nonFeaturedDescription="Kéo thả hoặc bấm Đầu / ↑ ↓ để sắp xếp nhóm Dự án thường (hiển thị ngay sau 4 dự án Tiêu biểu trên /projects)."
        quickPinItemId={quickPinProjectId}
        isSaving={isSavingFeatured}
        onClose={() => {
          setIsFeaturedModalOpen(false);
          setQuickPinProjectId(null);
        }}
        onSaveAll={handleSaveAllOrder}
      />
    </div>
  );
};

const formatPeriod = (project: CmsProject) =>
  project.start_year
    ? project.is_ongoing
      ? `${project.start_year} - Hiện tại`
      : project.end_year && project.end_year !== project.start_year
      ? `${project.start_year} - ${project.end_year}`
      : String(project.start_year)
    : '—';
