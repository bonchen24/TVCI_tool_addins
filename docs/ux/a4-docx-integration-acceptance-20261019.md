# Acceptance tích hợp A4 → DOCX: canonical IEMM — 2026-10-19

## Kết luận hiện tại

Chưa đạt acceptance end-to-end. Ba DOCX runtime dưới `templates/iemm/` khớp byte với bản trong `canonical_templates/generated/iemm/`, nhưng đều **không có Word content control** (`w:sdt` = 0). Chúng dùng token `{...}` trong nội dung Word, nên luồng điền hiện dựa vào `Word.Body.search` và fallback đoạn văn.

Đối chiếu schema với token cho thấy công văn và tờ trình đơn vị có trường chưa được ánh xạ; các token đó có thể còn nguyên sau khi xuất. Biên bản có ánh xạ tên người ký Chủ trì/Thư ký riêng và test mock đã kiểm tra hai giá trị khác nhau, nhưng chưa xác nhận trên Word thật hoặc DOCX được xuất.

## Phạm vi và cách kiểm tra

- Lần luồng catalog → `insertTemplate` → `getTemplateFormSchema` → nhập/chuẩn hóa dữ liệu → `applyTemplateFormToWord` → `exportCurrentDocumentAsDocx` trong các file nguồn được dẫn bên dưới.
- Đọc trực tiếp OOXML trong ba DOCX canonical và runtime để đếm `w:sdt`, bảng, và token trong `word/document.xml`; đây là kiểm tra DOCX thật, không phải ảnh HTML.
- Chạy hai Jest suite hẹp có sẵn. Các suite dùng mock Office/Word; không giả định mock mô phỏng đầy đủ Word.
- Môi trường không tìm thấy `WINWORD.EXE` hoặc tiến trình Word. Không mở GUI, không chụp screenshot, không chạy full build/production và không phát hành.

## Luồng đã lần theo

