# Documentation Governance Rules

Quy định chung cho toàn bộ tài liệu trong repository `TVCI_word_addins`. Mọi AI Agent (Codex, Antigravity/Gemini, Claude Code, subagents) và thành viên dự án phải tuân thủ tài liệu này.

## 1. 10 Quy tắc bắt buộc

1. **Không tạo file Markdown mới ở thư mục gốc**, ngoại trừ danh sách file được cho phép ở Mục 2.
2. **Tìm kiếm trước khi tạo**: Trước khi tạo tài liệu mới, phải kiểm tra `docs/README.md` và các tài liệu hiện có để tránh trùng lặp.
3. **Ưu tiên cập nhật tài liệu hiện có** thay vì tạo tài liệu mới cho cùng một chủ đề.
4. **Phân loại đúng thư mục**: Tài liệu mới phải được đặt đúng vào thư mục chức năng tương ứng trong `docs/` (xem Mục 3).
5. **Không tạo báo cáo hàng loạt**: Không tự ý tạo các file `SUMMARY.md`, `COMPLETE.md`, `REPORT.md`, `ANALYSIS.md`, `implementation_plan*.md` ở root hoặc `docs/` sau mỗi tác vụ.
6. **Báo cáo ngắn trình bày trực tiếp trong hội thoại**: Chỉ lưu thành file Markdown khi tài liệu có giá trị sử dụng lâu dài hoặc được người dùng yêu cầu rõ ràng.
7. **`design.md` là nguồn chuẩn thiết kế (SSOT)**: Tiếp tục tuân thủ quy tắc sử dụng và cập nhật `design.md` trong `AGENTS.md` (chỉ đọc/cập nhật khi thay đổi kiến trúc, nghiệp vụ hoặc quyết định thiết kế lâu dài).
8. **Lưu trữ có kiểm soát, không tự ý xóa**: Tài liệu lỗi thời hoặc kế hoạch đã hoàn tất được chuyển vào `docs/99-archive/` thay vì xóa mất lịch sử.
9. **Đồng bộ mục lục**: Cập nhật `docs/README.md` khi thêm, di chuyển, đổi tên hoặc lưu trữ tài liệu.
10. **Giữ liên kết với codebase**: Khi thay đổi đường dẫn tài liệu hoặc cấu trúc mã nguồn được tham chiếu, phải cập nhật lại các liên kết liên quan để tránh tài liệu sai lệch với triển khai thực tế.

## 2. Danh sách file Markdown được phép ở thư mục gốc

- **Tài liệu cốt lõi & hướng dẫn AI Agent**:
  - `AGENTS.md`
  - `GEMINI.md`
  - `CLAUDE.md`
  - `design.md`
  - `README.md`
- **Tài liệu legacy/vận hành đang được code hoặc test tham chiếu** *(không tạo thêm file mới theo mẫu này ở root)*:
  - `PROJECT.md`
  - `PROJECT_MEMORY.md`
  - `README_DEPLOYMENT.md`
  - `TEST_INFRA.md`
  - `TEST_READY.md`

## 3. Cấu trúc thư mục `docs/`

Sử dụng các thư mục hiện có của dự án và phân loại chuẩn cho tài liệu mới:

- `docs/README.md` — Mục lục tổng hợp toàn bộ tài liệu.
- `docs/DOCUMENTATION_RULES.md` — Nguồn quy định quản lý tài liệu (file này).
- `docs/acceptance/` — Checklist nghiệm thu thủ công (`mvp-word-checklist.md`).
- `docs/deployment/` — Hướng dẫn cài đặt, đóng gói và triển khai (`local-client.md`, `client-package.md`).
- `docs/tooling/` — Tài liệu công cụ & skills cho AI Agent (`agent-skills.md`).
- `docs/ux/` — Báo cáo kiểm tra UI/UX và A4 canonical audit.
- `docs/superpowers/specs/` & `docs/superpowers/plans/` — Spec thiết kế và implementation plan theo quy trình Superpowers.
- `docs/article-assets/` — Tài liệu và bằng chứng bài báo khoa học *(giữ nguyên cấu trúc hiện có)*.
- `docs/template-audit.md` — Báo cáo kiểm toán template tự động sinh bởi `scripts/generate-template-audit.mjs`.
- `docs/99-archive/` — Lưu trữ kế hoạch và tài liệu cũ không còn dùng trực tiếp.

*(Các file nội bộ của `web_app/` như `web_app/docs/` tiếp tục nằm trong phạm vi `web_app/`.)*

## 4. Kiểm tra tự động

Chạy kiểm tra tài liệu nhẹ bằng lệnh:

```bash
npm run docs:check
```

Script `scripts/check-docs.mjs` kiểm tra:
- File `.md` mới đặt sai vị trí ở thư mục gốc.
- Sự tồn tại của `docs/DOCUMENTATION_RULES.md`, `docs/README.md` và chỉ dẫn governance trong `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`.
- Liên kết nội bộ bị hỏng trong các file tài liệu chính.
