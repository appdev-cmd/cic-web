import React from 'react';
import { CheckCircle2, Clock, Edit3, KeyRound, Shield } from 'lucide-react';
import type { CmsUser } from '../../types';
import { UserAvatar } from './UserAvatar';

interface AccountProfileBannerProps {
  fullName: string;
  username: string;
  userId: string;
  role: CmsUser['role'];
  roleLabel: string;
  avatarUrl: string;
  accountStatus: 'active' | 'deactivated' | 'suspended';
  lastVisitTime: string | null;
  passwordChangedAt: string | null;
  onToggleEditAvatar: () => void;
}

const ROLE_BADGE_MAP: Record<CmsUser['role'], string> = {
  superadmin:
    'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/80 dark:text-orange-300 dark:border-orange-800',
  admin:
    'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800',
  editor:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
  viewer:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const STATUS_LABEL_MAP: Record<AccountProfileBannerProps['accountStatus'], { label: string; tone: string }> = {
  active: { label: 'Hoạt động', tone: 'text-emerald-600 dark:text-emerald-400' },
  deactivated: { label: 'Ngừng kích hoạt', tone: 'text-amber-600 dark:text-amber-400' },
  suspended: { label: 'Tạm khóa', tone: 'text-rose-600 dark:text-rose-400' },
};

function formatVietnamTimestamp(value: string | null): string {
  if (!value) return 'Chưa ghi nhận';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export const AccountProfileBanner: React.FC<AccountProfileBannerProps> = ({
  fullName,
  username,
  userId,
  role,
  roleLabel,
  avatarUrl,
  accountStatus,
  lastVisitTime,
  passwordChangedAt,
  onToggleEditAvatar,
}) => {
  const statusMeta = STATUS_LABEL_MAP[accountStatus];

  return (
    <div className="p-4 rounded-xl bg-gradient-to-r from-orange-500/5 via-amber-500/5 to-transparent border border-orange-200/80 dark:border-orange-500/20 flex flex-col sm:flex-row items-center sm:items-start gap-4">
      <div className="relative shrink-0">
        <UserAvatar
          src={avatarUrl}
          name={fullName || username}
          size="lg"
          shape="rounded"
          className="border-2 border-white dark:border-slate-800 shadow-md"
        />
        <button
          type="button"
          onClick={onToggleEditAvatar}
          className="absolute -bottom-1 -right-1 p-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg shadow-md transition-transform active:scale-95 cursor-pointer"
          title="Thay đổi ảnh đại diện"
          aria-label="Thay đổi ảnh đại diện"
        >
          <Edit3 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-base truncate">
            {fullName || 'Chưa nhập họ tên'}
          </h3>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
              ROLE_BADGE_MAP[role] || ROLE_BADGE_MAP.admin
            }`}
          >
            <Shield className="w-3 h-3 mr-1" />
            {roleLabel}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          @{username} • ID: {userId}
        </p>

        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className={`w-3.5 h-3.5 ${statusMeta.tone}`} />
            Trạng thái: <strong className="font-semibold text-slate-700 dark:text-slate-200">{statusMeta.label}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-blue-500" />
            Đăng nhập: {formatVietnamTimestamp(lastVisitTime)}
          </span>
          {passwordChangedAt && (
            <span className="inline-flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5 text-orange-500" />
              Đổi MK: {formatVietnamTimestamp(passwordChangedAt)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
