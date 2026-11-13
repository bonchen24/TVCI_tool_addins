# Kế Hoạch Khôi Phục Modal AI Soạn Thảo Nhiều Bước và Hoàn Thiện UI/UX TVCI Word Tools

> **Trạng thái:** DỰ THẢO KẾ HOẠCH (Chờ phê duyệt — Không tự ý sửa code sản phẩm).  
> **Ngày lập:** 12/11/2026  
> **Phạm vi:** `TVCI_word_addins` (Microsoft Word Add-in Office.js, React, TypeScript).  
> **Tài liệu SSOT liên quan:** `design.md` (§§4.1–4.4, 6.2–6.3, 8.1, 10, 14), `manifest/manifest.xml`.

---

## I. Tóm Tắt Hiện Trạng & Vị Trí Thành Phần

Qua khảo sát codebase thực tế, chức năng Modal Soạn thảo AI **vẫn tồn tại đầy đủ trong mã nguồn**, không bị xóa mất nhưng bị cô lập khỏi luồng sử dụng thông thường:

1. **Component Modal:** `src/taskpane/components/SmartDraftingModal.tsx`
   - Đã được triển khai hoàn chỉnh với quy trình **3 bước** (`StepNumber = 1 | 2 | 3`).
   - Có tích hợp bộ lọc đơn vị (Tất cả, TVCI, IEMM, Đảng), tìm kiếm tiếng Việt chuẩn hóa, nhập yêu cầu & trường schema, AI prompt pills (Chuẩn NĐ30, Trang trọng, Soát lỗi, Rút gọn, Làm rõ ý), bóc tách dữ kiện (`segmentDraftIntoFormValues`), xem/sửa dự thảo, và nút xác nhận trước khi điền Word.
2. **Component Wrapper:** `src/taskpane/App.tsx`
   - Import và khai báo `<SmartDraftingModal isOpen={activeModal === "smart_draft"} ... />` tại dòng 1983.
   - Chú thích tại dòng 1982 ghi nhầm: `{/* MODAL 8: Soạn Thảo AI (5 bước chuẩn thể thức) */}`.
3. **Office Ribbon:** `manifest/manifest.xml`
   - Nút `SmartDraftingButton` nằm trong Tab `TVCI`, Group `GroupAi` (AI TRỢ LÝ), nhãn "Soạn thảo AI", gọi function `openSmartDraftingDialog`.
4. **Bộ Điều Phối Dialog:** `src/commands/commands.ts` & `src/commands/dialog.ts`
   - `openSmartDraftingDialog` gọi `openOfficeDialog("smart_draft")`.
   - `openOfficeDialog` mở cửa sổ nổi Office Dialog với URL `dialog.html?view=smart_draft&dialog=1`.
5. **Kiểm Thử:** `tests/taskpane/smart-drafting-modal.test.tsx` và `tests/commands/command-mapping.test.ts` đang PASS.

---

## II. Nguyên Nhân Gốc Khiến Người Dùng Không Thấy Hoặc Không Mở Được

Đã xác minh qua mã nguồn và kiến trúc hệ thống, tồn tại **4 nguyên nhân chính**:

1. **Hiểu lầm về vị trí truy cập (Discoverability Gap giữa Task Pane và Ribbon):**
   - Người dùng thường mở thanh bên Task Pane và tìm chức năng "Soạn thảo AI từng bước" tại Task Pane.
   - Tuy nhiên, trong Task Pane hiện chỉ có `AiTaskpaneView` (khung chat tự do) và biểu mẫu điền form. `SmartDraftingModal` **bị cô lập hoàn toàn bên trong nhánh `if (isDialog) { return (...) }`** của `src/taskpane/App.tsx`.
   - Trong Task Pane, `activeModal` bị cố định là `"none"` (dòng 540–543: *“In Task Pane mode: strictly keep activeModal as none”*). Không có bất kỳ nút bấm nào trên Task Pane hoặc Kho Biểu Mẫu để kích hoạt `SmartDraftingModal`.
