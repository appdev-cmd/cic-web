# Workflow – Kiểm Tra Trước Khi Commit & Push

Áp dụng **bắt buộc** cho mọi thay đổi code, đặc biệt trước khi bàn giao hoặc push lên remote.

## 1. Kiểm Tra Rủi Ro & Tính Toàn Vẹn (Không Chắp Vá)
- [ ] Đã xử lý đúng root cause ở đúng tầng (`domain` / `server` / `web` / `cms`), **không** để lại shim tạm, fallback giả, `as any`, `@ts-ignore`, `try/catch` rỗng hay `setTimeout` đối phó.
- [ ] Không tạo file `.ts`/`.tsx` mới `> 450` dòng; không làm phình file legacy trong `.agents/governance-baseline.json`.
- [ ] Không có dữ liệu mock hardcode đè lên luồng dữ liệu DB thật.
- [ ] Đã xóa sạch dead code, import thừa và file cũ nếu có refactor.

## 2. Chạy Automated Gate (`ci:gate`)
```powershell
npm run ci:gate
```
Bao gồm toàn bộ 5 chốt kiểm tra bắt buộc (tất cả phải **exit code `0`, 0 lỗi, 0 warning**):
1. `npm run check:repository-security` — secret, dump SQL, file tạm, hygiene.
2. `npm run check:boundaries` — ranh giới tầng & chống circular dependency.
3. `npm run check:governance` — cấu trúc rule/workflow, ratchet `<= 450` dòng, Zero-Trust API guards, client/server runtime boundary, cấm `alert`/`confirm`/`prompt`, cấm `toastMessage` cục bộ.
4. `npm run typecheck` — `tsconfig.json` & `tsconfig.legacy.json`.
5. `npm run lint` — ESLint `--max-warnings=0`.

## 3. Kiểm Tra Live Trên Trình Duyệt (Khi Chạm UI hoặc Luồng Lưu Dữ Liệu)
- Dùng server local cổng `3000` đang chạy (kiểm tra `manage_task list` trước; không chạy trùng `npm run dev`).
- Dùng **Chrome DevTools MCP** (hoặc browser subagent khi phù hợp) kiểm tra trực tiếp:
  - Cả **Tiếng Việt (`/`)** và **Tiếng Anh (`/en`)**.
  - **Desktop** và **Mobile** (khi sửa layout/responsive).
  - Không có lỗi console app, không lỗi hydration mismatch, không lỗi HTTP `>= 500`.
  - CMS Light Mode: không có nút/badge/pill/tooltip/toast nền đen/xám đậm; chỉ bắn 1 toast qua `useCmsToast()`.
- Nếu có sửa dữ liệu trực tiếp trên PostgreSQL local: ghi chú rõ bảng/ID/nội dung để đồng bộ production.

## 4. Quy Trình Git Bắt Buộc
Commit message viết bằng tiếng Anh theo chuẩn **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).

```powershell
git add <files>
git commit -m "type(scope): concise summary"
git pull origin main
git push origin HEAD:main
git push appdev HEAD:main
```
*(Nếu `git pull origin main` có conflict hoặc thay đổi mới liên quan, phải giải quyết sạch và chạy lại `npm run ci:gate` trước khi push.)*
