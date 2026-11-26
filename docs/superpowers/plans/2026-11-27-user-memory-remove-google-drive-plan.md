# User Memory Refactor & Google Drive Removal Implementation Plan

> **For agentic workers:** Execute sequentially by Task (Tasks 01–10), following Superpowers TDD (write failing test first, confirm red, implement minimal code, confirm green).

**Goal:** Loại bỏ hoàn toàn cơ chế bộ nhớ Google Drive khỏi TVCI Document Platform (`web_app`), hỗ trợ vào thẳng chế độ Khách không cần đăng nhập, và thống nhất bộ nhớ cá nhân 6 nhóm do ứng dụng quản lý (PostgreSQL chính + SQLite fallback + local browser storage cho Khách) tương thích Word Add-in.

**Architecture:** Chuyển đổi tầng lưu trữ từ `src/drive/*` + `app/api/drive/*` sang `web_app/src/memory/*` (`PostgresMemoryStore` ưu tiên khi có cấu hình PostgreSQL và `SqliteMemoryStore` fallback) + `web_app/src/memory/guest-local-store.ts` cho khách. Migration khởi tạo database thu hồi token cũ an toàn (best-effort revoke, không bao giờ xóa file trên Google Drive của người dùng) rồi gỡ bỏ `oauth_states` và `drive_connections`. Ngữ cảnh cá nhân cho AI chỉ được đưa vào khi bật tùy chọn, giới hạn kích thước và không ghi đè quy định thể thức.

**Tech Stack:** Next.js 15 App Router, React 18, TypeScript, `node:sqlite`, `pg`, `mammoth`, `jszip`, Tiptap, Vitest, Jest, Playwright.

**Spec:** [`design.md`](../../../design.md) (§3, §5, §7, §15)

---

## Global Constraints

- DOCX là đối tượng chính; không làm suy giảm chất lượng DOCX hay cấu trúc canonical templates.
- Người dùng mở `/` được soạn thảo ngay ở chế độ Khách không cần đăng nhập hay thiết lập bộ nhớ.
- Không tái triển khai hoặc giữ giao diện/API/biến môi trường Google Drive Memory; không xóa dữ liệu gốc trên Google Drive người dùng.
- Bộ nhớ cá nhân là tùy chọn bổ trợ; AI hoạt động bình thường khi tắt hoặc không có bộ nhớ cá nhân.
- Phân tách dữ liệu theo `user_id` tại backend trên mọi query SQL; không lưu token/khóa API trong `localStorage` hay log văn bản người dùng.

---

## Tasks Overview

- **Task 01 (Completed):** Audit toàn bộ codebase, chụp ảnh BEFORE đối chiếu (`/login` gate, nút Drive trên Header, cảnh báo Drive ở Sidebar, `/account`).
- **Task 02 (In Progress):** Lập plan này, cập nhật `docs/README.md` và cập nhật SSOT `design.md` trước khi sửa runtime code.
- **Task 03:** Tạo `web_app/src/db/legacy-drive-migration.ts`, gỡ bỏ `oauth_states` / `drive_connections`, xóa `web_app/app/api/drive/**`, `web_app/src/drive/**`, `PersonalStoragePanel.tsx`, env Drive ở `.env.example` & `docker-compose.yml`, cập nhật `AdminUsersPanel`, `AccountPanel`, `auth/service.ts` & `auth/api.ts`.
- **Task 04:** Mở `/` trực tiếp cho Khách trong `app/(protected)/layout.tsx` & `page.tsx` + `auth/access-control.ts`; thêm `web_app/src/ai/route-guard.ts` với rate limit cho Khách; tạo `web_app/src/memory/guest-local-store.ts` hỗ trợ xóa sạch dữ liệu cục bộ; Việt hóa chuỗi khôi phục trong `EditorWorkspace.tsx`.
- **Task 05:** Xây dựng `web_app/src/memory/{types,store,api}.ts`, chuẩn hóa `storage/postgres.ts`, hỗ trợ tải/trích xuất `.docx`/`.pdf`/`.txt`/`.md` (`web_app/src/utils/file-import.ts`), tạo `web_app/app/api/memory/{settings,backup,resources/[category],resources/[category]/[id]}/route.ts`.
- **Task 06:** Xây dựng `web_app/src/memory/context-builder.ts` với opt-in `useProfileInAi` / `useKnowledgeInAi`, giới hạn ngân sách ký tự và degrade an toàn; tích hợp vào `EditorWorkspace`, `AiWorkspacePanel`, `useDraftingWizard`.
- **Task 07:** Thiết kế mới `PersonalLibraryPanel.tsx` & `UserSettingsModal.tsx` (4 nhóm Cài đặt, 4 nhóm Thư viện + liên kết Biểu mẫu chung), cập nhật `Header.tsx`, `Sidebar.tsx`, `LoginForm.tsx`; rà soát bằng `impeccable`.
- **Task 08:** Thêm `src/profiles/webapp-memory-sync.ts` và điều khiển đồng bộ/sao lưu JSON chuẩn `PersonalMemoryBackupV1` trong `SettingsPanel` (`src/taskpane/components/TaskpanePanels.tsx`), kiểm chứng build & manifest Word Add-in.
- **Task 09:** Cập nhật/bổ sung test Vitest bảo mật cô lập tài khoản, chạy Playwright E2E trên Desktop & Mobile (Khách dùng ngay, đăng ký tài khoản A/B cô lập, upload DOCX/PDF, xuất DOCX OpenXML A4), chụp ảnh AFTER.
- **Task 10:** Bổ sung 8 quy tắc dài hạn vào `AGENTS.md`, đồng bộ tài liệu `web_app/docs/`, chạy full verification gate cho cả Web App & Word Add-in, xuất báo cáo nghiệm thu.
