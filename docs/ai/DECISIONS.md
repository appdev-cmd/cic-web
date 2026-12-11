# Architecture Decisions

Tài liệu này ghi quyết định kiến trúc cấp project. Quyết định schema chi tiết vẫn thuộc `docs/system-audit/database/SCHEMA_DECISIONS.md` và không bị thay thế tại đây.

## D-001 — Một Next.js App Router fullstack project

**Decision:** Website public, CMS và backend/data layer nằm trong một Next.js App Router project deploy Vercel.  
**Reason:** Đây là mục tiêu đã chốt; giảm boundary HTTP/deployment không cần thiết.  
**Consequence:** Internal reads dùng Server Components/server functions; mutation nội bộ ưu tiên Server Actions; Route Handlers chỉ cho HTTP boundary thật.

## D-002 — Tổ chức theo domain/feature

**Decision:** Mỗi domain sở hữu public UI, CMS UI, types/schemas và server behavior; `app` chỉ compose routes/layouts.  
**Reason:** Public và CMS dùng chung nghiệp vụ mà không trở thành ba project logic tách biệt.  
**Consequence:** `features/news`, `features/products`, v.v. có presentation boundary riêng nhưng dùng cùng domain contract.

## D-003 — Server-first, client islands nhỏ

**Decision:** Server Component là mặc định; Client Component chỉ ở boundary cần state/event/browser API/heavy browser library.  
**Reason:** Giảm client bundle, tận dụng App Router và tránh SSR/hydration problem.  
**Consequence:** CKEditor, Recharts, motion widgets, canvas, drag/drop, modal/drawer là client islands dưới server parent.

## D-004 — UI/ViewModel tách raw PostgreSQL row

**Decision:** UI nhận serializable ViewModel camelCase qua feature mapper; không consume raw row/generated DB type.  
**Reason:** Giữ UI source of truth và cô lập legacy snake_case/schema/connection changes.  
**Consequence:** Mapper chịu rename, relation projection, fallback và redaction; migration DB không kéo theo redesign component.

## D-005 — Layer theo độ phức tạp, không ceremony

**Decision:** Read đơn giản dùng typed server query + mapper; service/repository chỉ khi có rule, transaction, security, compatibility hoặc nhiều nguồn.  
**Reason:** Hạn chế coupling nhưng không over-engineer.  
**Consequence:** Không bắt buộc mỗi feature có controller/service/repository/interface đầy đủ.

## D-006 — Supabase access mặc định ở server

**Decision:** Business table access dùng server-only Supabase/DB client; browser client chỉ khi use-case được duyệt.  
**Reason:** Bảo vệ credentials, centralize authorization/mapping và kiểm soát cache.  
**Consequence:** Service-role/admin client có allowlist; RLS/least privilege là defense-in-depth, không thay server permission checks.

## D-007 — PostgreSQL migration additive và versioned

**Decision:** Kế thừa 104-table baseline và schema decisions; mọi thay đổi qua versioned Supabase migration, rehearsal và validation.  
**Reason:** Bảo toàn legacy data/rollback và tránh schema sinh từ mock UI.  
**Consequence:** Không drop/rename/physical merge ban đầu; seed/field mới cần approval.

## D-008 — Auth/permission được enforce phía server

**Decision:** `/cms`, queries và mutations nhạy cảm kiểm session/effective permission/scope ở server.  
**Reason:** UI hiding không phải security control.  
**Consequence:** RBAC additive coexist với direct legacy permission đến khi parity được duyệt; action quan trọng ghi audit.

## D-009 — Public Published cache theo tag; CMS sensitive uncached

**Decision:** Public Published data dùng feature/entity cache tags; Draft/Preview/PII/permission/audit/trash/secret request-scoped hoặc uncached.  
**Reason:** Cần hiệu năng public mà không rò rỉ dữ liệu quản trị.  
**Consequence:** Publish/mutation invalidates sau commit; preview không dùng public cache.

## D-010 — Shared theo responsibility thật

**Decision:** Chỉ đưa code vào shared khi contract ổn định và thực sự xuyên domain; similarity đơn thuần không đủ.  
**Reason:** Tránh shared trở thành vùng coupling/god utilities.  
**Consequence:** Domain card/form/mapper ở feature; tokens/UI primitives/shell/visual-editing contract có thể shared.

## D-011 — Route public trở thành deep-link nhưng presentation giữ nguyên

