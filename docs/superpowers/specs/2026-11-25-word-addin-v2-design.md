# Đặc tả Thiết kế: Microsoft Word Add-in — Văn bản và Thể chế (v2)

**Ngày:** 2026-11-25  
**Kiến trúc:** Phương án 1 — Chia sẻ module thuần & dữ liệu với `web_app/`, Add-in tự chủ trên máy cá nhân (không bắt buộc đăng nhập).  
**SSOT:** [design.md](../../../design.md)

---

## 1. Mục tiêu & Ràng buộc

- Biến Word Add-in tại thư mục gốc (`src/`, `manifest/`) thành giao diện soạn thảo, chuẩn hóa, kiểm tra thể thức và chính tả tiếng Việt hoàn chỉnh ngay trong Microsoft Word Desktop (Windows) và tương thích tối đa với Word Online.
- **Không** làm ảnh hưởng đến hoạt động của `web_app/` (Next.js + SQLite + Google Drive).
- **Không** bắt buộc đăng nhập khi dùng Add-in trên máy cá nhân; cấu hình AI key do người dùng tự nhập cục bộ (tuyệt đối không hardcode key trong mã nguồn). Kết nối Web App ("Mở Web App", đẩy văn bản/đồng bộ tùy chọn) qua URL cấu hình.
- **Tài liệu DOCX thực tế là đối tượng chính**: không dùng HTML giả lập trang A4 thay thế tài liệu Word.

## 2. Đánh giá giới hạn Office.js

| Hạng mục | Khả năng Office.js | Phương án xử lý |
| :--- | :--- | :--- |
| Khổ giấy, căn lề, hướng giấy (`pageSetup`) | Chỉ có từ `WordApiDesktop 1.3` (không có trên Word Online / Word cũ) | Kiểm tra `supportsDesktopPageSetup()`; Word Desktop sửa tự động, Word Online báo cảnh báo rõ + hướng dẫn chỉnh tay |
| Chèn mẫu DOCX (`insertFileFromBase64`) | `Document.insertFileFromBase64(base64, "Replace")` cần `WordApi 1.5` và chỉ an toàn khi tài liệu trống; `Body.insertFileFromBase64` không thay thế header/footer section | Tách rõ 2 hành động: **Tạo văn bản theo mẫu** (chèn DOCX chuẩn) và **Điền vào văn bản hiện tại** (cập nhật Content Controls/trường đang có, không ghi đè nội dung người dùng) |
| Save / Save As native | Office.js không cho phép chặn/can thiệp luồng Save native của Word | Không can thiệp Save/Save As; cung cấp nút kiểm tra trước hoàn tất trong Add-in và nút lưu/đẩy lên Web App (tùy chọn) |
| Ribbon -> Task Pane state | `ExecuteFunction` chạy trong runtime commands tách biệt với React Task Pane | Dùng `localStorage` / `OfficeRuntime.storage` + `Office.addin.showAsTaskpane()` (hoặc fallback dialog) để điều hướng thẳng tới đúng tab Task Pane |

## 3. Thiết kế Ribbon (`manifest/manifest.xml`)

Tab riêng: **Văn bản và Thể chế** (`TabTVCI`), gồm 4 nhóm gọn gàng, không trùng lặp:

1. **Soạn thảo** (`GroupDrafting`):
   - `Tạo văn bản mới` (Menu chọn nhanh Công văn, Tờ trình, Báo cáo, Thông báo, Quyết định, Biên bản, Kế hoạch, Giấy mời, Giấy đề nghị).
   - `Chọn biểu mẫu` (Mở Task Pane tab **Biểu mẫu**).
   - `Soạn thảo bằng AI` (Mở Task Pane tab **Trợ lý AI** chế độ soạn thảo).
   - `Nhập thông tin văn bản` (Mở Task Pane tab **Thông tin văn bản**).
2. **Hiệu chỉnh** (`GroupRefine`):
   - `Viết lại nội dung`, `Điều chỉnh văn phong`, `Rút gọn nội dung`, `Mở rộng nội dung`, `Chuẩn hóa thuật ngữ` (thực thi trên vùng bôi đen hoặc mở preview xác nhận trên Task Pane).
