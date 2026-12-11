# Lộ trình 4 đợt Rà soát & Khắc phục Chức năng Chưa Hoạt động / Dữ liệu Fix Cứng

Tài liệu theo dõi xuyên suốt quá trình dọn dẹp codebase sau rà soát toàn diện Public Web, API, CMS Admin và Server Actions. Mỗi đợt phải pass đủ 3 cổng kiểm tra tĩnh (`npm run typecheck`, `npm run lint -- --max-warnings=0`, `node scripts/check-foundation-boundaries.mjs`) + kiểm thử live VI/EN & DB roundtrip trước khi chuyển sang đợt tiếp theo.

---

## Đợt 1 — Lỗi mất dữ liệu & Chức năng gãy ở luồng lõi (Ưu tiên cao nhất) ✅ Hoàn tất 2026-12-11
- [x] **1.1 Lưu Slider Gallery sản phẩm (`gallery`) vào `cic_products_images`** + bảo toàn `tawk_to`, `teamview`, `landing_page` khi lưu sản phẩm + khóa `manualAlias` không tự ghi đè slug sản phẩm cũ ([productInput.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/features/products/schemas/productInput.ts), [productPayloadMapper.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/cms/modules/products/productPayloadMapper.ts), [repository.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/features/products/server/repository.ts), [useProductForm.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/cms/modules/products/components/form/useProductForm.ts)).
- [x] **1.2 Sửa lỗi đụng ID khi duyệt bài chờ (`pending`) trên Dashboard CMS** — truyền tường minh `contentType: 'product' | 'news' | 'static_page'` vào `updateDashboardItemStatusAction` ([actions.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/features/dashboard/server/actions.ts), [CmsRightDrawer.tsx](file:///d:/Workspace/CIC/old_page/cic-web/src/cms/components/CmsRightDrawer.tsx), [CmsDashboard.tsx](file:///d:/Workspace/CIC/old_page/cic-web/src/cms/components/CmsDashboard.tsx)).
- [x] **1.3 Sửa `[object Object]` trong email Admin & đồng bộ Hotline `cic_config` + Song ngữ VI/EN cho Email khách hàng** + mở rộng `cic_contact.parts_email` sang `text` và giới hạn `255` ký tự các cột `varchar(255)` ([notificationTemplates.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/lib/email/notificationTemplates.ts), [contact/server/actions.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/features/contact/server/actions.ts), [events/server/actions.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/features/events/server/actions.ts), [EventRegistrationView.tsx](file:///d:/Workspace/CIC/old_page/cic-web/src/web/features/events/components/registration/EventRegistrationView.tsx)).
- [x] **1.4 Sửa mục Giải thưởng trang Giới thiệu đọc đúng CMS (`awardsConfig.items`)** thay vì trả `homeAwards` tĩnh ([AboutView.tsx](file:///d:/Workspace/CIC/old_page/cic-web/src/web/components/AboutView.tsx)).
- [x] **1.5 Nối link Sản phẩm / Dịch vụ liên quan & Hotline động ở trang Chi tiết Dự án** ([projects/server/queries.ts](file:///d:/Workspace/CIC/old_page/cic-web/src/features/projects/server/queries.ts), [ProjectDetailRuntimeView.tsx](file:///d:/Workspace/CIC/old_page/cic-web/src/web/features/projects/ProjectDetailRuntimeView.tsx)).

---

## Đợt 2 — Đồng bộ `cic_config`, Menu, CTA, Tin tức & Sự kiện ngoài Web
- [ ] **2.1 Đưa 5 khóa `cic_config` còn thiếu lên Public Web & đồng bộ Hotline Trang chủ**: `og_image`, `google_ads_id` (`layout.tsx`), `tax_id`, `tel2`, `teamview` (`Footer.tsx`, bỏ trùng `id="contact"`), `ThankYouView.tsx`, `HomeContactSection.tsx` (dùng `usePublicSettings()` & `contactCta?.formId`), tránh `tel === ''` làm mất fallback hotline (`WebsiteShell.tsx`).
- [ ] **2.2 Áp dụng `open_in_new_tab` (`_blank`) cho Menu CMS** (`menu/server/queries.ts`, `Header.tsx`, `Footer.tsx`).
- [ ] **2.3 Sửa nhận diện danh mục Tin tức (Quan hệ cổ đông & Bộ lọc phụ) theo alias DB thật** (helper chuẩn hóa nhóm danh mục duy nhất cho `NewsShareholderPdfSection.tsx`, `NewsArticleMain.tsx`, `NewsFilterBar.tsx`).
- [ ] **2.4 Single Source of Truth cho CTA `scroll_to_section` & làm rõ CTA `send_email`** (`src/shared/sectionAnchors.ts`, `CtaActionConfigCard.tsx`, gắn ID thật lên các section Web, `RuntimeCtaButton.tsx`).
- [ ] **2.5 Hoàn thiện Sự kiện**: nút sự kiện đã diễn ra trên Home (`HomeEventsSection.tsx`), bỏ mã vé random & SVG QR giả trong `EventTicketSuccess.tsx` (dùng `requestId` thật), nối `newsRelated`/`eventRelated`/`productsRelated` theo từng sự kiện qua props (bỏ biến global `setRuntimeEventsData` ở `EventsRuntimeView.tsx`).

---

## Đợt 3 — Chuẩn hóa Song ngữ EN (`/en/*`) & Thiết bị vs Phần mềm
- [ ] **3.1 Phân biệt Thiết bị (`isEquipmentProduct`) theo `typeId`/VI+EN dùng chung 1 chỗ** & bỏ 4 phiên bản tải giả `v2026.1...` trong `ProductActionModal.tsx` (`ProductDetailView.tsx`, `ProductActionModal.tsx`).
- [ ] **3.2 Sửa Mobile Header Drawer trên `/en/*`** dùng chung `viewFromSegment(link.href)` như Desktop & dịch `aria-label` (`Header.tsx`).
- [ ] **3.3 Sửa Trang Pháp lý EN (`/en/privacy`, `/en/terms`, `/en/[slug]`)**: breadcrumb & nút quay lại về `/en`, nhãn metadata EN, định dạng ngày `en-US`, năm động (`PublicLegalPageView.tsx`).
- [ ] **3.4 Dọn nhãn tiếng Việt còn sót trên `/en/*`**: query tên danh mục EN trang chủ (`homeResolver.ts`), `HomeProjectsSection.tsx`, `ProductCard.tsx`, `EventRegistrationView.tsx`, `NewsShareholderPdfSection.tsx`, đồng bộ `ConsultationModal.tsx` khi đổi ngôn ngữ, cập nhật địa chỉ fallback Hà Nội về `235 Nguyễn Trãi` (`publicWebsiteConfiguration.ts`).

---

## Đợt 4 — Hoàn thiện CMS UX & Dọn sạch code cũ không dùng
- [ ] **4.1 Tab Thống kê Form Builder (`FormAnalyticsTab.tsx` / `forms/server/queries.ts`)**: bỏ số `0 / 0%` giả (`impressions`, `conversionRate`), hiển thị số liệu thật từ DB (tổng lượt gửi, 7/30 ngày, lần gửi gần nhất, vị trí nhúng thực tế).
- [ ] **4.2 CMS RBAC & Hygiene**: lọc `STATIC_NAVIGATION_COMMANDS` trong `Ctrl+K` (`CmsCommandPalette.tsx`) theo `allowedModules`; bỏ fallback chuỗi cũ `'role_editor'`/`'agency_hn'` trong `CicUserFormModal.tsx`; xử lý nested prefix `/cms/products/*`, `/cms/services/*` & bỏ route ma `/cms/translation-strings`.
- [ ] **4.3 Dọn file legacy & drawer chết (kiểm tra 0 reference trước khi xóa)**: `ProjectsView.tsx`, `NewsView.tsx`, `PrivacyPolicyView.tsx`, `TermsOfUseView.tsx`, `LegalArticleLayout.tsx`, `NewsConsultationForm.tsx`, `ColumnSettingModal.tsx`, `ProductActivityDrawer.tsx`, modal chết trong `HomeProjectsSection.tsx`, drawer chết trong `ServicesManager`/`NewsManager`.

---

## Ghi nhận giữ nguyên theo thiết kế hiện tại
- Sơ đồ tổ chức SVG (`AboutStructureTab.tsx`) và danh sách đối tác Bản đồ (`CountryPartnerNetwork.tsx`): giữ nguyên trừ khi phát sinh yêu cầu thiết kế UI CMS quản trị động toàn phần.
- 2 nút Hero chính cố định trang chủ (`HomeHeroSection.tsx`): giữ nguyên trừ khi Marketing yêu cầu cấu hình CTA riêng cho từng slide.
