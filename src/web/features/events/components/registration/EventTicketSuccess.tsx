import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle, Check } from 'lucide-react';
import type { EventItem, EventRegistration } from '@shared/types';
import { useI18n } from '@/shared/i18n';

interface EventTicketSuccessProps {
  event: EventItem;
  registrationResult: EventRegistration;
  onBack: () => void;
}

export const EventTicketSuccess: React.FC<EventTicketSuccessProps> = ({
  event,
  registrationResult,
  onBack,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const ticketRef = String(registrationResult.requestId || event.id || '')
    .replace(/^event:/, '')
    .trim();
  const ticketCode = ticketRef ? `CIC-EVT-${ticketRef}` : 'CIC-EVT';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-8 text-center py-4 max-w-2xl mx-auto"
    >
      <div className="w-16 h-16 bg-orange-50 border border-orange-200 flex items-center justify-center mx-auto">
        <CheckCircle className="text-orange-600" size={36} />
      </div>

      <div className="space-y-2">
        <h3 className="text-2xl font-bold uppercase text-slate-950">
          {isEn ? 'Registration Successful!' : 'Đăng ký tham dự thành công!'}
        </h3>
        <p className="text-slate-600 text-sm max-w-md mx-auto leading-relaxed">
          {isEn ? (
            <>Thank you, <strong className="text-slate-900">{registrationResult.fullName}</strong>. Your registration has been recorded in the CIC Tech system.</>
          ) : (
            <>Cảm ơn quý khách <strong className="text-slate-900">{registrationResult.fullName}</strong>. Thông tin đăng ký của bạn đã được ghi nhận thành công trên hệ thống CIC Tech.</>
          )}
        </p>
      </div>

      <div className="bg-orange-50/50 border border-orange-200 p-4 text-left space-y-2">
        <div className="flex items-center gap-2 text-orange-900 font-bold text-xs uppercase">
          <Check size={16} className="bg-orange-600 text-white rounded-full p-0.5" />
          <span>{isEn ? 'Confirmation email queued' : 'Email xác nhận đã được gửi'}</span>
        </div>
        <p className="text-slate-600 text-xs leading-relaxed">
          {isEn ? (
            <>The organizers have sent registration confirmation details for the event to email: <strong className="text-slate-900">{registrationResult.email}</strong>.</>
          ) : (
            <>Ban tổ chức đã gửi email xác nhận thông tin tham dự sự kiện tới địa chỉ: <strong className="text-slate-900">{registrationResult.email}</strong>.</>
          )}
        </p>
      </div>

      <div className="bg-slate-50 border border-slate-200 p-6 text-left space-y-4 font-sans">
        <h4 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
          {isEn ? 'Registration Reference' : 'Thông tin đăng ký'}
        </h4>
        <div className="grid grid-cols-2 gap-y-2 text-xs">
          <span className="text-slate-500">{isEn ? 'Reference ID:' : 'Mã đăng ký:'}</span>
          <strong className="text-slate-900 text-right font-semibold">
            {ticketCode}
          </strong>

          <span className="text-slate-500">{isEn ? 'Full Name:' : 'Họ tên:'}</span>
          <span className="text-slate-800 text-right font-bold">{registrationResult.fullName}</span>

          <span className="text-slate-500">{isEn ? 'Company:' : 'Đơn vị:'}</span>
          <span className="text-slate-800 text-right font-medium truncate">{registrationResult.company}</span>

          <span className="text-slate-500">{isEn ? 'Quantity:' : 'Số lượng:'}</span>
          <span className="text-slate-800 text-right font-bold">
            {registrationResult.attendeesCount} {isEn ? (registrationResult.attendeesCount === 1 ? 'ticket' : 'tickets') : 'vé'}
          </span>

          <span className="text-slate-500">{isEn ? 'Date & Time:' : 'Thời gian:'}</span>
          <span className="text-slate-800 text-right font-medium">{event.date}</span>
        </div>
      </div>

      <div className="pt-2 flex justify-center">
        <button
          onClick={onBack}
          className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 text-xs font-black uppercase tracking-widest rounded-[8px] transition-all cursor-pointer"
        >
          {isEn ? 'Back to Events' : 'Quay lại trang sự kiện'}
        </button>
      </div>
    </motion.div>
  );
};