2. **Lỗi bất đồng bộ và đóng ngữ cảnh sớm tại Ribbon Command:**
   - Trong `src/commands/commands.ts` (`runDialogCommand`), lệnh `event.completed()` được gọi đồng bộ ngay lập tức trong khối `finally` trước khi `openOfficeDialog` và `Office.context.ui.displayDialogAsync` kịp hoàn tất bắt tay với Word host.
   - Trên Word Desktop Windows, việc gọi `event.completed()` quá sớm có thể làm ngắt background context của add-in khiến cửa sổ dialog không kịp hiển thị hoặc bị đóng ngầm.
3. **Thiếu xử lý phản hồi lỗi trực quan cho người dùng:**
   - Nếu `displayDialogAsync` thất bại (do lỗi HTTPS certificate self-signed cổng 38473, lỗi Office 12007 do dialog cũ chưa đóng hết, hoặc lỗi domain), `dialog.ts` chỉ ghi log ra console và gọi API log ngầm mà **không hiển thị bất kỳ thông báo lỗi nào trên giao diện Word**. Người dùng bấm nút trên Ribbon nhưng thấy "im lặng", tưởng chức năng bị hỏng hoặc biến mất.
4. **Sự không nhất quán giữa `getInitialDialogModal()` và `handleViewParam()`:**
   - Trong `src/taskpane/App.tsx` (dòng 546–576), hàm `handleViewParam` bên trong `useEffect` bắt các tham số URL như `settings`, `inspect`, `template`, `builder`, `knowledge`... nhưng **hoàn toàn bỏ quên trường hợp `smart_draft`**. Mặc dù `getInitialDialogModal()` khởi tạo ban đầu đúng, việc thiếu case này trong lifecycle khiến modal dễ bị xung đột state nếu có điều hướng tiếp theo.

---

## III. Đối Chiếu Lịch Sử: Vì Sao Có Sự Không Thống Nhất Giữa 3 Bước và 5 Bước?

- **Truy vết đặc tả lịch sử:**
  - Trong tài liệu `docs/superpowers/specs/2026-09-17-assistant-ux-knowledge-suite-design.md` và `docs/superpowers/specs/2026-09-20-ux-ui-3-tier-redesign-design.md`, **quy trình 5 bước thực chất là thiết kế dành cho `TemplateWizardModal` (Wizard tạo biểu mẫu mới từ Word/DOCX)** (Bước 1: Chọn nguồn -> Bước 2: Thông tin -> Bước 3: Đánh dấu tags -> Bước 4: Validate OpenXML -> Bước 5: Lưu).
  - Khi triển khai `SmartDraftingModal`, tác giả đã đặt chú thích nhầm tại `App.tsx:1982` là *“5 bước chuẩn thể thức”*, nhưng mã nguồn thực tế và file test `smart-drafting-modal.test.tsx` ngay từ đầu đã được thiết kế và kiểm thử thành công theo **3 bước**.