**Decision:** App Router cấp route list/detail/metadata thật cho public modules; UI/interaction hiện tại vẫn là visual source of truth.  
**Reason:** React hiện dùng view state dưới `/`, không đáp ứng routing/SEO Next.js.  
**Consequence:** Navigation đổi cơ chế kỹ thuật nhưng không tự thay layout, spacing, animation hoặc flow; cần regression từng route/state.

## D-012 — Mock removal theo module

**Decision:** Fixture chỉ được gỡ sau khi module đạt DB/data, CMS/public, permission, relation/media/SEO/rich-text, visual và rollback parity.  
**Reason:** Tránh big-bang migration và mất nguồn so sánh UI/data.  
**Consequence:** Mock fallback có thể coexist tạm thời sau server boundary; không bulk cleanup.

## D-013 — Error và validation contract thống nhất

**Decision:** Feature schema validation ở server boundary; expected domain errors map qua taxonomy chung.  
**Reason:** Tránh mỗi module tự nghĩ validation/error shape và ngăn lộ DB/provider details.  
**Consequence:** Client validation chỉ là UX; action/handler luôn validate lại và trả safe typed result.

## D-014 — Cross-domain qua public contract/read model

**Decision:** Feature không import private repository của feature khác; aggregate/search/dashboard dùng projection contract hoặc application use-case.  
**Reason:** Tránh import vòng và god repository.  
**Consequence:** Search/dashboard không sở hữu source data; workflow mutation nhiều domain có explicit orchestrator.

## D-015 — Next foundation coexist với React/Vite baseline trong giai đoạn chuyển tiếp

**Decision:** Next.js trở thành entry/build chính; React/Vite source hiện tại được giữ nguyên làm visual/behavior baseline và có scripts/typecheck legacy riêng cho đến khi từng module migrate.  
**Reason:** Prompt 2 chưa được phép migrate module/shared UI; xóa hoặc ép toàn bộ legacy source qua Next strict/lint sẽ làm lại công việc ngoài scope và mất nguồn regression.  
**Consequence:** `tsconfig.json` strict chỉ sở hữu foundation Next; `tsconfig.legacy.json` tiếp tục kiểm tra source cũ; ESLint Next chỉ lint foundation. Scripts `dev:legacy`, `build:legacy`, `preview:legacy` giữ khả năng chạy baseline tạm thời. Boundary này được thu hẹp theo từng module và chỉ xóa sau parity gate.

## D-016 — Chưa tạo Supabase browser client hoặc health endpoint

**Decision:** Prompt 2 chỉ tạo request-aware server client và allowlisted admin factory; chưa tạo browser client/health route/temporary table.  
**Reason:** Chưa có auth realtime, direct storage hoặc browser DB use case; route health sẽ buộc chọn schema/query giả trái giới hạn foundation.  
**Consequence:** Public/CMS skeleton build không cần secret thật. Env được validate fail-fast khi server DB factory được dùng; browser client chỉ thêm khi một feature được duyệt cần nó.

## D-017 — Shared UI migrate theo implementation authority, giữ compatibility shim cho legacy

**Decision:** Các primitive CMS đã tái sử dụng thật được chuyển từ `src/cms/components/ui` sang `src/shared/ui/cms`; đường dẫn cũ chỉ re-export tạm thời. Typography/Icons/Counter/tokens tiếp tục nằm ở `src/shared` và trở thành một phần của Next foundation.  
**Reason:** Shared không được phụ thuộc CMS, nhưng Prompt 3 chưa được phép sửa hàng loạt import của các module React legacy đang làm regression baseline.  
**Consequence:** Chỉ có một implementation authority trong `src/shared`; shim cũ không chứa markup/style/logic và được xóa khi consumer legacy tương ứng migrate. Modal/drawer/dialog/business card vẫn ở module/shell sở hữu chúng.

## D-018 — Tailwind Next chỉ scan App và shared foundation đã migrate

**Decision:** Next dùng `@tailwindcss/postcss`; `globals.css` đặt Tailwind `source(none)` rồi allowlist `src/app`, `src/shared/components` và `src/shared/ui`.  
**Reason:** Giữ nguyên utility classes của React source of truth mà không kéo toàn bộ legacy module CSS/client surface vào bundle Next trước khi migrate.  
**Consequence:** Mỗi prompt migrate feature/shell phải thêm source path tương ứng có chủ đích. Legacy `src/index.css` vẫn là baseline; chỉ base styles và CMS list/table/pagination contracts cần cho shared primitives được chuyển ở Prompt 3.

## D-019 — Supabase server-first; chưa tạo browser data client

