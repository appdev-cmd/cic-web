# Hiến Pháp & Bộ Quy Tắc Dự Án `cic-web`

Tài liệu này là **điểm vào chính (index)** cho toàn bộ quy chuẩn kỹ thuật, kiến trúc, bảo mật và quy trình làm việc của `cic-web`. Mọi AI Agent và lập trình viên **bắt buộc tuân thủ tuyệt đối**.

> **Lưu ý về file root `AGENTS.md`:** File [AGENTS.md](../AGENTS.md) chứa khối `<!-- BEGIN:nextjs-agent-rules -->` do `next dev` tự động ghi/duy trì. Không xóa khối đó để tránh làm bẩn git diff; luôn đọc hướng dẫn Next.js 16 tại `node_modules/next/dist/docs/` khi cần.

---

## 0. NGUYÊN TẮC TỐI THƯỢNG: CẤM CHẮP VÁ, CODE CLEAN & CẤM MEGA COMPONENT (ÁP DỤNG CẢ CHO AI)

- **TUYỆT ĐỐI KHÔNG chắp vá đối phó** ở bất kỳ quy mô thay đổi nào — **áp dụng bắt buộc cho cả AI Agent và lập trình viên**, dù là sửa bug nhỏ, thêm tính năng mới hay **refactor lớn toàn hệ thống**.
- **Code clean, đúng Best Practice & CẤM Mega Component:** mỗi file/component phải đơn nhiệm, gọn rõ (`<= 450` dòng, khuyến nghị `< 300` dòng). Nếu cần thêm chức năng vào file lớn trong `.agents/governance-baseline.json`, bắt buộc tách sub-component/helper riêng thay vì nhồi thêm vào file cũ.
- Luôn xử lý tận gốc (root cause) ở đúng tầng kiến trúc (`domain` / `shared` / `server` / `cms` / `web`).
- **Cấm:** để song song 2 luồng cũ/mới chồng chéo (shim/adapter tạm bợ), hardcode mock data thay luồng DB thật, ép `as any` / `@ts-ignore` / `eslint-disable`, bọc `try/catch` rỗng nuốt lỗi, hoặc dùng `setTimeout` đoán thời gian để né hydration/race condition.
- Khi refactor lớn: bắt buộc đi trọn vẹn end-to-end theo [workflows/refactor-safely.md](./workflows/refactor-safely.md) và **dọn sạch dead code/file cũ ngay trong cùng đợt**.

---

## 1. Mục Lục Rules (Bắt Buộc Đọc Trước Khi Code)

| Rule | Nội dung |
| :--- | :--- |
| [01-project.md](./rules/01-project.md) | Định danh CIC, stack Next.js 16 / React 19 / Tailwind v4 / PG + Supabase, song ngữ VI/EN, nhận diện thương hiệu |
| [02-architecture.md](./rules/02-architecture.md) | Kiến trúc phân tầng, ranh giới import bất biến, Single Source of Truth, `1 row = 1 entity`, **nguyên tắc cấm chắp vá** |
| [03-code-style.md](./rules/03-code-style.md) | Giới hạn file ratchet `<= 450` dòng (`.agents/governance-baseline.json`), CMS Light Mode cấm màu đen, single `useCmsToast()`, i18n/URL/SEO/B2B style |
| [04-do-and-dont.md](./rules/04-do-and-dont.md) | Bảng **Tuyệt đối không bao giờ** & **Luôn luôn thực hiện** |
| [05-security-and-cms.md](./rules/05-security-and-cms.md) | Zero-Trust API/Server Action guards, `actorId` từ session, Zod validation, atomic updates, `CmsDependencyModal`, XSS & secret hygiene |

## 2. Mục Lục Workflows (Quy Trình Chuẩn)

| Workflow | Khi nào áp dụng |
| :--- | :--- |
| [before-commit.md](./workflows/before-commit.md) | Trước mọi commit/push: `npm run ci:gate`, test live trình duyệt VI/EN, Git workflow |
| [add-field.md](./workflows/add-field.md) | Khi thêm/sửa trường dữ liệu: đồng bộ SQL → domain/Zod → server → CMS → Public Web → cache |
| [refactor-safely.md](./workflows/refactor-safely.md) | Khi tách Mega Component, đổi kiến trúc hoặc refactor lớn (không chắp vá, không để nợ cũ/mới) |

