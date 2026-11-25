# AI Drafting Modal Compact & Combobox Implementation Plan

**For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax tracking.

**Goal:** Làm gọn khung modal Soạn thảo AI (5 bước) và nâng cấp các trường biểu mẫu Bước 5 thành combobox chọn nhanh + nhập liệu (`SearchableSelect`, `VietnameseDatePicker`).

**Architecture:** Tái sử dụng `SearchableSelect` (`allowCustomValue`), `VietnameseDatePicker` và `getCatalogOptionsForField` từ `@/templates/administrative-catalogs` trong `AiDraftingWizardModal.tsx`, giữ nguyên `id` và `label` để đảm bảo accessibility và tương thích test.

**Tech Stack:** React 18, TypeScript, Tailwind CSS, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-25-ai-drafting-modal-compact-combobox-design.md`

---

### Task 1: Bổ sung test cho combobox droplist, nhập liệu tự do và datepicker ở Bước 5

**Files:**
- Modify: `web_app/src/components/ai/AiDraftingWizardModal.test.tsx`

- [ ] **Step 1: Thêm test kiểm tra Bước 5 render combobox có droplist cho trường danh mục (`Cơ quan ban hành`, `Địa danh`, `Kính gửi`, `Nơi nhận`) và `VietnameseDatePicker` cho `Ngày ban hành`**
- [ ] **Step 2: Thêm test kiểm tra chọn giá trị từ droplist (`Cơ quan ban hành` / `Địa danh`) và nhập giá trị tùy chỉnh qua combobox, sau đó nhấn "Xác nhận và tạo văn bản" trả về đúng `fields`**
- [ ] **Step 3: Chạy `npx vitest run src/components/ai/AiDraftingWizardModal.test.tsx` và xác nhận test mới FAIL (RED)**

### Task 2: Thu gọn khung modal chung và nâng cấp `renderReviewField` ở Bước 5

**Files:**
- Modify: `web_app/src/components/ai/AiDraftingWizardModal.tsx`

- [ ] **Step 1: Import `SearchableSelect`, `VietnameseDatePicker`, và `getCatalogOptionsForField`**
- [ ] **Step 2: Thu gọn spacing ở Header, Stepper 5 bước, vùng nội dung chính, và Footer của `AiDraftingWizardModal`**
- [ ] **Step 3: Cập nhật Bước 5 dùng lưới 2 cột gọn (`sm:grid-cols-2`) cho trường ngắn và `sm:col-span-2` cho trường dài**
- [ ] **Step 4: Cập nhật `renderReviewField` dùng `VietnameseDatePicker` cho trường ngày (`date` / `NGAY_BAN_HANH` / `NGAY_THANG`) và `SearchableSelect` (`allowCustomValue={field.type !== 'select'}`) cho trường có `getCatalogOptionsForField(...)` hoặc `field.type === 'select'` (trừ `KINH_GUI` nhiều dòng giữ `textarea`)**
- [ ] **Step 5: Chạy `npx vitest run src/components/ai/AiDraftingWizardModal.test.tsx` và xác nhận toàn bộ test PASS (GREEN)**

### Task 3: Kiểm chứng toàn diện

- [ ] **Step 1: Chạy `npm run typecheck`, `npx vitest run src/components/ai/AiDraftingWizardModal.test.tsx`, và `npm run build` trong `web_app`**
