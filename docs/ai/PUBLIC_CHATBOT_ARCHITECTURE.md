# Public Grounded AI Chatbot — Kiến trúc & Hướng dẫn vận hành (`cic-web`)

Tài liệu này mô tả thiết kế chuẩn cho Chatbot tư vấn khách hàng công khai trên website `cic-web` (`/api/chat` + `ChatbotWidget`), được xây dựng thuần Node.js / TypeScript trên kiến trúc Next.js App Router, không phụ thuộc Python hay SDK AI nặng bên ngoài.

---

## 1. Mục tiêu & Lựa chọn kiến trúc

Với quy mô dữ liệu thực tế đã xuất bản trong PostgreSQL (**287 sản phẩm, 83 hãng, 8 dịch vụ, 11 dự án, 42 sự kiện**):

- **Chọn Hybrid Context Injection (1 vòng truy vấn DB + 1 vòng gọi LLM)** thay vì Function Calling (2+ vòng LLM) hay Text-to-SQL:
  - Truy vấn Postgres mất ~30–80ms, chỉ gọi LLM **1 lần duy nhất** nên phản hồi nhanh, tránh timeout Serverless.
  - LLM hoàn toàn bị tách khỏi SQL, không bao giờ tự sinh câu truy vấn DB.
  - Tương thích đồng đều với mọi model (Gemini Flash, Qwen self-hosted, hoặc API AI riêng trong tương lai).
- **Tái sử dụng tầng REST LLM sẵn có:** Mở rộng nhẹ `GeminiLlmProvider` (`src/features/ai-operator/server/llm-provider.ts`) để hỗ trợ `responseSchema` và override API key/model/timeout riêng cho chatbot công khai, không cài thêm `@google/genai`.

---

## 2. Cấu trúc module (`src/features/chatbot/`)

Tuân thủ ranh giới kiến trúc của dự án (`domain/` → `server/` → `api/` → `web/`):

```text
src/features/chatbot/
├── domain/
│   └── chatbotContract.ts        # Single Source of Truth: Zod schemas, Gemini responseSchema,
│                                 # ChatbotEngine interface, hằng số giới hạn & helper bỏ dấu TV
└── server/
    ├── retriever.ts              # Truy vấn DB có kiểm soát + cache RAM 5 phút + neo ngữ cảnh nối tiếp
    ├── guardrails.ts             # 3 lớp khóa độc lập model (Pre-check, Prompt thế giới đóng, Post-check)
    ├── groundedLlmEngine.ts      # Engine chính: Retriever + Guardrails + Gemini Flash / Qwen
    ├── engine.ts                 # Interface factory + ExternalApiChatbotEngine (stub webhook) + RuleFallbackChatbotEngine
    └── service.ts                # Điều phối /api/chat + fallback an toàn không trả HTTP 500
```

Các điểm đấu nối:
- **API Route:** `src/app/api/chat/route.ts` — Chạy trên Node.js runtime, kiểm tra Same-Origin (trả `403` cho cross-origin), giới hạn kích thước body `16 KB` (trả `413`), rate limit `25 req/phút/IP`, validate body bằng `ChatbotRequestSchema`, gọi `handlePublicChatRequest()`.
- **Shell & UI:** `src/app/(public)/WebsiteShell.tsx` truyền `currentPath` và `onNavigateHref` xuống `src/web/components/ChatbotWidget.tsx` (gửi kèm `history` tối đa 6 lượt + `lastCitedIds` + `currentPath`, timeout client 15s, hiển thị thẻ trích dẫn bấm được và nút mở Form tư vấn).
- **Strict Locale (`AppLocale`):** Dùng chung `SUPPORTED_LOCALES` / `DEFAULT_LOCALE` từ `src/shared/i18n/config.ts`. Khi `locale === 'en'`, retriever chỉ đọc dữ liệu từ các cột `*_en` và không fallback sang nội dung tiếng Việt ở tầng persistence.

---

## 3. 4 nguyên tắc thực chiến đã khóa chặt