---

## 3. Quy Tắc Vận Hành Riêng Của `cic-web`

### A. Tự Động Khởi Động Server Local
Mỗi khi mở phiên làm việc mới (hoặc sau khi server bị restart):
1. Gọi `manage_task` với `Action: "list"` để kiểm tra tác vụ chạy ngầm hiện tại.
2. Nếu **chưa có** tác vụ `npm run dev` (hoặc `vite`) đang chạy: tự động chạy `npm run dev` ở thư mục gốc dự án với `WaitMsBeforeAsync: 500` và `IsDaemon: true`.
3. Nếu **đã có** server đang chạy: **tuyệt đối không** khởi chạy trùng cổng `3000`; thông báo ngắn gọn kèm link http://localhost:3000.

### B. Tự Động Kích Hoạt `caveman` Theo Model AI
1. **Model thuộc dòng Claude** (ví dụ: Claude Sonnet, Claude Opus...): tự động kích hoạt kỹ năng `caveman` ở chế độ `full` để tối ưu token đầu ra.
2. **Model thuộc dòng Gemini** (ví dụ: Gemini Flash, Gemini Pro...): giao tiếp ở **chế độ bình thường (normal mode)**, không dùng caveman trừ khi người dùng yêu cầu rõ ràng.

### C. Quy Trình Làm Việc Với Git (Bắt Buộc)
Luôn tuân thủ thứ tự **`pull → code → commit → pull → push`**:
```powershell
git pull origin main
# ... viết code, test & vượt npm run ci:gate ...
git add <files>
git commit -m "type(scope): concise English description"
git pull origin main
git push origin HEAD:main
git push appdev HEAD:main
```
*(Nếu không có conflict sau lần pull thứ 2 mới push; nếu remote `appdev` tồn tại thì đồng bộ cả hai.)*

### D. Giao Diện CMS — Cấm Màu Đen Light Mode & Một Toast Duy Nhất
- **Cấm nền đen/xám đậm ở Light Mode** (`bg-black`, `bg-slate-950`, `bg-slate-900`, `bg-slate-800`, `bg-gray-900`, `bg-zinc-900`, `bg-neutral-900`) cho nút bấm, badge, filter pill đang chọn, tooltip và thông báo. Dùng cam CIC (`bg-orange-600`), trắng viền xám (`border-slate-200 bg-white`), đỏ (`bg-red-600`) hoặc màu ngữ nghĩa. `dark:*` chỉ dùng cho Dark Mode.
- **Bắt buộc dùng `useCmsToast()`** từ `src/cms/context/CmsToastContext.tsx`. **Cấm** state `toastMessage` cục bộ và thẻ toast `fixed bottom-6 right-6` tự chế; khi Form gọi callback `onSave` từ Manager chỉ **1 nơi** bắn toast.

---

## 4. Automated Gate (`Governance as Code`)

Trước khi báo hoàn thành hay push code, bắt buộc vượt qua toàn bộ lệnh:
```powershell
npm run ci:gate
```
Lệnh này chạy tuần tự:
1. `npm run check:repository-security`
2. `npm run check:boundaries`
3. `npm run check:governance` (kiểm tra file rules/workflows, ratchet `<= 450` dòng qua [governance-baseline.json](./governance-baseline.json), Zero-Trust guard 100% route `src/app/api/cms/**`, client/server runtime boundary trên `src/cms/**` & `src/web/**`, cấm `alert`/`confirm`/`prompt`, cấm `toastMessage` cục bộ)
4. `npm run typecheck`
5. `npm run lint` (`--max-warnings=0`)

Với thay đổi UI hoặc luồng lưu dữ liệu: bắt buộc kiểm tra live trên trình duyệt (VI & EN, Desktop & Mobile khi cần), đảm bảo 0 lỗi console, 0 lỗi hydration, 0 lỗi HTTP `>= 500`.
