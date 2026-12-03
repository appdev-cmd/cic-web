import React from 'react';
import { AlertCircle, Building, Lock, Mail, MapPin, Phone, User } from 'lucide-react';
import type { SelfAccountAgency } from '@/features/users/schemas/selfAccount';

export interface AccountProfileFormValues {
  fullName: string;
  phone: string;
  address: string;
  summary: string;
}

interface AccountProfileFieldsProps {
  username: string;
  email: string;
  agencies: SelfAccountAgency[];
  values: AccountProfileFormValues;
  errors: Partial<Record<keyof AccountProfileFormValues, string>>;
  disabled?: boolean;
  onChange: <K extends keyof AccountProfileFormValues>(field: K, value: AccountProfileFormValues[K]) => void;
}

export const AccountProfileFields: React.FC<AccountProfileFieldsProps> = ({
  username,
  email,
  agencies,
  values,
  errors,
  disabled = false,
  onChange,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Full Name */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Họ và tên <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={values.fullName}
            disabled={disabled}
            onChange={(e) => onChange('fullName', e.target.value)}
            className={`w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border rounded-xl outline-none transition-all text-slate-900 dark:text-white disabled:opacity-60 ${
              errors.fullName
                ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
                : 'border-slate-300 dark:border-slate-700 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10'
            }`}
            placeholder="Nguyễn Văn A"
          />
        </div>
        {errors.fullName && (
          <p className="mt-1 text-[11px] text-red-600 dark:text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3 shrink-0" />
            <span>{errors.fullName}</span>
          </p>
        )}
      </div>

      {/* Username (Read-only) */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Tên đăng nhập (Username)
        </label>
        <div className="relative">
          <input
            type="text"
            value={username}
            disabled
            className="w-full pl-3 pr-8 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 dark:text-slate-400 cursor-not-allowed font-mono"
          />
          <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
        </div>
      </div>

      {/* Email (Read-only — synced with Supabase Auth identity) */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Email đăng nhập
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="email"
            value={email}
            disabled
            className="w-full pl-9 pr-8 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 dark:text-slate-400 cursor-not-allowed"
          />
          <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
        </div>
        <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
          Liên hệ Quản trị viên để thay đổi email định danh.
        </p>
      </div>

      {/* Phone */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Số điện thoại liên hệ
        </label>
        <div className="relative">
          <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={values.phone}
            disabled={disabled}
            onChange={(e) => onChange('phone', e.target.value)}
            className={`w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border rounded-xl outline-none transition-all text-slate-900 dark:text-white disabled:opacity-60 ${
              errors.phone
                ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
                : 'border-slate-300 dark:border-slate-700 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10'
            }`}
            placeholder="024 3976 1381"
          />
        </div>
        {errors.phone && (
          <p className="mt-1 text-[11px] text-red-600 dark:text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3 shrink-0" />
            <span>{errors.phone}</span>
          </p>
        )}
      </div>

      {/* Assigned Agencies / Branches (Read-only from cic_branches) */}
      <div className="sm:col-span-2">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Đơn vị / Chi nhánh công tác
        </label>
        <div className="min-h-9 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
          <Building className="w-4 h-4 text-slate-400 shrink-0" />
          {agencies.length > 0 ? (
            agencies.map((agency) => (
              <span
                key={agency.id}
                className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70"
              >
                {agency.name}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Chưa phân công đơn vị cụ thể (Quản trị toàn hệ thống)
            </span>
          )}
        </div>
      </div>

      {/* Address */}
      <div className="sm:col-span-2">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Địa chỉ làm việc
        </label>
        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={values.address}
            disabled={disabled}
            onChange={(e) => onChange('address', e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 text-slate-900 dark:text-white disabled:opacity-60"
            placeholder="Ví dụ: Số 37 Lê Đại Hành, Hai Bà Trưng, Hà Nội"
          />
        </div>
      </div>

      {/* Summary / Bio */}
      <div className="sm:col-span-2">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Ghi chú / Giới thiệu nhiệm vụ
        </label>
        <textarea
          rows={3}
          value={values.summary}
          disabled={disabled}
          onChange={(e) => onChange('summary', e.target.value)}
          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 text-slate-900 dark:text-white disabled:opacity-60"
          placeholder="Ghi chú ngắn về chuyên môn, nhiệm vụ phụ trách..."
        />
      </div>
    </div>
  );
};