### 3.1. Chống "mù ngữ cảnh nối tiếp" (Follow-up Context Anchoring)
Khách thường hỏi nối tiếp kiểu *"Bản này có xuất báo cáo không?"*, *"Giá bao nhiêu?"* mà không lặp lại tên phần mềm:
1. **Ghim trang đang xem (`currentPath`):** Nếu khách mở chat ngay trên `/products/[slug]`, `/services/[slug]`, `/projects/[slug]`, `/events/[slug]` (hoặc bản `/en/...`), `retriever.ts` luôn ghim cứng bản ghi đó vào `<db_context>`.
2. **Ghim thực thể vừa nhắc (`lastCitedIds`):** Client gửi kèm tối đa 4 `refId` (`product:ID`, `service:ID`...) từ câu trả lời liền trước của bot để server giữ nguyên bản ghi đó trong `<db_context>`.
3. **Bù từ khóa lượt trước:** Khi câu hỏi ngắn hoặc mang tính đại từ nối tiếp (`này`, `bản này`, `giá sao`, `tích hợp`...), retriever tự ghép thêm từ khóa của 1–2 lượt hỏi gần nhất để query DB chính xác.

### 3.2. Tách biệt API Key giữa Public Chatbot & CMS AI Operator
- Luồng công khai ưu tiên đọc `CHATBOT_GEMINI_API_KEY` (cùng `CHATBOT_GEMINI_MODEL`, `CHATBOT_GEMINI_FALLBACK_MODEL`, `CHATBOT_TIMEOUT_MS`), **độc lập** với `GEMINI_API_KEY` của biên tập viên trong CMS (`cic_system_integrations`).
- Ngăn chặn tình huống traffic cao hoặc bot spam ngoài trang chủ làm cạn quota RPM/TPM khiến tính năng AI viết bài/dịch bài trong CMS bị gián đoạn.
- Thứ tự fallback provider an toàn khi vận hành: `CHATBOT_GEMINI_API_KEY` → cấu hình Gemini chung (`GEMINI_API_KEY` / CMS Integration) → Supabase Edge Function `gemini-proxy` (`SupabaseAiGatewayProvider` cho Vercel khi key lưu ở Supabase Secrets) → `RuleFallbackChatbotEngine`.
- **Chống nhại câu hỏi trong Fallback:** Mọi thông điệp fallback cứng (`RuleFallbackChatbotEngine` và `ChatbotWidget.tsx`) tuyệt đối **không** nội suy/lặp lại nguyên văn `message` của người dùng để tránh lặp lại nội dung cà khịa hoặc dìm hàng thương hiệu.

### 3.3. Phạm vi dữ liệu sạch & loại trừ `cic_news`
- **CHỈ truy vấn dữ liệu đã xuất bản (`published`)** từ:
  - `cic_products` (bỏ các bản ghi rác `[Du lieu da bi xoa%`)
  - `cic_services` (`published = 1`, cache RAM 5 phút)
  - `cic_projects` (`published = true`)
  - `cic_event` (`published = true`, **chỉ lấy sự kiện sắp diễn ra hoặc trong vòng 90 ngày gần nhất**)
  - `cic_manufactories` (83 hãng chính thức làm danh sách whitelist, cache RAM 5 phút)
  - `cic_config` (chỉ đọc 4 khóa thuộc manifest: `tel`, `public_email`, `admin_email`, `address`, cache RAM 5 phút)
- **KHÔNG truy vấn `cic_news` (1.594 bài viết)** trong giai đoạn này để tránh nhiễu thông số kỹ thuật cũ hoặc tên hãng bên ngoài xuất hiện trong tin tức tổng hợp.

### 3.4. Tìm kiếm tiếng Việt không cần extension `unaccent`
- Live Postgres hiện không bật `unaccent` / `pg_trgm`.
- `retriever.ts` tách từ khóa ở tầng TypeScript: giữ song song cả từ khóa có dấu và bản bỏ dấu (`stripVietnameseDiacritics`), đồng thời match trực tiếp trên cột `alias` / `alias_en` (vốn đã là slug không dấu). Không chạy migration cài extension lên live DB.

---

## 4. Kiến trúc 3 lớp khóa (Guardrails)

1. **Lớp 1 — Pre-check & Closed-World Prompt (`guardrails.ts`):**
   - Chặn ngay prompt injection thô (`ignore previous instructions`, `quên hướng dẫn`...) và các yêu cầu ngoài lề rõ ràng (viết code, làm thơ, thời tiết...) trước khi tốn token AI.
   - Ép `temperature = 0.1`, `maxTokens = 2048` (đủ headroom cho thinking tokens của Flash, trong khi prompt giới hạn `replyText` ≤ 140 từ), đầu vào tối đa `600` ký tự, lịch sử tối đa `6` lượt.
   - Yêu cầu tuân thủ Thế giới đóng (`<db_context>` là nguồn sự thật duy nhất), không bịa giá nếu DB chưa có, không khen/chê/so sánh với đối thủ ngoài danh mục.
