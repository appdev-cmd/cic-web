# Rule 03 – Quy Ước Code, Kích Thước File & Giao Diện CMS/Web

## 1. Code Clean, Best Practice, Giới Hạn File & Cấm Mega Component (Ratchet Rule)
- **Code clean & đúng Best Practice (áp dụng bắt buộc cho cả AI Agent):** Đặt tên rõ nghĩa, tránh lặp logic, giữ hàm ngắn đơn nhiệm, validate bằng Zod, xử lý đầy đủ loading/empty/error state.
- **Cấm Mega Component — giới hạn cứng `<= 450` dòng** cho mọi file `.ts` / `.tsx` **mới** trong `src/**` (mục tiêu khuyến nghị `< 300` dòng).
- Các file legacy đã vượt `450` dòng trước ngày `2026-12-22` được ghi nhận trong `.agents/governance-baseline.json`: **tuyệt đối không được làm phình thêm số dòng** vượt baseline. Khi cần mở rộng tính năng ở file legacy lớn, hãy tách helper/sub-component/modal/section đơn nhiệm ra file riêng và giảm dần số dòng (xóa khỏi baseline khi `<= 450`).
- **Cấm gộp dòng (Single-line Cramming)** bằng dấu `;` hoặc chuỗi JSX dài trên 1 dòng để lách luật đếm dòng.
- **Đơn nhiệm rõ ràng:** Tách riêng `domain/` (logic thuần, Zod, helper), `server/` (queries/repository/actions), component hiển thị chính, modal/drawer phụ và sub-section.

## 2. Giao Diện CMS — Cấm Màu Đen Light Mode & Đồng Bộ Toast
1. **Cấm màu đen / xám đậm ở chế độ sáng (Light Mode):**
   - Không dùng `bg-black`, `bg-slate-950`, `bg-slate-900`, `bg-slate-800`, `bg-gray-900`, `bg-zinc-900`, `bg-neutral-900` làm nền mặc định của **nút bấm (`<button>` / CTA)**, **thông báo (toast / alert)**, **filter pill đang chọn**, **badge trạng thái**, hay **tooltip**.
   - Quy chuẩn thay thế:
     - **Primary:** Cam thương hiệu CIC (`bg-orange-600 hover:bg-orange-700 text-white` hoặc `CmsButton variant="primary"`).
     - **Secondary / Lưu nháp / Đóng:** Nền trắng viền xám nhạt (`border border-slate-200 bg-white text-slate-700 hover:bg-slate-50` hoặc `CmsButton variant="secondary"`).
     - **Danger / Xóa:** Đỏ (`bg-red-600 text-white` hoặc `CmsButton variant="danger"`).
     - **Badge / Filter pill active:** Cam (`bg-orange-600 text-white` hoặc `bg-orange-50 text-orange-700 border-orange-200`) hoặc màu ngữ nghĩa (`emerald` / `amber` / `rose` / `blue`).
   - Tiền tố `dark:bg-slate-800` / `dark:bg-slate-900` chỉ dùng cho Dark Mode.
2. **Đồng bộ 1 hệ thống Toast duy nhất toàn CMS:**
   - Bắt buộc dùng `useCmsToast()` từ `src/cms/context/CmsToastContext.tsx`.
   - Cấm tự tạo state `toastMessage` hay thẻ `<div className="fixed bottom-6 right-6 ...">` cục bộ (bị chặn tự động bởi `check:governance`).
   - Khi Form gọi callback `onSave` từ Manager: **chỉ 1 nơi** bắn toast, không bắn trùng.

## 3. Public Web, TypeScript, i18n & SEO
- **Song ngữ VI/EN đầy đủ:** Mọi text UI chung, CTA, label form, error message và empty state đều phải hỗ trợ cả `vi` và `en`.
- **URL & bộ lọc:** Danh mục/lọc/tìm kiếm/phân trang trên trang danh sách public đồng bộ 2 chiều với URL query params (`urlFilterSync`, `useUrlFilterSync`). Các hành động tạo/đăng ký/tư vấn độc lập nên có URL riêng (`<Link>` thật, không chỉ đổi state nội bộ).
- **SEO & Metadata:** Mọi trang public xuất `metadata` / `generateMetadata` (canonical, alternates `vi`/`en`, OG/Twitter); trang form giao dịch/thank-you/preview đặt `noIndex: true`.
- **Style & Copy B2B tinh gọn:** Không lạm dụng kiểu "AI sến" (viền trái dày `border-l-4` trên card bo góc lớn, gradient lòe loẹt, eyebrow + icon thừa, nút IN HOA gắt lệch tông Header). Giữ đồng bộ với ngôn ngữ thiết kế CIC.
- **TypeScript & Validation:** Không thêm `any` bừa bãi; validate toàn bộ dữ liệu nhập/lưu bằng Zod ở tầng server.