**Decision:** Request-aware Supabase server client là boundary mặc định; proxy chỉ refresh session. Admin client và direct SQL luôn server-only. Chưa tạo browser Supabase client cho đến khi có realtime/direct Storage use case được duyệt.
**Reason:** Public/CMS reads và mutations hiện xử lý được ở server; browser client lúc này chỉ mở thêm security/data-access surface không cần thiết.
**Consequence:** Publishable key có thể public nhưng browser không trực tiếp query business tables. Mọi module dùng feature-local query/action + mapper; RLS vẫn phải được thiết kế riêng trước khi cho browser access.

## D-020 — Không tự phát minh generated database contract

**Decision:** `database.types.ts` chỉ giữ generation boundary; type table toàn cục phải được generate từ authoritative linked Supabase schema, không viết tay từ mock/docs rút gọn.
**Reason:** Một global type sơ sài dễ biến thành persistence contract sai và che nullable/relation/locale thực tế.
**Consequence:** Trước generation, feature server query dùng persistence-row type nhỏ cạnh mapper. UI chỉ dùng domain/ViewModel; mapping chi tiết thực hiện theo từng module.

## D-021 — CMS authorization resolve principal ở server và fail closed

**Decision:** Mỗi request CMS resolve một `CmsPrincipal` từ Supabase Auth identity, active `cic_users` profile, active role assignments và allowed module/action. `can()` chỉ tạo capability UX; `requirePermission()` enforce sensitive server operations. Khi permission contract/provider chưa tồn tại hoặc không cấp quyền, hệ thống không giả lập quyền.

**Reason:** Live database ngày 2026-09-01 có 0 Auth users, role/assignment rỗng và thiếu `cic_role_permissions`; numeric semantics của direct legacy permissions chưa đủ bằng chứng để code foundation tự diễn giải an toàn.

**Consequence:** Guest bị chặn, active profile không tự động có module permission, handler trả đúng 401/403. Việc provision/link Auth identity và apply/approve RBAC schema/parity là dependency riêng; không seed user/role hoặc đổi schema trong auth foundation.


## D-022 — First-Party Analytics nội bộ cho Dashboard CMS, tách biệt vai trò với GA4 (2026-12-02)

**Decision:** Dashboard CMS sử dụng bộ đếm First-Party nội bộ trên 2 bảng bật RLS (`cic_page_views_hourly` và `cic_daily_visitors`) qua `POST /api/analytics/pageview` và `<PageViewTracker />`; GA4 / GTM / Meta Pixel giữ nguyên vai trò phân tích Marketing/SEO bên ngoài.  
**Reason:** Logic cũ đọc `cic_activity_logs` của admin làm biểu đồ traffic và không lọc được lượt xem theo kỳ; đồng thời First-Party tránh mù dữ liệu từ trình chặn quảng cáo. Việc tách riêng 2 bảng (hourly views theo path + daily unique visitor hash toàn site) và lọc bot/prefetch/404/rate-limit xử lý trọn vẹn 4 rủi ro số liệu ảo.  
**Consequence:** Biểu đồ `Hôm nay` hiển thị theo khung giờ VN, `7d/30d/month` theo ngày VN; không lưu PII/IP thô; retention hash khách 90 ngày. Xem chi tiết tại `docs/first-party-analytics-architecture.md`.

## D-023 — Hẹn giờ xuất bản Tin tức bằng `start_time <= NOW()` không cần cron job (2026-12-02)

**Decision:** Nâng cấp `cic_news.start_time` (`timestamptz`) thành cơ chế hẹn giờ xuất bản thật bằng điều kiện SQL `(n.start_time IS NULL OR n.start_time <= NOW())` trên mọi truy vấn public và sitemap, kết hợp helper múi giờ Việt Nam (`UTC+7`) tại `src/features/news/scheduleUtils.ts`.  
**Reason:** Tận dụng cột `start_time` có sẵn và cache `revalidate: 60`, tránh dựng thêm cron worker hoặc queue phức tạp.  
**Consequence:** Bài có `published = true` và `start_time > NOW()` ẩn hoàn toàn ngoài web/sitemap, hiện badge `Hẹn giờ` trong CMS và tự động lên trang đúng giờ hẹn.

## D-024 — Giữ nguyên Form biên tập sau Lưu/Xuất bản (`key={locale}`) (2026-12-02)

