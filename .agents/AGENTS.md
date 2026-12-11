# Quy tắc tự động khởi động Server Local

## Quy trình kiểm tra và khởi chạy
Mỗi khi khởi động một phiên làm việc mới với người dùng (ở lượt phản hồi đầu tiên hoặc sau khi hệ thống ghi nhận server bị restart):

1. **Kiểm tra tác vụ đang chạy:** 
   Sử dụng tool `manage_task` với hành động `list` để kiểm tra danh sách các tác vụ chạy ngầm hiện tại.

2. **Khởi chạy Server:**
   - Nếu **CHƯA CÓ** tác vụ nào đang chạy lệnh `npm run dev` (hoặc `vite`), hãy tự động khởi chạy lệnh `npm run dev` tại thư mục gốc của dự án bằng tool `run_command`.
   - Thiết lập `WaitMsBeforeAsync` ở mức hợp lý (ví dụ: `500` ms) để lệnh được đẩy vào chạy ngầm (background task).

3. **Tránh khởi chạy trùng lặp:**
   - Nếu **ĐÃ CÓ** tác vụ chạy server đang hoạt động, tuyệt đối **KHÔNG** chạy thêm lệnh khởi động để tránh xung đột tài nguyên và cổng kết nối (port).
   - Thông báo ngắn gọn cho người dùng biết trạng thái của server kèm theo link truy cập (ví dụ: http://localhost:3000).

# Quy tắc tự động kích hoạt Caveman theo Model AI

## Kiểm tra và chuyển đổi chế độ hội thoại
Khi bạn (AI Agent) nhận được yêu cầu từ người dùng, hãy tự động thực hiện các quy tắc sau:

1. **Khi model hoạt động là Claude:**
   - Nếu model hiện tại thuộc dòng **Claude** (ví dụ: Claude 3.5 Sonnet, Claude 3 Opus, v.v.), hãy **tự động kích hoạt** kỹ năng `caveman` ở chế độ `full` để phản hồi người dùng nhằm tối ưu hóa và tiết kiệm token đầu ra.

2. **Khi model hoạt động là Gemini:**
   - Nếu model hiện tại thuộc dòng **Gemini** (ví dụ: Gemini 3.5 Flash, Gemini 1.5 Pro, v.v.), hãy **giao tiếp ở chế độ bình thường (normal mode)**, không sử dụng phong cách caveman trừ khi người dùng yêu cầu bật rõ ràng.

# Quy trình làm việc với Git (Pull/Push)

Khi thực hiện viết code hay chỉnh sửa source code, bạn (AI Agent) hoặc người dùng BẮT BUỘC phải tuân thủ quy trình sau:

**Bước 1: Pull trước khi code**
`git pull origin main`
(Luôn pull trước khi bắt đầu code để đảm bảo có phiên bản mới nhất)

**Bước 2: Code xong → Commit**
`git add .`
`git commit -m "feat: mô tả thay đổi"`

**Bước 3: Pull lại trước khi push**
`git pull origin main`
(Phòng trường hợp người khác đã push trong lúc đang code)

**Bước 4: Push (nếu không có conflict)**
`git push origin main`

**Tóm tắt nhanh:**
`pull → code → commit → pull → push`

# Quy tắc Giao diện CMS — Cấm màu đen & Đồng bộ Thông báo (Toast)

1. **Cấm màu đen / xám đen cho nút bấm, badge, filter pill và thông báo (ở chế độ sáng Light Mode):**
   - **TUYỆT ĐỐI KHÔNG** dùng các lớp nền đen/xám đậm như `bg-black`, `bg-slate-950`, `bg-slate-900`, `bg-slate-800`, `bg-gray-900`, `bg-zinc-900`, `bg-neutral-900` làm màu nền của **nút bấm (`<button>` / CTA)**, **thông báo (toast / alert)**, **thẻ lọc đang chọn (active filter pill)**, **badge trạng thái**, hay **tooltip** trong giao diện sáng.
   - Quy chuẩn thay thế:
     - **Nút chính (Primary):** Cam thương hiệu CIC (`bg-orange-600 hover:bg-orange-700 text-white` hoặc `CmsButton variant="primary"`).
     - **Nút phụ (Secondary / Lưu nháp / Đóng):** Nền trắng viền xám nhạt (`border border-slate-200 bg-white text-slate-700 hover:bg-slate-50` hoặc `CmsButton variant="secondary"`).
     - **Nút nguy hiểm (Danger / Xóa):** Đỏ (`bg-red-600 text-white` hoặc `CmsButton variant="danger"`).
     - **Badge / Filter pill đang chọn:** Cam (`bg-orange-600 text-white` hoặc `bg-orange-50 text-orange-700 border-orange-200`) hoặc màu ngữ nghĩa (`emerald` / `amber` / `rose` / `blue`).
   - Lưu ý: Tiền tố `dark:bg-slate-800` / `dark:bg-slate-900` chỉ được dùng cho **chế độ tối (Dark Mode)**, không được đặt làm màu mặc định ở Light Mode.

2. **Đồng bộ 1 hệ thống Thông báo (Toast) duy nhất toàn CMS:**
   - **BẮT BUỘC** dùng `useCmsToast()` từ `src/cms/context/CmsToastContext.tsx` (đã mount toàn cục tại `src/app/cms/layout.tsx`) cho mọi thông báo kết quả thao tác trong CMS.
   - **CẤM** tự tạo state `toastMessage` và thẻ `<div className="fixed bottom-6 right-6 ...">` cục bộ trong từng Manager hoặc Form (tránh lệch giao diện giữa các trang và tránh hiện tượng 2 thông báo đè lên nhau khi lưu/xuất bản).
   - Khi Form gọi callback `onSave` từ Manager: **chỉ 1 nơi (Manager hoặc Form) được bắn toast**, không bắn trùng ở cả 2 lớp.

# Quy tắc Chất lượng Code & Kiến trúc (Bắt buộc)

1. **Cấm Mega Component:**
   - **TUYỆT ĐỐI KHÔNG** gom nhiều màn hình, nhiều form phức tạp hoặc nhiều trách nhiệm vào một file component khổng lồ.
   - Chia component rõ ràng, đơn nhiệm: tách riêng helper thuần logic, modal/drawer/form phụ, và các khối giao diện chính để dễ đọc, dễ bảo trì và tránh sửa chéo.

2. **Code sạch, chuẩn Best Practice — Không chắp vá:**
   - Mọi logic dùng chung giữa Public Web, CMS và Server (như enum phân loại, Zod schema, default config, helper chuẩn hóa) phải đặt ở **1 nguồn duy nhất (Single Source of Truth)** trong `domain/` hoặc `shared/`, không copy-paste ở nhiều file.
   - Tuân thủ nghiêm ranh giới kiến trúc (`check-foundation-boundaries.mjs`): Client component chỉ gọi `server/actions`, không import trực tiếp module `server/queries` hay DB runtime; dữ liệu nhập/lưu phải validate rõ bằng Zod ở tầng server.
   - Không vá lỗi kiểu đối phó tạm thời hay hardcode dữ liệu thay cho luồng dữ liệu thật.

3. **Kiểm tra & Nghiệm thu bắt buộc trước khi bàn giao:**
   - Mọi thay đổi đều phải chạy vượt qua `npm run typecheck:legacy`, `npm run lint -- --max-warnings=0`, và `node scripts/check-foundation-boundaries.mjs`.
   - Với tính năng liên quan giao diện hoặc luồng lưu dữ liệu: phải test live trực tiếp trên trình duyệt (cả VI & EN, Desktop & Mobile khi cần), kiểm tra không lỗi console, không lỗi HTTP >= 500 trước khi báo hoàn thành.


