'use client';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Shield } from 'lucide-react';
import type { PermissionsGovernanceData } from '../../data/GovernanceDataSource';
import type { CmsRole } from './types';
import { RolesOverviewTab } from './RolesOverviewTab';
import { RoleEditorModal } from './RoleEditorModal';
import { CmsButton } from '../../components/ui/CmsButton';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { useCmsWorkspaceLocale } from '@/cms/context/CmsWorkspaceLocaleContext';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { assignCmsRoleAction, createCmsRoleAction, deleteCmsRoleAction, refreshCmsPermissionsDataAction, revokeCmsRoleAssignmentAction, updateCmsRoleAction, updateCmsRoleStatusAction } from '@/features/permissions/server/actions';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';

export const PermissionManagement: React.FC<{ data: PermissionsGovernanceData; capabilities: { create: boolean; edit: boolean; delete: boolean } }> = ({ data, capabilities }) => {
  const router = useRouter();
  const workspaceLocale = useCmsWorkspaceLocale();
  const dict = getCmsDictionary(workspaceLocale);
  const { toast } = useCmsToast();
  const [govData, setGovData] = useState<PermissionsGovernanceData>(data);
  useEffect(() => {
    setGovData(data);
  }, [data]);
  const roles = govData.roles;
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [roleToEdit, setRoleToEdit] = useState<CmsRole | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<CmsRole | null>(null);
  const showToast = (message: string, isError = false) => { if (isError) toast.error(message); else toast.success(message); };
  const syncLatestGovernanceData = async () => {
    try {
      const fresh = await refreshCmsPermissionsDataAction();
      setGovData(fresh);
    } finally {
      router.refresh();
    }
  };
  const openCreate = () => { setRoleToEdit(null); setIsEditorOpen(true); };
  const openEdit = (role: CmsRole) => { setRoleToEdit(role); setIsEditorOpen(true); };
  const saveRole = async (candidate: CmsRole) => {
    if (isMutating) return;
    setIsMutating(true);
    try {
      const permissions = Object.entries(candidate.matrix).flatMap(([taskId, actions]) => Object.entries(actions).filter(([, state]) => state === 'allowed').map(([action]) => ({ taskId: Number(taskId), action })));
      const exists = roles.some((role) => role.id === candidate.id);
      if (exists) await updateCmsRoleAction(candidate.id, { name: candidate.name, description: candidate.description, status: candidate.status, permissions });
      else await createCmsRoleAction({ name: candidate.name, description: candidate.description, status: candidate.status, permissions });
      setIsEditorOpen(false);
      await syncLatestGovernanceData();
      showToast(`Đã lưu vai trò "${candidate.name}".`);
    } catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể lưu vai trò.'), true); }
    finally { setIsMutating(false); }
  };
  const toggleStatus = async (role: CmsRole) => {
    if (isMutating) return;
    setIsMutating(true);
    const status = role.status === 'active' ? 'inactive' : 'active';
    try { await updateCmsRoleStatusAction(role.id, status); await syncLatestGovernanceData(); showToast(status === 'active' ? `Đã bật vai trò "${role.name}".` : `Đã tắt vai trò "${role.name}".`); }
    catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể đổi trạng thái vai trò.'), true); }
    finally { setIsMutating(false); }
  };
  const assignRole = async (userId: string, roleId: string) => {
    if (isMutating) return;
    setIsMutating(true);
    try { await assignCmsRoleAction({ userId, roleId }); await syncLatestGovernanceData(); showToast('Đã gán nhân sự vào vai trò.'); }
    catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể gán nhân sự.'), true); }
    finally { setIsMutating(false); }
  };
  const revokeAssignment = async (assignmentId: string) => {
    if (isMutating) return;
    setIsMutating(true);
    try { await revokeCmsRoleAssignmentAction(assignmentId); await syncLatestGovernanceData(); showToast('Đã thu hồi vai trò khỏi nhân sự.'); }
    catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể thu hồi vai trò.'), true); }
    finally { setIsMutating(false); }
  };
  const deleteRole = async () => {
    if (!roleToDelete || isMutating) return;
    setIsMutating(true);
    try { await deleteCmsRoleAction(roleToDelete.id); setRoleToDelete(null); await syncLatestGovernanceData(); showToast(`Đã chuyển vai trò "${roleToDelete.name}" vào Thùng rác.`); }
    catch (error) { showToast(sanitizeCmsErrorMessage(error, 'Không thể chuyển vai trò vào Thùng rác.'), true); }
    finally { setIsMutating(false); }
  };
  const activeCount = roles.filter((role) => role.status === 'active').length;
  return <div className="space-y-5 animate-in fade-in duration-200" aria-busy={isMutating}>
    
    <CmsPageHeader icon={<Shield />} title={dict.modules.system.permissions.title} description={dict.modules.system.permissions.description} meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{activeCount} {dict.modules.system.permissions.itemUnit}</span>} actions={capabilities.create ? <CmsButton onClick={openCreate} variant="primary" size="sm" leadingIcon={<Shield />}>{dict.modules.system.permissions.createButton}</CmsButton> : undefined} />
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"><span><strong className="text-slate-950 dark:text-white">{roles.length}</strong> tổng vai trò</span><span><strong className="text-slate-950 dark:text-white">{activeCount}</strong> đang hoạt động</span><span><strong className="text-slate-950 dark:text-white">{govData.assignments.length}</strong> lượt gán nhân sự</span></div>
    <RolesOverviewTab roles={roles} tasks={govData.tasks} assignments={govData.assignments} users={govData.users} onAssignRole={assignRole} onRevokeAssignment={revokeAssignment} onOpenCreate={openCreate} onOpenEdit={openEdit} onToggleRoleStatus={toggleStatus} onDeleteRole={setRoleToDelete} canCreate={capabilities.create} canEdit={capabilities.edit} canDelete={capabilities.delete} isMutating={isMutating} />
    <RoleEditorModal key={roleToEdit?.id ?? 'create'} isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} onSaveRole={saveRole} roleToEdit={roleToEdit} existingRoles={roles} permissionTasks={govData.tasks} isSaving={isMutating} />
    <CmsTrashConfirmDialog
      open={Boolean(roleToDelete)}
      title="Xóa vai trò"
      description="Quyền và các lượt gán vai trò sẽ được lưu bản sao trong Thùng rác; khi khôi phục, vai trò và các lượt gán sẽ ở trạng thái chưa kích hoạt để đảm bảo an toàn."
      entityLabel="vai trò"
      itemName={roleToDelete?.name || roleToDelete?.code || ''}
      itemSublabel={roleToDelete?.code && roleToDelete.code !== roleToDelete.name ? roleToDelete.code : undefined}
      busy={isMutating}
      onClose={() => setRoleToDelete(null)}
      onConfirm={() => void deleteRole()}
    />
  </div>;
};
