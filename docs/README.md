# TVCI Word Tools & Document Platform — Documentation Index

Mục lục tài liệu chính thức của repository `TVCI_word_addins`.

> **Quy định bắt buộc:** Trước khi tạo, sửa, di chuyển hoặc lưu trữ tài liệu, đọc và tuân thủ [docs/DOCUMENTATION_RULES.md](DOCUMENTATION_RULES.md). Không tạo file Markdown tùy tiện ở thư mục gốc.

---

## 1. Hướng dẫn AI Agent & Tài liệu Cốt lõi (Thư mục gốc)

- [AGENTS.md](../AGENTS.md) — Chỉ dẫn kỹ thuật và giao thức Superpowers cho Codex và các AI agent.
- [GEMINI.md](../GEMINI.md) — Hướng dẫn và checklist xác minh nhanh cho Antigravity / Gemini.
- [CLAUDE.md](../CLAUDE.md) — Hướng dẫn cho Claude Code.
- [design.md](../design.md) — Single Source of Truth (SSOT) cho kiến trúc, nghiệp vụ, mô hình dữ liệu và UI/UX.
- [README.md](../README.md) — Giới thiệu tổng quan dự án, tính năng MVP, cài đặt và vận hành TVCI Word Tools.

---

## 2. Tài liệu Quy định & Vận hành (`docs/`)

- [DOCUMENTATION_RULES.md](DOCUMENTATION_RULES.md) — Quy tắc quản lý tài liệu và phân loại thư mục.
- [CODEX_MEMORY.md](CODEX_MEMORY.md) — Ghi chú ngữ cảnh lịch sử của Codex.
- [CODEX_WORKLOG.md](CODEX_WORKLOG.md) — Nhật ký công việc lịch sử của Codex.
- [template-audit.md](template-audit.md) — Báo cáo kiểm toán template tự động sinh (`npm run templates:audit`).

### Nghiệm thu (`docs/acceptance/`)
- [acceptance/mvp-word-checklist.md](acceptance/mvp-word-checklist.md) — Checklist kiểm thử nghiệm thu thủ công trong Word Desktop.

### Triển khai & Đóng gói (`docs/deployment/`)
- [deployment/local-client.md](deployment/local-client.md) — Hướng dẫn cài đặt và gỡ bỏ client local trên máy trạm Windows.
- [deployment/client-package.md](deployment/client-package.md) — Hướng dẫn đóng gói sản phẩm phục vụ phân phối client/máy chủ nội bộ.

### Công cụ AI Agent & Skills (`docs/tooling/`)
- [tooling/agent-skills.md](tooling/agent-skills.md) — Hướng dẫn cài đặt, sử dụng và ràng buộc an toàn cho skills (`impeccable`, `graphify`, `doc`, `pdf`, `docx-fidelity`).

### Đánh giá & Thiết kế UI/UX (`docs/ux/`)
- [ux/intelligent-ui-audit-20261016.md](ux/intelligent-ui-audit-20261016.md) — Báo cáo đánh giá UI/UX.
- [ux/a4-canonical-token-coverage-20261019.md](ux/a4-canonical-token-coverage-20261019.md) — Báo cáo độ bao phủ token mẫu văn bản A4.
- [ux/a4-docx-23-visual-review-20261019.md](ux/a4-docx-23-visual-review-20261019.md) — Rà soát trực quan 23 mẫu chuẩn DOCX.
- [ux/a4-docx-canonical-audit-20261016.md](ux/a4-docx-canonical-audit-20261016.md) — Kiểm toán chuẩn hóa OpenXML.
- [ux/a4-docx-integration-acceptance-20261019.md](ux/a4-docx-integration-acceptance-20261019.md) — Nghiệm thu tích hợp DOCX.
- [ux/a4-original-source-evidence-20261016.md](ux/a4-original-source-evidence-20261016.md) — Bằng chứng nguồn gốc tài liệu mẫu gốc.
- [ux/a4-rule-delta-20261016.md](ux/a4-rule-delta-20261016.md) — Sai khác quy tắc thể thức A4.

### Kế hoạch & Đặc tả Superpowers (`docs/superpowers/`)
- `docs/superpowers/specs/` — Các tài liệu đặc tả thiết kế tính năng (`*-design.md`).
  - [word-addin-v2-design.md](superpowers/specs/2026-11-25-word-addin-v2-design.md) — Đặc tả thiết kế Word Add-in v2 (Phương án 1).
- `docs/superpowers/plans/` — Các kế hoạch triển khai chi tiết (`*-plan.md`).
  - [word-addin-v2-plan.md](superpowers/plans/2026-11-25-word-addin-v2-plan.md) — Kế hoạch triển khai 8 giai đoạn Word Add-in v2.
- [web-app-ai-drafting-wizard](superpowers/plans/2026-11-18-web-app-ai-drafting-wizard.md) — Kế hoạch luồng soạn thảo AI năm bước trong web app.
- [user-memory-remove-google-drive-plan](superpowers/plans/2026-11-27-user-memory-remove-google-drive-plan.md) — Kế hoạch tái cấu trúc bộ nhớ cá nhân và loại bỏ Google Drive Memory.

### Bài báo khoa học & Bằng chứng (`docs/article-assets/`)
- [article-assets/ARTICLE_FEATURE_INVENTORY.md](article-assets/ARTICLE_FEATURE_INVENTORY.md)
- [article-assets/FINAL_PRODUCTION_EVIDENCE.md](article-assets/FINAL_PRODUCTION_EVIDENCE.md)
- [article-assets/SCIENTIFIC_ARTICLE_DRAFT.md](article-assets/SCIENTIFIC_ARTICLE_DRAFT.md)
- [article-assets/final/FINAL_ARTICLE_PLAN.md](article-assets/final/FINAL_ARTICLE_PLAN.md)
- [article-assets/final/FINAL_ARTICLE_SOURCE.md](article-assets/final/FINAL_ARTICLE_SOURCE.md)

---

## 3. Lưu trữ Kế hoạch & Tài liệu cũ (`docs/99-archive/`)

- `docs/99-archive/plans/` — Các implementation plans trước đây đã hoàn tất hoặc đóng gói (di chuyển từ thư mục gốc để giảm phân mảnh).

---

## 4. Tài liệu Web App (`web_app/docs/`)

Ứng dụng web độc lập quản lý tài liệu trong `web_app/` gồm:
- `web_app/docs/auth-and-drive-setup.md`
- `web_app/docs/privacy-storage-migration.md`
- `web_app/docs/superpowers/plans/`