- **Đánh giá kiến trúc UX (Nên giữ 3 bước hay chuyển sang 5 bước?):**
  - Đề xuất 5 giai đoạn nghiệp vụ nêu trong yêu cầu:
    - *Giai đoạn 1:* Chọn loại văn bản & quy chuẩn (NĐ30, TVCI, IEMM, Đảng).
    - *Giai đoạn 2:* Chọn mẫu văn bản.
    - *Giai đoạn 3:* Cung cấp nội dung & dữ kiện theo schema.
    - *Giai đoạn 4:* AI hỗ trợ soạn thảo.
    - *Giai đoạn 5:* Rà soát & điền vào Word.
  - **Khuyến nghị kiến trúc UX:** **GIỮ NGUYÊN GIAO DIỆN 3 BƯỚC** nhưng tích hợp đầy đủ 5 giai đoạn nghiệp vụ:
    - **Bước 1 (Giai đoạn 1 + 2):** Chọn quy chuẩn & Chọn mẫu văn bản trên cùng 1 màn hình trực quan (lọc tab đơn vị + tìm kiếm không dấu + thẻ mẫu). Tách làm 2 bước riêng sẽ làm tăng số lần click không cần thiết.
    - **Bước 2 (Giai đoạn 3 + 4):** Nhập yêu cầu & Dữ kiện schema, kết hợp trực tiếp thanh công cụ prompt AI ("Chuẩn NĐ30", "Trang trọng", "Soát lỗi"...) và nút "Tạo dự thảo bằng AI". Người dùng thấy dữ kiện và kết quả AI tương hỗ nhau ngay tại màn hình này.
    - **Bước 3 (Giai đoạn 5):** Xem lại toàn bộ dự thảo, chỉnh sửa trực tiếp, kiểm tra trường bắt buộc, đối chiếu dữ kiện và bấm "Xác nhận và điền vào Word".
  - **Kết luận:** Giữ 3 bước giúp giao diện gọn, tiết kiệm thao tác, tránh tình trạng "wizard quá dài gây mệt mỏi" (wizard fatigue).

---

## IV. Nghiên Cứu 5 Video Tham Khảo (Báo Cáo Giới Hạn)

> [!IMPORTANT]
> **Báo cáo giới hạn:** Trong workspace hiện tại không có tệp video (`.mp4`, `.webm`, v.v.) hoặc liên kết video ngoài được đính kèm. Theo đúng nguyên tắc trung thực tuyệt đối, hệ thống **không tự khẳng định đã xem hoặc phân tích đầy đủ hình ảnh video**.
> Dưới đây là đối chiếu dựa trên các tiêu chí nghiệp vụ do người dùng mô tả và mã nguồn hiện hành:

| Chức năng nghiệp vụ | Mô tả yêu cầu từ tham khảo | Hiện trạng TVCI Word Tools | Đánh giá | Đề xuất khôi phục & cải tiến |
| :--- | :--- | :--- | :--- | :--- |
| **Soạn thảo AI nhiều bước** | Wizard từng bước có AI hỗ trợ văn phong, soát lỗi, trích xuất dữ kiện | Đã có trong `SmartDraftingModal.tsx` (3 bước) | Bị ẩn trong Task Pane, chỉ mở từ Ribbon nhưng có nguy cơ lỗi async | Mở thêm điểm kích hoạt từ Task Pane; sửa lỗi async Ribbon; giữ 3 bước |
| **Chọn quy chuẩn** | Lựa chọn NĐ30, Đảng, TVCI, IEMM | Có bộ lọc tab `ALL`, `TVCI`, `IEMM`, `DANG` trong modal và profile | Đã có, hoạt động tốt | Bổ sung nhãn hiển thị quy chuẩn rõ ràng cho từng loại mẫu |
| **Chọn biểu mẫu & tìm kiếm** | Lọc theo đơn vị, tìm kiếm tiếng Việt không dấu | Hàm `searchTemplates` đã chuẩn hóa diacritics Unicode | Hoạt động tốt | Giữ nguyên và bổ sung phím tắt Enter để chọn nhanh |
| **Kiểm tra thể thức & Chuẩn hóa** | Kiểm tra lề A4, font TNR, giãn dòng, căn lề, bảng biểu | Đã có bộ quy tắc `document-inspection`, `rules-table`, `page-formatting` | Đã có trên Ribbon và Task Pane | Bảo đảm không áp dụng cào bằng giữa văn bản hành chính và văn bản Đảng |
| **Xem trước & Điền DOCX** | Xem trước dữ kiện, điền vào Word bảo toàn OpenXML | Dùng `form-content-control.service.ts` và `insertTemplate` | Đã có kiểm thử tự động | Bảo toàn Content Controls; phân định "Tạo văn bản theo mẫu" vs "Điền vào văn bản hiện tại" |

---

## V. Đánh Giá Rủi Ro Đối Với Word, DOCX và Dữ Liệu Người Dùng

