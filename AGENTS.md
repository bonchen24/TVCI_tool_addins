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


## MULTI-AGENT GIT WORKFLOW & AUTOMATIC COMMIT
1. **Hai Luồng Độc Lập**:
   - **Antigravity Desktop / ORCA**: Nhận task trực tiếp theo luồng riêng, tự phân tích, code, test và commit độc lập, không phụ thuộc C2C.
   - **Codex (C2C)**: ChatGPT chuẩn bị Task Context Package, Codex trực tiếp thực thi code, chạy test và review (đã bỏ hoàn toàn script/tác vụ gọi AGY từ C2C để không nhầm với luồng ORCA).
2. **Tự Động Hóa Theo Khẩu Lệnh Người Dùng (Zero Manual Command)**:
   - Khi người dùng bảo: 'commit', 'lưu lại', 'lưu commit', 'tiếp tục', 'làm đi':
     - Agent tự động kiểm tra diff, lọc file an toàn (không stage file nhạy cảm, secrets, hoặc file của task khác), chạy test và commit chuẩn (feat, fix, refactor).
     - Tuyệt đối không yêu cầu người dùng gõ lệnh thủ công.
3. **Quy Ước Nhánh & Worktree**:
   - Nhánh Antigravity: task/antigravity/<task-id>
   - Nhánh Codex (C2C): task/c2c/<task-id>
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


---

<!-- SHARED-AGENT-SKILLS:START -->
## HỆ THỐNG 19 KỸ NĂNG DÙNG CHUNG (`E:\coding\agent-skills\skills`)

