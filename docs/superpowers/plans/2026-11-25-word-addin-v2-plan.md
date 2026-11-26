# Word Add-in v2 (Văn bản và Thể chế) Implementation Plan

**For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp Word Add-in thành giao diện hoàn chỉnh cho phần mềm Văn bản và Thể chế (Ribbon 4 nhóm, Task Pane 5 mục, đủ biểu mẫu NĐ 30, AI 7 bước & ngữ cảnh, chính tả tiếng Việt + thể thức, chuyển đổi văn bản có sẵn, chạy độc lập trên máy cá nhân).

**Architecture:** Chia sẻ module thuần & dữ liệu từ `web_app/` sang `src/` (templates catalog, spellcheck engine + dictionary, formatting rules) mà không sửa kiến trúc `web_app/`. Tái cấu trúc Ribbon (`manifest/manifest.xml`) và Task Pane (`src/taskpane/App.tsx`) thành 5 tab điều hướng trực tiếp, kết hợp các service Office.js có rollback an toàn.

**Tech Stack:** TypeScript, React 18, Office.js, Webpack 5, Jest (`ts-jest`), `nspell` + `dictionary-vi`.

**Spec:** [2026-11-25-word-addin-v2-design.md](../specs/2026-11-25-word-addin-v2-design.md)

## Global Constraints
- Không làm ảnh hưởng hoạt động của `web_app/` (`pnpm --dir web_app run typecheck` và `test` phải giữ nguyên trạng thái).
- Không bắt buộc đăng nhập trên Add-in; không hardcode API key trong source code.
- Không sửa tay file trong `canonical_templates/generated/`.
- Mọi tính năng mới viết test trước (TDD) hoặc kèm unit test kiểm chứng được trong Jest trước khi nghiệm thu trên Word.
- Kiểm tra cuối mỗi giai đoạn: `npm run typecheck`, `npm test`, `npm run validate-manifest`.

---

### Giai đoạn 2: Nền tảng Ribbon và Task Pane 5 mục

- [ ] **Task 2.1: Cập nhật `manifest/manifest.xml` theo Ribbon 4 nhóm mới**
  - Files: `manifest/manifest.xml`, `src/commands/commands.ts`, `tests/commands/command-mapping.test.ts`
  - Tab `TabTVCI` đổi nhãn thành **Văn bản và Thể chế** với 4 nhóm: `Soạn thảo`, `Hiệu chỉnh`, `Kiểm tra`, `Quản lý`.
  - Cập nhật `commands.ts` mapping đầy đủ hàm cho các nút mới (kèm cơ chế chuyển tab Task Pane qua `localStorage` / `showAsTaskpane`).
  - Test: cập nhật & chạy `tests/commands/command-mapping.test.ts` + `npm run validate-manifest`.

- [ ] **Task 2.2: Tái cấu trúc Task Pane thành 5 mục điều hướng**
  - Files: `src/taskpane/App.tsx`, `src/taskpane/styles.css`, `src/taskpane/components/TaskpaneNav.tsx`
  - Thêm thanh điều hướng 5 mục: `Biểu mẫu`, `Thông tin`, `Trợ lý AI`, `Kiểm tra`, `Thiết lập` gọn cho không gian hẹp (280px–420px), lắng nghe sự kiện chuyển tab từ Ribbon.
  - Giữ tương thích các luồng đang chạy tốt (`TemplateFormModal` tích hợp thành tab `Thông tin văn bản`, `InspectionModal` tích hợp thành tab `Kiểm tra văn bản`, `AiSettingsModal` + `DocumentSettingsModal` tích hợp vào tab `Thiết lập`).

### Giai đoạn 3: Hệ thống biểu mẫu và thao tác DOCX

- [ ] **Task 3.1: Đồng bộ danh mục biểu mẫu và `form-schema` từ `web_app`**
  - Files: `src/templates/catalog.ts`, `src/templates/form-schema.ts`, `tests/templates/catalog.test.ts`
  - Rà soát 46 mẫu từ `web_app/src/templates/catalog.ts` và các mẫu thực tế trong `templates/` để đồng bộ đầy đủ loại văn bản (Công văn, Tờ trình, Báo cáo, Thông báo, Quyết định, Biên bản, Kế hoạch, Giấy mời, Giấy đề nghị, mẫu nội bộ), giữ nguyên quy tắc `verified` / `provenance`.