1. **Rủi ro phá vỡ OpenXML / Layout DOCX:**
   - Khi chèn mẫu DOCX hoặc cập nhật Content Controls, nếu thao tác trực tiếp lên DOM Word không qua Content Control tag chuẩn, có thể làm vỡ định dạng bảng, đường kẻ phân cách hoặc thụt lề chuẩn NĐ30.
   - *Biện pháp kiểm soát:* Chỉ ghi dữ liệu vào các Content Control đã được định danh (`tag`). Không bao giờ tự ý ghi đè toàn bộ nội dung tài liệu nếu người dùng chọn chế độ "Điền vào văn bản hiện tại".
2. **Rủi ro AI tự bịa thông tin (AI Hallucination):**
   - AI có thể tự sinh số hiệu, ngày tháng, tên người ký hoặc căn cứ pháp lý không có thật.
   - *Biện pháp kiểm soát:* Tuân thủ triệt để SSOT `design.md §4.4`: System prompt cấm tự bịa dữ kiện; trường nào người dùng chưa cung cấp phải để trống; người dùng bắt buộc phải xem và bấm nút xác nhận ở Bước 3 trước khi ghi vào Word.
3. **Rủi ro cô lập môi trường làm việc dirty:**
   - Workspace hiện có nhiều thay đổi chưa commit trên `src/taskpane/App.tsx`, `src/word/form-content-control.service.ts`, `design.md` và các nhánh teamwork.
   - *Biện pháp kiểm soát:* Tuyệt đối không `git restore` hoặc làm mất các thay đổi dở dang của task khác; mọi chỉnh sửa chỉ tập trung đúng điểm nối cần sửa (surgical change).

---

## VI. Kế Hoạch Triển Khai Chi Tiết (P0 / P1 / P2)

### Giai Đoạn P0: Khôi Phục Điểm Truy Cập & Đảm Bảo Luồng Mở Modal (Ưu tiên cao nhất)

- **Mục tiêu:** Người dùng mở được Modal Soạn thảo AI từ cả Ribbon lẫn Task Pane mà không gặp lỗi.
- **Các hạng mục thực hiện:**
  1. **Khắc phục lỗi Ribbon command async (`src/commands/commands.ts`):**
     - Sửa `runDialogCommand` để chờ `openOfficeDialog` phản hồi hoặc hoàn tất đăng ký trước khi gọi `event.completed()`.
  2. **Bổ sung điểm truy cập trực quan trên Task Pane (`src/taskpane/App.tsx` & `AiTaskpaneView.tsx`):**
     - Thêm nút hành động nổi bật: `[ ✨ Soạn thảo AI theo mẫu ]` ngay trên thanh công cụ/header của Task Pane và trong danh mục thao tác nhanh.
     - Cho phép Task Pane kích hoạt `openOfficeDialog("smart_draft")` (hoặc mở modal trực tiếp nếu cấu hình cho phép).
  3. **Đồng bộ tham số URL `smart_draft` trong `App.tsx`:**
     - Bổ sung case `smart_draft` vào `handleViewParam` trong `useEffect` để bảo đảm tính bền vững của vòng đời React.
  4. **Bổ sung thông báo lỗi trực quan:**
     - Nếu `displayDialogAsync` gặp lỗi (mã 12007, SSL, domain), hiển thị thanh thông báo lỗi rõ ràng để người dùng biết nguyên nhân thay vì im lặng.

### Giai Đoạn P1: Hoàn Thiện UI/UX & Tối Ưu Hóa 3 Bước Soạn Thảo

