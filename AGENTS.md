# Project Guidelines & Superpowers Protocol

This project (`TVCI_word_addins`) uses the **Superpowers Engineering Discipline**. Any AI assistant operating in this codebase MUST follow these workflows and guidelines.

---

## 1. Superpowers Core Workflow

All non-trivial tasks must adhere to the Superpowers lifecycle:

```
[Brainstorming] -> [Planning] -> [TDD: Red-Green-Refactor] -> [Systematic Debugging] -> [Verification]
```

### Mandatory Rules:
1. **Brainstorming Before Implementation (`superpowers:brainstorming`)**:
   - Before designing features, modifying behavior, or writing plans, clarify intent and explore architectural options with the user.
2. **Planning (`superpowers:writing-plans` & `superpowers:executing-plans`)**:
   - Break tasks down into bite-sized, testable units with clear verification criteria.
   - For multi-step tasks, maintain persistent plan artifacts (`implementation_plan.md` or task checklists).
3. **Test-Driven Development (`superpowers:test-driven-development`)**:
   - **Write tests FIRST**: Add or update failing tests in `tests/` before writing production code in `src/`.
   - Run tests to confirm failure (RED).
   - Implement minimal code to pass (GREEN).
   - Refactor cleanly while maintaining passing tests.
4. **Systematic Debugging (`superpowers:systematic-debugging`)**:
   - When encountering a bug or test failure, **never guess or apply random fixes**.
   - Formulate a hypothesis, locate the exact root cause, create a reproduction test, and verify the fix.
5. **Verification Before Completion (`superpowers:verification-before-completion`)**:
   - Never claim a task or bugfix is complete without executing the verification commands and confirming successful output.

## Fast Operational Tasks

Narrowly scoped operational tasks such as git status inspection, build or package, test execution, typecheck, lint, manifest validation, installer packaging, checksum generation, verification, and read-only inspection do not require the full Brainstorming -> Planning -> TDD lifecycle when no product logic is being changed.

For these tasks, use: `Inspect -> Execute -> Verify -> Report`.

Do not create `implementation_plan.md`, new design/spec documents, or worktrees just to run build, test, package, hash, or validation commands.

If an operational task reveals that actual code or behavior must be changed, apply the appropriate Superpowers workflow to that code change.

Keep connector tasks small enough to complete within the runner time limit.

Verification remains mandatory before claiming success.

---

## Mandatory Documentation Governance

Before creating, modifying, moving or deleting project documentation, read and follow [docs/DOCUMENTATION_RULES.md](docs/DOCUMENTATION_RULES.md).

Do not create unnecessary Markdown files in the project root.

Reuse existing documentation whenever possible.

Keep [docs/README.md](docs/README.md) synchronized.

These requirements apply to all agents and subagents.

---

## 2. Project Tech Stack & Verification Commands

- **Language & Runtime**: TypeScript (`tsconfig.json`), Node.js
- **UI Framework**: React 18
- **Platform API**: Office.js (`@types/office-js`, Microsoft Word JavaScript API)
- **Bundler**: Webpack 5
- **Testing Framework**: Jest (`ts-jest`, `jest.config.cjs`)

### Verification Commands:
Always run these before declaring work complete:
- **Type Checking**:
  ```bash
  npm run typecheck
  ```
- **Unit & Integration Tests**:
  ```bash
  npm test
  ```
- **Production Build**:
  ```bash
  npm run build
  ```
- **Office Manifest Validation**:
  ```bash
  npm run validate-manifest
  ```

---

## 3. Office.js Development Conventions

1. **Context Management**:
   - Wrap Word API operations in `Word.run(async (context) => { ... })`.
   - Call `await context.sync()` after modifying or queueing document operations before accessing properties.
   - Always load required properties explicitly (e.g., `range.load("text")` followed by `await context.sync()`).
2. **Defensive Programming**:
   - Check for null/undefined content controls, selections, and templates.
   - Handle Office runtime errors gracefully with informative error messages.

---

## 4. Quy tắc sử dụng `design.md`

`design.md` là SSOT ở cấp thiết kế, nhưng **không phải dependency bắt buộc** của mọi Atomic Task.

### 1. Không mặc định đọc/cập nhật:
- `Local fix -> code first.`
- `System/design change -> consult design.md.`
- `Only persistent design decisions -> update design.md.`

### 2. Chỉ đọc `design.md` khi:
- Thay đổi kiến trúc hệ thống.
- Thêm tính năng hoặc workflow mới.
- Thay đổi logic nghiệp vụ / domain rule.
- Thay đổi schema, model dữ liệu hoặc quan hệ dữ liệu quan trọng.
- Thay đổi quy tắc mã hóa, trạng thái, quyền, routing.
- Thay đổi shared component, shared UI contract hoặc pattern dùng chung.
- Thay đổi template hoặc hành vi ảnh hưởng nhiều module.
- Yêu cầu chưa rõ ràng, cần đối chiếu quyết định thiết kế đã chốt.

### 3. Không đọc `design.md` với task cục bộ:
- Sửa CSS, căn lề, overflow, wrap text.
- Sửa typo, label.
- Sửa checkbox, modal, input cụ thể.
- Sửa bug trong component/hàm đã xác định.
- Test hoặc sửa regression nhỏ.
- Task tác động 1–2 file, không đổi contract.