**Decision:** Toàn bộ wrapper `*Screen.tsx` của CMS chỉ truyền `key={locale}` (không đưa danh sách `updated_time` vào `key`), đồng thời từng `*Manager.tsx` đồng bộ danh sách dữ liệu bằng `useEffect` khi `router.refresh()` trả dữ liệu mới.  
**Reason:** Đưa `version` theo `updated_time` vào `key` khiến React unmount toàn bộ Manager sau mỗi lần lưu, làm mất ngữ cảnh form và đẩy biên tập viên về danh sách.  
**Consequence:** Biên tập viên luôn ở nguyên trong form sau khi Lưu nháp / Xuất bản, chỉ quay về danh sách khi tự bấm nút Quay lại / Hủy.

## D-025 — RichText CTA & Form Runtime nằm trong `src/shared/components/rich-text/` (2026-12-02)

**Decision:** Toàn bộ thành phần render nhúng RichText (`RichTextContent`, `RuntimeCtaButton`, `RuntimeEmbeddedForm`, `RuntimeCtaFormModal`, `parseRichTextEmbeds`) đặt thống nhất trong `src/shared/components/rich-text/` và được dùng chung bởi mọi trang chi tiết public lẫn modal Xem trước CMS.  
**Reason:** Giữ chặt ranh giới kiến trúc (`shared` không import `features`, kiểm bởi `npm run check:boundaries`) và đảm bảo parity 1:1 giữa Xem trước trong CMS với Website công khai.  
**Consequence:** Mọi CTA/Form chèn từ CKEditor đều render thành nút/biểu mẫu tương tác thật thay vì text tĩnh.

## D-026 — Quét nơi dùng Media xuyên hệ thống & giao diện Media tối giản (2026-12-02)

**Decision:** Tách `src/features/media/server/mediaUsageTracker.ts` để quét tham chiếu Media trên toàn bộ 10 nguồn thực thể; bỏ tính năng Tâm điểm (Focal Point), nâng cấp cắt ảnh 8 điểm kéo (`AssetCropEditor`), và loại bỏ nhãn thương hiệu `AI`/`Gemini AI` trên UI gợi ý thông tin ảnh.  
**Reason:** Tránh báo sai "Chưa dùng" cho ảnh đang hiển thị ở trang tĩnh/tin tức và giúp giao diện quản trị gọn gàng, thực dụng cho biên tập viên.  
**Consequence:** Tab `3. Nơi sử dụng` hiển thị đúng số vị trí và liên kết trực tiếp tới trang/bài viết đang nhúng ảnh.

## D-027 — Chuẩn Light Mode CMS (Cấm màu đen) & 1 hệ thống Toast duy nhất (2026-12-02)

**Decision:** Cấm dùng nền đen/xám đậm (`bg-black`, `bg-slate-900`, `bg-slate-800`, ...) cho nút bấm, badge, filter pill, tooltip và toast ở Light Mode; bắt buộc dùng duy nhất `useCmsToast()` gắn toàn cục tại `src/app/cms/layout.tsx`.  
**Reason:** Khắc phục tình trạng 2 toast đè nhau khi lưu/xuất bản và đồng nhất nhận diện thương hiệu cam CIC trên toàn CMS.  
**Consequence:** Mọi thông báo thao tác hiển thị thống nhất 1 kiểu, không chồng chéo.

## D-028 — Hợp nhất Cấu hình Hệ thống (Global + Song ngữ) & Gỡ bỏ `cic_config_enjicad` (2026-12-03)

**Decision:** Gỡ bỏ hoàn toàn scope `site_enjicad` khỏi CMS và xóa bảng legacy `cic_web.cic_config_enjicad` (0 FK, 0 consumer public). Hợp nhất màn hình `/cms/settings` thành 1 website CIC duy nhất phân tách rõ 23 khóa dùng chung toàn site (`bilingual: false`, sửa 1 lần tự đồng bộ `value` và `value_en`) và 8 khóa song ngữ (`bilingual: true`, hiển thị cặp ô VI / EN ngay cạnh nhau), đồng thời tách nhỏ UI thành các component SRP (`settingsGroups.ts`, `SettingFieldControl.tsx`, `SettingFieldCard.tsx`, `SettingsEditorTab.tsx`, `SettingsTableView.tsx`, `OverviewTab.tsx`, `SystemConfiguration.tsx`).  
**Reason:** Tránh cấu hình "chết" EnjiCAD gây rối và chấm dứt việc quản trị viên phải nhập lặp lại 23 thông số giống nhau (Logo, GA4, Hotline, Mạng xã hội...) dẫn đến lệch giữa bản VI và bản EN.  
**Consequence:** Toàn bộ DB live còn 66 bảng (100% RLS); public site (`fetchBothPublicSystemSettings`) luôn lấy giá trị nhất quán cho cả VI và EN mà không làm mất mã GA4/GTM hay logo ở bản EN.