- **Mục tiêu:** Trải nghiệm soạn thảo mượt mà, nhập liệu nhanh, đúng quy cách hành chính.
- **Các hạng mục thực hiện:**
  1. **Tối ưu hóa Bước 1 (Chọn mẫu):**
     - Cải tiến giao diện chọn đơn vị ban hành (TVCI, IEMM, Đảng), hiển thị rõ thể loại văn bản.
     - Đảm bảo tìm kiếm tiếng Việt không dấu hoạt động mượt mà, hỗ trợ phím mũi tên và Enter.
  2. **Tối ưu hóa Bước 2 (Nhập liệu & Trợ lý AI):**
     - Giữ nguyên các prompt pills hữu ích ("Chuẩn NĐ30", "Trang trọng hơn", "Soát lỗi chính tả", "Rút gọn súc tích", "Làm rõ ý").
     - Hỗ trợ định dạng ngày tháng chuẩn `dd/mm/yyyy` tự động thêm dấu gạch chéo.
     - Giữ quy tắc phân định rõ trường bắt buộc và trường tùy chọn.
  3. **Tối ưu hóa Bước 3 (Rà soát & Điền vào Word):**
     - Trình bày rõ ràng 2 tùy chọn:
       - **Tạo văn bản theo mẫu:** Chèn tệp DOCX mẫu chuẩn hoàn chỉnh vào Word.
       - **Điền vào văn bản hiện tại:** Chỉ ánh xạ các trường dữ liệu vào các Content Controls đang mở.
     - Làm rõ thông báo nếu còn thiếu trường bắt buộc.

### Giai Đoạn P2: Chuẩn Hóa Biểu Mẫu DOCX & Kiểm Thử Parity

- **Mục tiêu:** Bảo toàn 100% định dạng OpenXML, A4 và quy cách hành chính khi ghi vào Word.
- **Các hạng mục thực hiện:**
  1. Viết bộ kiểm thử hồi quy cho việc mở dialog và hoàn tất smart draft qua `SmartDraftDialogBridge`.
  2. Kiểm tra tính tương thích giữa Content Control tags của 23 biểu mẫu canonical với schema của `SmartDraftingModal`.
  3. Chạy toàn bộ các lệnh nghiệm thu:
     - `npm run typecheck`
     - `npm test`
     - `npm run build`
     - `npm run validate-manifest`

---

## VII. Kịch Bản Kiểm Thử & Tiêu Chí Nghiệm Thu

1. **Kiểm thử Mở Modal:**
   - [ ] Bấm nút "Soạn thảo AI" trên Ribbon Word: Cửa sổ nổi mở lên ngay lập tức, hiển thị Bước 1.
   - [ ] Bấm nút "Soạn thảo AI theo mẫu" trên Task Pane: Mở đúng giao diện soạn thảo.
2. **Kiểm thử Luồng 3 Bước:**
   - [ ] Chọn biểu mẫu (ví dụ: Công văn TVCI) -> Chuyển sang Bước 2.
   - [ ] Nhập yêu cầu, bấm "Chuẩn NĐ30" -> AI sinh dự thảo đúng văn phong công vụ, không bịa thông tin.
   - [ ] Chuyển sang Bước 3: Xem lại dự thảo, chỉnh sửa được nội dung.
   - [ ] Bấm "Quay lại" ở bất kỳ bước nào: Dữ liệu đã nhập không bị mất.
3. **Kiểm thử Ghi Vào Word & DOCX Parity:**
   - [ ] Bấm "Xác nhận và điền vào Word": Dữ liệu điền chính xác vào các Content Controls tương ứng (`SO_KY_HIEU`, `TRICH_YEU`, `NOI_DUNG`, `NGUOI_KY`, `NOI_NHAN`).
   - [ ] Cấu trúc tài liệu (khổ A4, bảng biểu, căn lề, khoảng cách dòng) được giữ nguyên vẹn 100%.

---

## VIII. Phương Án Rollback

- Nếu việc can thiệp vào `src/commands/commands.ts` hoặc `src/taskpane/App.tsx` gây lỗi hồi quy đối với các lệnh Ribbon khác:
  - Chỉ rollback đúng các hunk/dòng mã mới thêm cho P0.
  - Tuyệt đối không revert toàn bộ file hoặc chạm vào các thay đổi uncommitted có sẵn của task khác.