- [ ] **Task 3.2: Đồng bộ 2 chiều Content Controls & bảo toàn tài liệu**
  - Files: `src/word/form-content-control.service.ts`, `src/taskpane/components/TemplateFormView.tsx`
  - Hỗ trợ đọc giá trị Content Controls hiện có từ Word lên tab `Thông tin văn bản` và ghi cập nhật an toàn (không ghi đè nội dung người dùng chỉnh tay ngoài field).

### Giai đoạn 4: Trợ lý AI soạn thảo 7 bước và theo ngữ cảnh

- [ ] **Task 4.1: Quy trình soạn thảo AI 7 bước gắn trực tiếp Word**
  - Files: `src/taskpane/components/AiTaskpaneView.tsx`, `src/ai/template-drafting.ts`, `src/word/drafting.service.ts`
  - Chọn mẫu -> nhập ý tưởng tự do -> chọn văn phong (7 phong cách) -> hiệu chỉnh -> xem trước -> đưa vào Word (chèn mẫu + điền Content Controls + áp Word Styles).

- [ ] **Task 4.2: Trợ lý AI theo ngữ cảnh đoạn bôi đen**
  - Files: `src/ai/contextual-pipeline.ts`, `src/taskpane/components/AiTaskpaneView.tsx`
  - Bổ sung đủ 10 thao tác ngữ cảnh (viết lại, sửa diễn đạt, văn phong hành chính, rút gọn, mở rộng, tóm tắt, chuyển bảng, chuyển danh sách, kiểm tra lập luận, dịch thuật) với preview 5 nút (Thay thế, Chèn bên dưới, Sao chép, Tiếp tục hiệu chỉnh, Hủy bỏ).

### Giai đoạn 5: Kiểm tra chính tả tiếng Việt và thể thức

- [ ] **Task 5.1: Tích hợp engine kiểm tra chính tả tiếng Việt (`Vietnamese.dic` / `nspell`)**
  - Files: `src/spellcheck/engine.ts`, `src/spellcheck/dictionary.ts`, `src/spellcheck/ignore-rules.ts`, `webpack.config.js`, `tests/spellcheck/engine.test.ts`
  - Tái sử dụng logic từ `web_app/src/spellcheck/`, đóng gói asset từ điển (`vi.aff`, `vi.dic`, `vi-base.txt`) vào `dist/spellcheck/` khi build Add-in.
  - Cho phép di chuyển tới vị trí lỗi trong Word (`selectParagraphByTargetId` / range search), sửa từng lỗi, bỏ qua, thêm từ điển cá nhân (`localStorage`), bảo vệ tên riêng/mã hiệu.

- [ ] **Task 5.2: Tích hợp tab Kiểm tra văn bản (Chính tả + Thể thức NĐ 30)**
  - Files: `src/taskpane/components/InspectionView.tsx`, `src/rules/document-inspection.ts`
  - Gom kiểm tra chính tả và kiểm tra thể thức (Lỗi / Cảnh báo / Đề xuất) vào tab **Kiểm tra văn bản**; sửa từng lỗi hoặc sửa an toàn hàng loạt có Rollback.

### Giai đoạn 6: Chuyển đổi văn bản có sẵn sang biểu mẫu chuẩn

- [ ] **Task 6.1: Pipeline phân tích -> xác nhận -> chuyển đổi DOCX**
  - Files: `src/rules/document-converter.ts`, `src/word/document-convert.service.ts`, `tests/rules/document-converter.test.ts`
  - Nhận diện loại văn bản, bóc tách trường thông tin + phần thân văn bản, đánh dấu trường không chắc chắn để người dùng xác nhận trên UI, sau đó áp mẫu chuẩn và điền nội dung bảo toàn bảng biểu/ảnh.

### Giai đoạn 7: Hoàn thiện UI/UX & Tích hợp hệ thống

- [ ] **Task 7.1: Tinh chỉnh UI/UX không gian hẹp, tìm kiếm không dấu, `dd/mm/yyyy`, nút Mở Web App & Lưu**
  - Files: `src/taskpane/styles.css`, `src/taskpane/components/SettingsView.tsx`
  - Kiểm tra responsive 280px–420px, highlight trường bắt buộc, nút Mở Web App & Lưu/Export DOCX chuẩn, cấu hình URL Web App tùy chọn.

### Giai đoạn 8: Kiểm thử, cập nhật `design.md` và nghiệm thu

- [ ] **Task 8.1: Chạy toàn bộ verification (`typecheck`, `test`, `build`, `validate-manifest`, `docs:check`) & cập nhật `design.md`**
- [ ] **Task 8.2: Kiểm thử thực tế trên Microsoft Word Desktop & tổng hợp báo cáo nghiệm thu / danh sách giới hạn kỹ thuật.**