3. **Kiểm tra** (`GroupCheck`):
   - `Kiểm tra chính tả`, `Kiểm tra thể thức`, `Kiểm tra nội dung`, `Chuẩn hóa văn bản` (mở tab **Kiểm tra văn bản** hoặc chạy chuẩn hóa an toàn có Rollback).
4. **Quản lý** (`GroupManage`):
   - `Kho biểu mẫu`, `Lưu văn bản lên hệ thống`, `Mở Web App`, `Thiết lập`.

## 4. Thiết kế Task Pane (5 mục điều hướng trực tiếp)

Thay giao diện chatbot-chỉ-dùng-modal bằng thanh điều hướng 5 mục gọn gàng, responsive cho không gian hẹp (280px–420px):

1. **Biểu mẫu**: Tìm kiếm tiếng Việt không dấu (`vietnamese-search`), lọc theo đơn vị/loại văn bản (đồng bộ đủ danh mục mẫu từ `web_app/src/templates/catalog.ts`), phân biệt mẫu đã xác minh (`verified`) và mẫu cá nhân, 2 nút rõ ràng: **Tạo văn bản theo mẫu** / **Chuyển đổi văn bản đang mở**.
2. **Thông tin văn bản**: Form động theo `form-schema` của mẫu đang chọn, loại bỏ trường trùng lặp (`place` & `NGAY_BAN_HANH` là SSOT), `SearchableSelect` tìm không dấu, `VietnameseDatePicker` định dạng `dd/mm/yyyy`, làm nổi bật trường bắt buộc, đồng bộ 2 chiều với Content Controls trong Word.
3. **Trợ lý AI**:
   - Chế độ **Soạn thảo theo quy trình 7 bước**: Chọn mẫu -> Nhập ý tưởng/ghi chú tự do -> Chọn văn phong (Hành chính, Trang trọng, Khoa học kỹ thuật, Ngắn gọn, Báo cáo lãnh đạo, Trao đổi nội bộ, Tùy chỉnh) -> AI tạo bố cục & nội dung -> Hiệu chỉnh hội thoại -> Xem trước -> Đưa thẳng vào Word (điền Content Controls + Word Styles).
   - Chế độ **Ngữ cảnh đoạn đang chọn**: Viết lại, sửa diễn đạt, văn phong hành chính, rút gọn, mở rộng, tóm tắt, chuyển bảng, chuyển danh sách, kiểm tra lập luận, dịch thuật — luôn hiển thị preview với lựa chọn: Thay thế / Chèn bên dưới / Sao chép / Tiếp tục hiệu chỉnh / Hủy bỏ.
4. **Kiểm tra văn bản**:
   - **Chính tả tiếng Việt**: Tái sử dụng engine từ `web_app/src/spellcheck/` (`nspell` + `vi.aff`/`vi.dic`/`vi-base.txt` + `tvci-dictionary` + `ignore-rules`), phát hiện lỗi chính tả, đánh máy, từ lặp, dấu câu, viết hoa; di chuyển tới vị trí lỗi trong Word, sửa từng lỗi, bỏ qua hoặc thêm từ điển cá nhân; bảo vệ tên riêng, mã hiệu văn bản, thuật ngữ chuẩn.
   - **Thể thức văn bản (NĐ 30/2020/NĐ-CP & quy định đơn vị)**: Phân mức **Lỗi**, **Cảnh báo**, **Đề xuất cải thiện**; sửa từng lỗi hoặc áp dụng sửa an toàn hàng loạt mà không phá bảng biểu, ảnh, Section Break, chữ ký.
   - **Chuyển đổi văn bản có sẵn**: Nhận diện loại văn bản + bóc tách trường thông tin -> cho người dùng xác nhận/sửa các trường chưa chắc chắn -> áp biểu mẫu chuẩn & bảo toàn nội dung.
5. **Thiết lập**: Cấu hình đơn vị mặc định, profile quy tắc, AI provider/model/API key cá nhân, URL Web App, từ điển cá nhân, thông tin phiên bản.
