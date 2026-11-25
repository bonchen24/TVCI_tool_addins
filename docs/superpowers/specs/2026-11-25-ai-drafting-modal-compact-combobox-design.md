# Thiết kế: Làm gọn Modal Soạn thảo AI & Nâng cấp Combobox Bước 5

- **Ngày:** 2026-11-25
- **Phạm vi:** `web_app/src/components/ai/AiDraftingWizardModal.tsx` (và test `AiDraftingWizardModal.test.tsx`)
- **Mục tiêu:** Giảm chiều cao/khoảng trống thừa trong modal Soạn thảo AI để hiển thị gọn gàng hơn trên màn hình laptop/desktop, đồng thời nâng cấp các trường biểu mẫu ở Bước 5 thành combobox có droplist chọn nhanh kết hợp hỗ trợ gõ tìm & nhập liệu tự do.

## 1. Các phương án đã cân nhắc
1. **Hướng 1 (Đã chọn):** Thu gọn bố cục khung modal chung (header, stepper, padding) + nâng cấp toàn bộ trường Bước 5 dùng `SearchableSelect` (`allowCustomValue`) & `VietnameseDatePicker` từ `@/templates/administrative-catalogs` và `@/components/ui/*`; giữ nguyên `<select>` gọn ở Bước 1–4.
   - *Ưu điểm:* Tái sử dụng 100% component đã kiểm chứng ở `Sidebar.tsx`, diff gọn, không phá vỡ luồng/test Bước 1–4.
2. **Hướng 2:** Thay cả `<select>` ở Bước 1, 2, 4 bằng `SearchableSelect`.
   - *Nhược điểm:* Dư thừa ở Bước 1 (đã có ô tìm kiếm + lưới card) và tăng rủi ro ảnh hưởng test hiện có.

## 2. Chi tiết thay đổi

### 2.1. Làm gọn khung modal chung (Bước 1–5)
- **Header:** Giảm padding (`px-4 py-2.5 sm:px-5`), thu gọn mô tả phụ thành 1 dòng ngắn.
- **Stepper 5 bước:** Thu nhỏ padding (`py-1.5`), badge gọn hơn để tiết kiệm chiều cao dọc.
- **Vùng nội dung & Footer:** Giảm padding (`px-4 py-3 sm:px-5 sm:py-3.5`) và khoảng cách giữa các block (`space-y-3`).

### 2.2. Nâng cấp Bước 5 (Xác nhận trường & đưa vào biểu mẫu A4)
- **Droplist + Nhập liệu (`SearchableSelect`):**
  - Với mọi trường khớp `getCatalogOptionsForField(field.id, field.tag, field.options)` (`CO_QUAN_BAN_HANH`, `CO_QUAN_CHU_QUAN`, `SO_KY_HIEU`, `DIA_DANH`, `CHUC_VU_NGUOI_KY`, `DON_VI`, `LOAI_VAN_BAN`, `NOI_NHAN`, `KINH_GUI`...) hoặc `field.type === 'select'`: dùng `SearchableSelect` với `allowCustomValue={field.type !== 'select'}`.
  - Cho phép bấm chọn nhanh từ droplist, gõ lọc tiếng Việt (có dấu/không dấu), hoặc nhập giá trị mới và nhấn Enter / chọn "Dùng giá trị ...".
  - Lưu ý `KINH_GUI`: nếu giá trị hiện tại là nhiều dòng (`value.includes('\n')`), giữ `<textarea>` để tránh mất dòng; nếu 1 dòng hoặc rỗng, dùng `SearchableSelect` (`allowCustomValue={true}`) để chọn nhanh hoặc gõ nhập.
- **Trường ngày (`VietnameseDatePicker`):**
  - Với `field.type === 'date'` hoặc `NGAY_BAN_HANH` / `NGAY_THANG`: dùng `VietnameseDatePicker` (hỗ trợ chọn lịch nhanh và gõ `dd/mm/yyyy`), truyền `place` lấy từ `state.fields?.DIA_DANH`.
- **Bố cục 2 cột gọn cho form trường (Step 5):**
  - Trong khung "Trường thông tin biểu mẫu", xếp các trường ngắn (`SO_KY_HIEU`, `DIA_DANH`, `NGAY_BAN_HANH`, `CHUC_VU_NGUOI_KY`, `NGUOI_KY`...) theo lưới `sm:grid-cols-2 gap-2.5`, còn các trường dài (`CO_QUAN_BAN_HANH`, `CO_QUAN_CHU_QUAN`, `TRICH_YEU`, `KINH_GUI`, `NOI_NHAN`, `textarea`/`repeatable`) chiếm `sm:col-span-2`.
  - Rút gọn helper text dài, giữ nguyên các lưu ý quan trọng (`NGAY_BAN_HANH`, `SO_KY_HIEU`) dạng gọn 1 dòng hoặc `title`/placeholder.
  - Khung "Xem trước nội dung thân văn bản" mở rộng `max-h-[26rem]` cân đối với cột trái.

## 3. Tiêu chí kiểm chứng
- `SearchableSelect` và `VietnameseDatePicker` giữ đúng `id` / `aria-label` để `getByLabelText(...)` trong test và screen reader hoạt động chính xác.
- Vitest (`AiDraftingWizardModal.test.tsx`), `npm run typecheck`, `npm run build` đều pass.
