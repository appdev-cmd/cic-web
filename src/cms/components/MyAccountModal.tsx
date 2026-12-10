import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, Save, User, X } from 'lucide-react';
import type { CmsUser } from '../types';
import type { SelfAccountProfile } from '@/features/users/schemas/selfAccount';
import {
  getMyAccountProfileAction,
  updateMyAccountProfileAction,
} from '@/features/users/server/self-account';
import { PageMediaPickerModal } from '../modules/static_pages/PageMediaPickerModal';
import { AccountProfileBanner } from './account/AccountProfileBanner';
import { AccountAvatarPicker } from './account/AccountAvatarPicker';
import { AccountProfileFields, type AccountProfileFormValues } from './account/AccountProfileFields';

interface MyAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: CmsUser;
  onSave: (updatedUser: CmsUser) => void;
}

const FALLBACK_ROLE_LABELS: Record<CmsUser['role'], string> = {
  superadmin: 'Quản trị viên cấp cao',
  admin: 'Quản trị viên hệ thống',
  editor: 'Biên tập viên nội dung',
  viewer: 'Người xem',
};

export const MyAccountModal: React.FC<MyAccountModalProps> = ({
  isOpen,
  onClose,
  user,
  onSave,
}) => {
  if (!isOpen) return null;

  return <MyAccountModalDialog user={user} onClose={onClose} onSave={onSave} />;
};

const MyAccountModalDialog: React.FC<Omit<MyAccountModalProps, 'isOpen'>> = ({
  onClose,
  user,
  onSave,
}) => {
  const [profile, setProfile] = useState<SelfAccountProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [values, setValues] = useState<AccountProfileFormValues>({
    fullName: user.full_name || '',
    phone: '',
    address: '',
    summary: '',
  });
  const [avatarUrl, setAvatarUrl] = useState(user.user_avatar || '');
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof AccountProfileFormValues, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const hydrateFromProfile = useCallback((loaded: SelfAccountProfile) => {
    setProfile(loaded);
    setValues({
      fullName: loaded.fullName,
      phone: loaded.phone,
      address: loaded.address,
      summary: loaded.summary,
    });
    setAvatarUrl(loaded.avatar);
  }, []);

  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await getMyAccountProfileAction();
      if ('message' in result) {
        setLoadError(result.message);
        return;
      }
      hydrateFromProfile(result.profile);
    } catch {
      setLoadError('Không thể kết nối máy chủ để tải hồ sơ cá nhân.');
    } finally {
      setIsLoading(false);
    }
  }, [hydrateFromProfile]);

  useEffect(() => {
    let cancelled = false;
    getMyAccountProfileAction()
      .then((result) => {
        if (cancelled) return;
        if ('message' in result) {
          setLoadError(result.message);
        } else {
          hydrateFromProfile(result.profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Không thể kết nối máy chủ để tải hồ sơ cá nhân.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hydrateFromProfile]);

  const handleFieldChange = <K extends keyof AccountProfileFormValues>(
    field: K,
    value: AccountProfileFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (formError) setFormError(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isSaving || isLoading) return;

    const nextErrors: Partial<Record<keyof AccountProfileFormValues, string>> = {};
    if (values.fullName.trim().length < 2) {
      nextErrors.fullName = 'Họ và tên cần tối thiểu 2 ký tự.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      const result = await updateMyAccountProfileAction({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        address: values.address.trim(),
        summary: values.summary.trim(),
        avatar: avatarUrl.trim(),
      });

      if ('message' in result) {
        if (result.field === 'fullName' || result.field === 'phone' || result.field === 'address' || result.field === 'summary') {
          setFieldErrors({ [result.field]: result.message });
        } else {
          setFormError(result.message);
        }
        return;
      }

      hydrateFromProfile(result.profile);
      onSave({
        ...user,
        full_name: result.profile.fullName,
        email: result.profile.email || user.email,
        user_avatar: result.profile.avatar || undefined,
        last_login_time: result.profile.lastVisitTime || user.last_login_time,
      });
      onClose();
    } catch {
      setFormError('Có lỗi kết nối khi lưu hồ sơ. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-account-modal-title"
        onClick={isSaving ? undefined : onClose}
      >
        <div
          className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 id="my-account-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                  Tài khoản của tôi
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Thông tin hồ sơ cá nhân được đồng bộ trực tiếp với cơ sở dữ liệu CMS
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-5">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-orange-600" />
                <p className="text-xs font-medium">Đang tải thông tin hồ sơ từ hệ thống...</p>
              </div>
            ) : loadError ? (
              <div className="p-5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-center space-y-3">
                <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 mx-auto" />
                <p className="text-xs font-medium text-red-700 dark:text-red-300">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void fetchProfile()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Thử tải lại</span>
                </button>
              </div>
            ) : (
              <>
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <AccountProfileBanner
                  fullName={values.fullName}
                  username={profile?.username || user.username}
                  userId={profile?.id || user.id}
                  role={user.role}
                  roleLabel={profile?.roleLabel || FALLBACK_ROLE_LABELS[user.role]}
                  avatarUrl={avatarUrl}
                  accountStatus={profile?.accountStatus || 'active'}
                  lastVisitTime={profile?.lastVisitTime ?? user.last_login_time ?? null}
                  passwordChangedAt={profile?.passwordChangedAt ?? null}
                  onToggleEditAvatar={() => setIsEditingAvatar((prev) => !prev)}
                />

                {isEditingAvatar && (
                  <AccountAvatarPicker
                    currentAvatarUrl={avatarUrl}
                    onApplyUrl={(url) => {
                      setAvatarUrl(url);
                      setIsEditingAvatar(false);
                    }}
                    onOpenMediaLibrary={() => setIsMediaPickerOpen(true)}
                    onClearAvatar={() => {
                      setAvatarUrl('');
                      setIsEditingAvatar(false);
                    }}
                    onClose={() => setIsEditingAvatar(false)}
                  />
                )}

                <AccountProfileFields
                  username={profile?.username || user.username}
                  email={profile?.email || user.email}
                  agencies={profile?.agencies ?? []}
                  values={values}
                  errors={fieldErrors}
                  disabled={isSaving}
                  onChange={handleFieldChange}
                />
              </>
            )}
          </form>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isSaving || isLoading || Boolean(loadError)}
              className="px-4.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {isMediaPickerOpen && (
        <PageMediaPickerModal
          currentId={avatarUrl}
          returnValue="url"
          onClose={() => setIsMediaPickerOpen(false)}
          onConfirm={(selectedUrl) => {
            setAvatarUrl(selectedUrl);
            setIsMediaPickerOpen(false);
            setIsEditingAvatar(false);
          }}
        />
      )}
    </>
  );
};