2. **Lớp 2 — Structured Output (`responseSchema` + `Zod`):**
   - Gemini trả JSON theo `GEMINI_CHATBOT_RESPONSE_SCHEMA` và được kiểm duyệt lại bằng `LlmRawChatbotOutputSchema`.
   - Nếu `intent === "OUT_OF_SCOPE"`, server bỏ qua `replyText` của AI và thay bằng thông điệp điều hướng cứng an toàn.
   - Mọi `citedRefIds` đều được đối chiếu lại với `context.entityIndex` (bản ghi DB thực sự vừa query) — loại bỏ mọi trích dẫn ảo.
3. **Lớp 3 — Brand & Competitor Post-check + Action CTA:**
   - Tự động **miễn trừ** toàn bộ thương hiệu trong `cic_manufactories` và các chuẩn tương thích file kỹ thuật (`IFC`, `DWG`, `DXF`, `BIM`, `CAD`, `Revit`, `AutoCAD`, `Tekla`...).
   - Danh sách từ khóa đối thủ cần chặn đọc qua biến môi trường `CHATBOT_COMPETITOR_BLACKLIST` (JSON array hoặc phân tách dấu phẩy), không tạo key mới ngoài `settingsManifest.ts` trong `cic_config`.
   - Tự động gắn `actionBtn` mở `ConsultationModal` khi khách hỏi báo giá/liên hệ hoặc cần chuyên gia hỗ trợ, hoặc link chi tiết trực tiếp tới URL của thực thể được trích dẫn.

---

## 5. Biến môi trường & Hướng dẫn chuyển đổi Model / API riêng sau này

### Biến môi trường (`.env.local` / Vercel Env)

| Biến | Mặc định | Mục đích |
| :--- | :--- | :--- |
| `CHATBOT_ENGINE` | `grounded_llm` | Chọn engine: `grounded_llm`, `external_api`, hoặc `rule_fallback` |
| `CHATBOT_LLM_PROVIDER` | `gemini` | Chọn LLM bên trong `grounded_llm`: `gemini` hoặc `qwen` |
| `CHATBOT_GEMINI_API_KEY` | Fallback `GEMINI_API_KEY` | API key Gemini riêng cho Public Chatbot |
| `CHATBOT_GEMINI_MODEL` | Fallback `GEMINI_MODEL` | Model chính (khuyến nghị `gemini-flash-lite-latest` hoặc `gemini-2.5-flash`) |
| `CHATBOT_GEMINI_FALLBACK_MODEL` | Fallback `GEMINI_FALLBACK_MODEL` | Model dự phòng khi model chính lỗi/rate-limit |
| `CHATBOT_TIMEOUT_MS` | `12000` | Timeout phía server (3000–30000 ms) |
| `CHATBOT_COMPETITOR_BLACKLIST` | *(trống)* | Danh sách tên đối thủ cần chặn (JSON array hoặc phân tách dấu phẩy) |
| `CIC_CHATBOT_WEBHOOK_URL` | *(trống)* | URL endpoint của API Chatbot AI riêng / n8n / Dify |
| `CIC_CHATBOT_API_KEY` | *(trống)* | Bearer token gửi kèm khi gọi `CIC_CHATBOT_WEBHOOK_URL` |

### Lộ trình nâng cấp về sau (không phải sửa UI `ChatbotWidget.tsx`)
1. **Đổi sang model LLM khác (Qwen self-hosted, OpenAI, Claude):**
   - Đặt `CHATBOT_LLM_PROVIDER=qwen` (hoặc thêm 1 class implement `LlmProvider` trong `src/features/ai-operator/server/llm-provider.ts`). Toàn bộ Retriever + 3 lớp khóa giữ nguyên.
2. **Chuyển sang API Chatbot AI riêng của công ty (Python / LangGraph / RAG service):**
   - Cấu hình `CHATBOT_ENGINE=external_api`, `CIC_CHATBOT_WEBHOOK_URL=https://...`, và `CIC_CHATBOT_API_KEY=...`.
   - Khi chốt xong JSON contract (nếu API riêng có trả `citations` / `actionBtn`), chỉ cần map thêm trong `ExternalApiChatbotEngine` (`src/features/chatbot/server/engine.ts`), giữ nguyên hoàn toàn `/api/chat` và `ChatbotWidget.tsx`.