Dự án áp dụng thống nhất bộ **19 Shared Agent Skills** tại `E:\coding\agent-skills\skills` cho **ORCA (`codex`, `agy`, `claude`)**, Codex CLI, Antigravity Desktop / AGY CLI và Claude Code (đồng bộ tự động qua NTFS Junctions tới `~/.codex/skills/`, `%APPDATA%\orca\codex-accounts\*\home\skills\`, `~/.claude/skills/`, `~/.agents/skills/` và mirror thư mục thật tới `~/.gemini/config/plugins/agent-skills/`).
- **Thứ bậc ưu tiên SSOT**: `User Global Rules` > `Project design.md` > `Project AGENTS.md` > `Shared Agent Skills` > `Obsidian Vault`. Kỹ năng dùng chung không bao giờ ghi đè quy tắc nghiệp vụ riêng trong `design.md` của dự án.
- **Cổng Bắt Buộc Thực Thi Skill (Hard Skill Gate)**: Không nạp toàn bộ 19 file `SKILL.md` cùng lúc. Trước khi sửa code, sửa bug, chạy test, review hay tích hợp nhánh, Agent **bắt buộc dùng tool đọc trực tiếp 1–3 `SKILL.md` liên quan** theo bảng dưới đây (chỉ miễn cho câu hỏi thuần túy hoặc sửa typo 1 dòng Class A) và kết thúc báo cáo bằng dòng `Skills đã kích hoạt: <danh sách skill đã đọc & áp dụng>` (hoặc `none — <lý do>`):

| Kỹ Năng (`skills/<name>/SKILL.md`) | Ngữ Cảnh Bắt Buộc Kích Hoạt | Quy Tắc Thực Thi Cốt Lõi |
| :--- | :--- | :--- |
| `graphify` | Tìm hiểu kiến trúc, luồng dữ liệu, tìm code sẵn có | Khi có `graphify-out/graph.json`, chạy `graphify query / explain / path` trước khi grep rộng hoặc viết mới; `graphify update .` sau thay đổi lớn |
| `ponytail` | Viết code mới, thêm hàm/component/API, refactor | 6 bậc YAGNI (Xóa bỏ > Tái sử dụng qua Graphify > Stdlib > CSS/DB native > Dep có sẵn > Code tối thiểu), gắn `// ponytail: [trần -> hướng nâng cấp]` |
| `impeccable` | Thiết kế mới, redesign, audit/polish UI/UX chuyên sâu | Chuẩn hóa layout, hierarchy, typography, bảng màu, motion, a11y theo `design.md` |
| `gemini-frontend-design` | Thiết kế/redesign Web & Web App (đặc biệt trên Gemini 4) | Định hướng thị giác sắc nét, khử màu/bố cục sáo rỗng, kỷ luật <= 2 font + `tabular-nums`, tương phản WCAG AA |
| `deep-research` | Nghiên cứu sâu đa góc độ, khảo sát tiêu chuẩn/tài liệu | Điều phối 3–5 subagent song song (trần 8–12 bước/worker), đối chiếu primary sources, tổng hợp báo cáo có trích dẫn |
| `archify` | **Thuần On-Demand** (chỉ khi gọi `/archify` hoặc nêu tên) | Tạo sơ đồ kiến trúc/luồng/ERD/Story Mode ra HTML offline độc lập; cấm tự chạy sau khi sửa code |
| `ui-ux-review` | Thêm/sửa form, bảng, modal, tìm kiếm, bộ lọc | Đối soát tokens `design.md`, tìm kiếm tiếng Việt không dấu, responsive mobile/desktop, chống lag/re-render |
| `root-cause-debug` | Sửa lỗi (bugfix), lỗi 4xx/5xx, sai lệch dữ liệu | Tái hiện lỗi, truy nguyên 4 tầng UI → API → Nghiệp vụ → DB trước khi sửa; cấm đoán mò hoặc try-catch rỗng |
| `cross-module-impact` | Sửa hàm/API/schema/store dùng chung liên module | Đánh giá blast radius; bảo vệ các luồng nghiệp vụ phụ thuộc (như PYC, BMGN, Lịch thử nghiệm, KQTN) |
| `database-safety-guard` | Thao tác ghi/sửa/xóa PostgreSQL, Prisma, IndexedDB | Giao dịch nguyên tử, chống race condition, chặn SQL phá hủy (`DROP`, `TRUNCATE`), cấm tự reset DB |
| `sync-conflict` | Đồng bộ offline-first, lỗi HTTP 409/404, outbox | Optimistic locking, CAS, kiểm tra revision, epoch fencing, bảo toàn bản nháp cục bộ |
| `regression-test` | Sau khi sửa bug hoặc thay đổi nghiệp vụ/RBAC | Viết/chạy test tái hiện lỗi, quét biên liên module, kiểm tra phân quyền và stale state |
| `independent-code-review` | Thay đổi phức tạp/rủi ro trung bình–cao trước merge | Review độc lập logic, side-effects, regression kèm bằng chứng test; không duyệt chỉ dựa trên build pass |
| `behavior-validator` | Nghiệm thu tính năng người dùng, form lưu/tải | Anti-cheat probe: Lưu → Reload (F5) → Đối soát DB thực tế; phát hiện lỗi báo thành công giả |
| `shared-branch-sync` | Hoàn thành task trên nhánh riêng / worktree | Chạy test, chiếm Integration Lock (`git-branch-sync.ps1`), merge sạch sẽ về nhánh `main` duy nhất |
| `obsidian-knowledge` | Tra cứu quyết định cũ (Class B/C/D) & ghi bài học | Tìm trích đoạn gọn trong Vault Obsidian; chỉ ghi quyết định/Root Cause đã xác minh sau khi hoàn tất |
| `knowledge-sync` | Cập nhật Rules, Skills hoặc cấu hình đa Agent | Giữ đồng bộ Junctions qua `sync-skills.ps1` & `sync-projects.ps1`, chống nhân bản bản sao cục bộ |
| `agent-handoff` | Bàn giao công việc giữa Codex, Antigravity, Orca | Đóng gói Task Context Package (Mục tiêu, quyết định đã chốt, commit/file đã sửa, việc tiếp theo) |
| `production-readiness` | Khi được phê duyệt đích danh build/deploy prod | Kiểm tra sạch nhánh `main`, lint, typecheck, test suite, bảo toàn Docker volume & PostgreSQL |

- **Quy trình thực thi chuẩn**:
  1. *Trước khi code*: Đọc `AGENTS.md` & mục liên quan `design.md` → Tra `graphify` tìm code sẵn có → Áp dụng `ponytail` / `cross-module-impact` / `database-safety-guard` / `impeccable` tùy tác vụ.
  2. *Sau khi code*: Chạy `regression-test` → `ui-ux-review` / `independent-code-review` / `behavior-validator` khi cần → Tích hợp về `main` qua `shared-branch-sync` → Cập nhật `graphify update .` (nếu đổi cấu trúc lớn).
- **Kỷ luật thi công chống lặp & ngân sách hội thoại (bắt buộc mọi agent/model)**:
  1. *Đọc tối thiểu, có mục tiêu*: Dùng `rg -n "<symbol>"` hoặc `graphify query`/`graphify explain` (chạy từ repo root khi có `graphify-out/graph.json`) để khoanh đúng file/dòng; chỉ đọc dải dòng cần thiết. Không đọc lại cùng file/đoạn quá 2 lần trong một task; cấm đọc `transcript.jsonl` hoặc `steps/*/output.txt` của chính phiên.
  2. *Ngân sách khảo sát & bắt tay sửa sớm*: Tối đa ~20–25 lượt đọc/lệnh khảo sát trước khi chốt plan ngắn (file + dòng + test) và thực hiện sửa đổi đầu tiên; nếu chưa đủ căn cứ thì báo rõ điểm thiếu thay vì đọc lặp vô hạn. Sau compaction chỉ dựa vào checkpoint + đọc đúng vùng cần, không nạp lại đồng loạt docs/skills.
  3. *Skill Gate có thực thi*: Trước khi viết/sửa code hoặc refactor, bắt buộc đọc trực tiếp `ponytail/SKILL.md` (và `graphify/SKILL.md` khi điều hướng code); chọn đúng 1–3 `SKILL.md` sát ngữ cảnh, không nạp cả loạt; kết thúc báo cáo phải ghi `Skills đã kích hoạt: <danh sách>` (hoặc `none — <lý do>`).
  4. *Chờ tác vụ nền không lạc đề*: Khi build/test/deploy chạy nền, chỉ theo dõi `manage_task status` hoặc chờ thông báo rồi làm đúng bước kế tiếp; không mở nhánh điều tra lịch sử migration/docs cũ, không tự tạo file báo cáo rời rạc trái `docs/DOCUMENTATION_RULES.md` (tổng kết trong hội thoại).
  5. *Đồ thị & phát hành*: Chạy `graphify update .` sau thay đổi code đáng kể (không commit `graphify-out/`). Khi deploy Docker có cấu hình `APP_VERSION/BUILD_ID/GIT_REVISION` mặc định `unknown` trong compose, phải truyền đủ các biến này cho cả build args lẫn môi trường `docker-compose up` và kiểm chứng qua `/api/health`; không chạy `prisma migrate deploy`/`db push` trên production khi còn migration cũ pending — chỉ áp migration mới trong phạm vi sau khi xác minh ledger.
<!-- SHARED-AGENT-SKILLS:END -->