1. Catalog chọn các file runtime: `iemm-cv-001` → `05-cong-van-hanh-chinh.docx`, `iemm-to-trinh-noi-bo-001` → `08-to-trinh-cua-don-vi-gui-vien.docx`, `iemm-bb-001` → `09-bien-ban.docx` ([catalog](../../src/templates/catalog.ts#L84)). `insertTemplate` xác minh record trong catalog, tải đúng `source.path` và chèn bytes DOCX qua Word API ([template.service.ts](../../src/word/template.service.ts#L39)).
2. Form chọn schema theo `documentType`; override theo template ID hiện chỉ có cho đơn nghỉ phép, không có schema riêng cho Tờ trình đơn vị ([form-schema.ts](../../src/templates/form-schema.ts#L190)). UI chuẩn hóa dữ liệu rồi gọi `applyTemplateFormToWord` sau bước chèn ([App.tsx](../../src/taskpane/App.tsx#L1004)).
3. Service ưu tiên content control có sẵn. Khi thiếu, nó tìm token schema trực tiếp và một danh sách alias giới hạn bằng `body.search`; sau đó fallback cũ quét `body.paragraphs` để tìm một số placeholder dạng ngoặc vuông/dấu chấm ([form-content-control.service.ts](../../src/word/form-content-control.service.ts#L157), [form-content-control.service.ts](../../src/word/form-content-control.service.ts#L199), [form-content-control.service.ts](../../src/word/form-content-control.service.ts#L238)).
4. Exporter lấy các slice của tài liệu Word hiện tại dưới dạng compressed file, ghép bytes và tải xuống với phần mở rộng `.docx`; exporter không kiểm tra token còn sót lại ([document-export.service.ts](../../src/word/document-export.service.ts#L23)).

## Bằng chứng trên DOCX thật

| Fixture | Runtime và canonical | SHA-256 | `w:sdt` | Bảng trong body | Token đáng chú ý |
|---|---|---|---:|---:|---|
| Công văn | `templates/iemm/05-cong-van-hanh-chinh.docx` = `canonical_templates/generated/iemm/05-cong-van-hanh-chinh.docx` | `96658b734c412a1fb29f72818f0d42a171299aab74a0ac8dbdb09ccbcca5d8c3` | 0 | 3 | `{SO_VAN_BAN}`, `{NGAY_THANG}`, `{KINH_GUI}`, `{NOI_NHAN}`; một số token nằm trong bảng |
| Tờ trình đơn vị | `templates/iemm/08-to-trinh-cua-don-vi-gui-vien.docx` = `canonical_templates/generated/iemm/08-to-trinh-cua-don-vi-gui-vien.docx` | `4266a155da9301b697782038f61d88cfdaaba9f4990109c1beacb7de4376fb5e` | 0 | 2 | Không có dòng số; có `{NGAY_THANG}`, `{KINH_GUI}`, `{CAN_CU_1}`, `{NOI_DUNG}` lặp lại, token chữ ký trong bảng |
| Biên bản | `templates/iemm/09-bien-ban.docx` = `canonical_templates/generated/iemm/09-bien-ban.docx` | `7df580bfaff04595fff9ec8886b54b094f5d9d453ec35833e99690723ab793e1` | 0 | 3 | `{CHU_TRI}`, `{THU_KY}`, `{HO_TEN_CHU_TRI}`, `{HO_TEN_THU_KY}`; hai token họ tên nằm trong bảng chữ ký |

Đếm `w:sdt` trên các XML part thuộc `word/`, không chỉ nhìn render. Các đường dẫn `templates/iemm/` là file runtime mà catalog tải; bằng chứng này không khẳng định file nguồn PLVII ngoài repo có cùng cấu trúc. Provenance hiện ghi các canonical liên quan là `rule-derived` và giữ ID/hash nguồn tham chiếu, không cung cấp binary gốc PLVII trong workspace.

## Kết quả theo fixture

### IEMM Công văn: `KINH_GUI` phải khác `NOI_NHAN`

Schema Công văn có `NOI_NHAN_TRUC_TIEP` (nhãn “Kính gửi”) và `NOI_NHAN` là hai field riêng ([form-schema.ts](../../src/templates/form-schema.ts#L107)). DOCX có hai token riêng `{KINH_GUI}` và `{NOI_NHAN}`. Token `{NOI_NHAN}` được bind trực tiếp; nhưng alias map hiện bind token `{KINH_GUI}` tới `KINH_GUI` hoặc `DOI_TUONG_NHAN`, không gồm `NOI_NHAN_TRUC_TIEP` ([form-content-control.service.ts](../../src/word/form-content-control.service.ts#L157)). Fallback đoạn văn chỉ xử lý placeholder ngoặc vuông/dấu chấm, không thay `{KINH_GUI}` dạng curly braces. Vì vậy dữ liệu Nơi nhận có đường bind, còn Kính gửi có nguy cơ không được thay; hai giá trị không bị gộp nhưng Kính gửi chưa có mapping.

Các mismatch khác trong cùng file: schema dùng `SO_KY_HIEU` và `NGAY_BAN_HANH`, DOCX dùng `{SO_VAN_BAN}` và `{NGAY_THANG}`; không thấy alias tương ứng trong Word service. `{TRICH_YEU}`, `{NOI_DUNG}`, `{NOI_NHAN}` có tên khớp schema.

### IEMM Biên bản: họ tên Chủ trì phải khác họ tên Thư ký

Schema có `HO_TEN_CHU_TRI` và `HO_TEN_THU_KY` riêng; DOCX dùng đúng hai token đó trong bảng chữ ký. `schemaTokenBindings` bind trực tiếp các tag khớp schema, và test mock cung cấp hai tên khác nhau để xác nhận không tráo tên ([form-content-control.test.ts](../../tests/content-controls/form-content-control.test.ts#L155)). Đây là coverage logic token trong mock, chưa phải kết quả Word.

Các field thân biên bản còn mismatch: DOCX dùng `{NGUOI_DU_HOP}` nhưng schema là `THANH_PHAN`; DOCX dùng `{NOI_DUNG}` cho cả diễn biến và kết luận trong khi schema có `NOI_DUNG_DIEN_BIEN` và `KET_LUAN`. Hai field nội dung riêng không được biểu diễn bằng một token đơn nghĩa.

### IEMM Tờ trình đơn vị: không có số văn bản

Catalog xác định đây là mẫu nội bộ không lấy số văn bản và không có khối Nơi nhận mặc định ([catalog.ts](../../src/templates/catalog.ts#L137)). DOCX runtime đúng là không có dòng/token số, nhưng `getTemplateFormSchema` chỉ override theo ID cho đơn nghỉ phép; fixture này nhận schema chung “Tờ trình”, trong đó `SO_KY_HIEU` và `NOI_NHAN` đều required ([form-schema.ts](../../src/templates/form-schema.ts#L133), [form-schema.ts](../../src/templates/form-schema.ts#L220)). Đây là mismatch biểu mẫu: form vẫn yêu cầu số và Nơi nhận dù tài liệu không có vị trí tương ứng.

Token của DOCX còn gồm `{NGAY_THANG}`, `{CAN_CU_1}`, `{NOI_DUNG}` lặp ba lần, `{DON_VI_TRINH}` và các tên/chức danh ký riêng. Schema chung dùng `NGAY_BAN_HANH`, `CAN_CU`, `LY_DO`, `DE_XUAT_KIEN_NGHI`, `NGUOI_KY`; Word service không có alias cho các token trên. Chỉ `{KINH_GUI}` khớp trực tiếp. Không thể chấp nhận fixture này chỉ vì DOCX không hiện số: form hiện vẫn yêu cầu nhập số và nhiều dữ liệu không có mapping tới file.

## Rủi ro Word Search với bảng

Các fixture đặt token cần điền trong bảng. Unit mock mô hình hóa `body.search` bằng cách quét tất cả phần tử test, kể cả “cell”; nó không gọi Word API và không load ba DOCX thật. Microsoft mô tả `Word.Body.search` là search trên scope của Body, còn `Body.paragraphs` không trả paragraph trong table ở requirement set 1.1/1.2 và chỉ gồm chúng từ 1.3. Manifest hiện không khai báo `WordApi` minimum requirement. Vì thế test mock hiện tại không chứng minh hành vi tìm/thay token trong table trên host Word cụ thể; cần E2E để xác nhận.

Nguồn API chính thức: [Word.Body](https://learn.microsoft.com/en-us/javascript/api/word/word.body?view=office-js) và [Word.Range](https://learn.microsoft.com/en-us/javascript/api/word/word.range?view=office-js).

## Test và trạng thái acceptance

Lệnh chạy:

```text
npm test -- --runInBand --runTestsByPath tests/content-controls/form-content-control.test.ts tests/word/template.service.test.ts
```

Kết quả: **2 suite passed, 14 tests passed**. Coverage gồm quy tắc token/alias bằng mock và đường chèn template bằng mock; không gồm Word UI, render pagination trong Word, `body.search` thật trong ô bảng, thao tác save/export thật, hoặc mở lại DOCX sau export.

| Tiêu chí | Trạng thái |
|---|---|
| Xác nhận catalog → đúng runtime DOCX và file canonical cùng bytes | Đạt (OOXML/hash inspection) |
| Công văn điền `KINH_GUI` và `NOI_NHAN` vào hai vị trí độc lập | Chưa đạt: alias `KINH_GUI` thiếu `NOI_NHAN_TRUC_TIEP`; Word E2E pending |
| Biên bản điền họ tên Chủ trì và Thư ký khác nhau | Mock đạt; Word/table/export E2E pending |
| Tờ trình đơn vị không yêu cầu số và chỉ expose field có đích trong template | Chưa đạt: đang dùng schema chung có `SO_KY_HIEU`, `NOI_NHAN` required và nhiều token chưa bind |
| Mở file DOCX xuất từ Word, xác nhận dữ liệu, không còn token bắt buộc và layout thật | **E2E pending** — môi trường không có Word desktop/GUI |

Để đóng E2E, chạy từng fixture trong Word thật với giá trị sentinel khác nhau (`Kính gửi`/`Nơi nhận`; họ tên Chủ trì/Thư ký), áp dụng form, xuất DOCX bằng luồng sản phẩm, mở lại DOCX đã xuất trong Word và kiểm tra nội dung trong cả đoạn văn lẫn ô bảng. Với tờ trình nội bộ, xác nhận form không yêu cầu số văn bản và không sinh dòng số. Không dùng render hoặc screenshot HTML thay cho bước này.