## D-029 — Public Grounded AI Chatbot thuần Node.js/TypeScript (Hybrid Context Injection + 3-Layer Guardrails + Adapter `ChatbotEngine`) (2026-12-11)

**Decision:** Triển khai Public Chatbot trực tiếp trong Next.js App Router (`src/features/chatbot/`, `POST /api/chat`, `ChatbotWidget.tsx`) theo mô hình Hybrid Context Injection (1 lượt truy vấn DB + 1 lượt gọi LLM), tái sử dụng `GeminiLlmProvider` / `QwenLlmProvider` hiện có, kèm adapter `ChatbotEngine` (`grounded_llm` | `external_api` | `rule_fallback`) và 3 lớp khóa độc lập model (Pre-check + Closed-World prompt, Gemini `responseSchema` + Zod citation verify, Brand guardrail với whitelist `cic_manufactories` & ENV `CHATBOT_COMPETITOR_BLACKLIST`).  
**Reason:** Với quy mô 287 sản phẩm, 83 hãng, 8 dịch vụ và 11 dự án, Hybrid Context Injection đạt latency thấp (~1.5–3s), tránh timeout Vercel và dễ chuyển đổi sang model/API AI riêng về sau qua `CHATBOT_ENGINE`. Tách `CHATBOT_GEMINI_API_KEY` khỏi CMS `GEMINI_API_KEY` bảo vệ quota biên tập viên CMS; loại trừ `cic_news` khỏi retriever tránh nhiễu thông số cũ.  
**Consequence:** UI `ChatbotWidget` và `/api/chat` (Same-Origin 403, 16KB 413, Rate-limit 429, Strict EN) giữ nguyên khi đổi LLM hoặc cắm API AI riêng. Ghi chú tái cấu trúc: nếu xuất hiện feature thứ 3 ngoài `ai-operator` và `chatbot` cùng dùng LLM REST provider, tách `GeminiLlmProvider`/`QwenLlmProvider` về `src/server/ai/`. Xem chi tiết tại `docs/ai/PUBLIC_CHATBOT_ARCHITECTURE.md`.

---

## D-030 — Flipbook PDF nội bộ Canvas2D Diagonal Curved Page-Curl 60fps + Serialized Canvas Cache thay thế `page-flip` (2026-12-11)

**Decision:** Gỡ bỏ hoàn toàn thư viện `page-flip`, thay thế bằng module Flipbook tự chủ trong `src/web/features/flipbook/` (`usePdfFlipbookDocument.ts` với hàng đợi render tuần tự ưu tiên trang hiển thị + bộ nhớ đệm LRU tối đa 16 offscreen `<canvas>`, `FlipbookPageSurface.tsx`, `flipbookCurlRenderer.ts` + `FlipbookCurlOverlay.tsx` dựng hiệu ứng uốn cong góc giấy chéo 60fps trong `620ms` rAF có kiểm soát trên `<canvas>`, `FlipbookBookStage.tsx` cắt gọn 100% trong khung trang, và tự động `1 trang` cho PDF khổ ngang / `2 trang` cho PDF khổ dọc kèm nút chuyển nhanh trên toolbar).  
**Reason:** Thư viện `page-flip` chạy vòng lặp `requestAnimationFrame` 60fps liên tục cả khi đứng yên, liên tục ghi lại CSS trên toàn bộ 40–59 trang, gây giật khung hình khi kết hợp `canvas.toBlob()`, và nuốt cú click đầu tiên do trạng thái `fold_corner`; còn CSS `rotateY(-180deg)` dễ tràn mảng trắng hoặc cứng gáy. Canvas2D Page-Curl cho đường gấp chéo mềm như sách/tạp chí thật, chạy `0%` CPU khi đứng yên và giữ nguyên phản hồi ngay cú click đầu tiên.  
**Consequence:** Lật trang cong góc chéo mượt `60fps` ngay cú click/phím đầu tiên (`0%` nuốt click, `0%` `toBlob`, `0px` tràn trắng), `0%` CPU lúc nhàn rỗi, không phụ thuộc gói ngoài thiếu TypeScript definitions và giữ nguyên hợp đồng dữ liệu `FlipbookDocumentModel` + `cic_media`/`cic_ctas`.