### 4. Quy tắc cập nhật:
- **Tuyệt đối không** cập nhật `design.md` chỉ để ghi nhận sửa bug hay hoàn thành task.
- **Chỉ cập nhật** khi tạo ra hoặc thay đổi một quyết định thiết kế lâu dài.
- Khi đọc: chỉ đọc phần liên quan, không đọc cả file. Nếu yêu cầu mới mâu thuẫn với `design.md`, ưu tiên yêu cầu mới và cập nhật lại thiết kế chính thức.


## 6. QUY ĐỊNH GỌI AGY CLI TỪ CODEX (HEADLESS EXECUTION)
1. **Bắt buộc gọi qua Script Helper**: Mọi lượt gọi AGY CLI bắt buộc thực hiện qua `scripts/c2c-invoke-agy.ps1` (ví dụ: `& .\scripts\c2c-invoke-agy.ps1 -Workspace (Get-Location).Path -Prompt $prompt`). Tuyệt đối **không** gọi trực tiếp lệnh `agy.exe --print` hoặc truyền `--effort high` làm nghẽn tiến trình và mất giám sát streaming tiến độ.
2. **Model & Cờ thực thi mặc định**: Script đã tự động cấu hình `gemini-3.8-flash-medium`, `--dangerously-skip-permissions`, `--disable-slash-commands`, kèm hợp đồng đường dẫn tuyệt đối cho tool schemas.
3. **Timeout & Zero Automatic Retries**: Helper mặc định chạy 1 lần (`MaxRetries = 0`), sàn timeout tối thiểu 600 giây (10 phút); không truyền `-TimeoutSeconds` dưới 600.
4. **Fallback tự động**: Nếu lệnh AGY thất bại, timeout, hoặc gặp lỗi môi trường, Codex được phép fallback tự sinh mã theo spec thay vì dừng lại ở trạng thái BLOCKER.

## MULTI-AGENT GIT WORKFLOW & AUTOMATIC COMMIT
1. **Hai Luồng Độc Lập**:
   - **Antigravity Desktop**: Nhận task trực tiếp từ người dùng, tự phân tích, code, test và commit độc lập, không phụ thuộc C2C.
   - **Codex–AGY**: ChatGPT chuẩn bị Task Context Package, Codex orchestrate, AGY CLI execute, Codex review/test.
2. **Tự Động Hóa Theo Khẩu Lệnh Người Dùng (Zero Manual Command)**:
   - Khi người dùng bảo: 'commit', 'lưu lại', 'lưu commit', 'tiếp tục', 'làm đi':
     - Agent tự động kiểm tra diff, lọc file an toàn (không stage file nhạy cảm, secrets, hoặc file của task khác), chạy test và commit chuẩn (feat, fix, refactor).
     - Tuyệt đối không yêu cầu người dùng gõ lệnh thủ công.
3. **Quy Ước Nhánh & Worktree**:
   - Nhánh Antigravity: task/antigravity/<task-id>
   - Nhánh Codex–AGY: task/c2c/<task-id>
   - Nhánh chính: main
   - Khi chạy đồng thời, bắt buộc dùng Git Worktree tại .worktrees/<sanitized-branch-name>.
   - Cấm xóa worktree khi còn uncommitted changes.
4. **An Toàn Database & Production**:
   - Cấm migration đồng thời lên database production.
   - Không dùng prisma db push trên production.
   - Quét phát hiện destructive SQL (DROP TABLE, DROP COLUMN) trước khi tích hợp.

## 7. QUY TẮC DÀI HẠN VỀ BỘ NHỚ NGƯỜI DÙNG & LƯU TRỮ
1. **Không phụ thuộc Google Drive**: Không sử dụng, không khôi phục và không yêu cầu kết nối Google Drive (OAuth, Drive API, thư mục Drive hay biến môi trường `GOOGLE_*` / `DRIVE_*`) để lưu trữ hoặc dùng làm bộ nhớ cá nhân.
2. **Truy cập Khách ngay lập tức (Zero-Login Guest Mode)**: Trang chủ `/` phải cho phép người dùng sử dụng ngay không cần đăng nhập (chọn biểu mẫu, AI soạn thảo, biên tập A4, lưu bản nháp cục bộ trên trình duyệt, xóa dữ liệu cục bộ, xuất DOCX). Chỉ `/account` và `/admin` yêu cầu đăng nhập tài khoản đã xác thực.
3. **Bộ nhớ cá nhân 6 nhóm do ứng dụng quản lý**: Dữ liệu của tài khoản đăng ký được tổ chức theo 6 nhóm (`Hồ sơ cá nhân`, `Phong cách viết`, `Thư viện văn bản cá nhân`, `Tri thức cá nhân`, `Lịch sử soạn thảo`, `Thiết lập cá nhân`), lưu trên PostgreSQL (hoặc SQLite fallback), cô lập tuyệt đối theo `user_id` (`401`/`403`/`404`) và luôn cho phép sao lưu/khôi phục JSON (`tvci-personal-memory-backup-v1`).
4. **DOCX là đầu ra chính, AI là tùy chọn**: Mọi luồng lưu trữ/đồng bộ phải bảo toàn khả năng xuất DOCX chuẩn A4/NĐ30; AI phải hoạt động bình thường cả khi người dùng tắt hoặc chưa có bộ nhớ cá nhân, và ngữ cảnh bộ nhớ cá nhân chỉ nạp có chọn lọc (bounded, opt-in) mà không ghi đè chỉ dẫn trực tiếp hoặc thể thức văn bản.
