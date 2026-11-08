# Kiểm tra trực quan 23 biểu mẫu DOCX A4 — 2026-10-19

## Kết quả

- **Đã mở và xem bằng mắt: 23/23 biểu mẫu, 23/23 trang canonical.** Mỗi PNG trang được xem trong contact sheet; các trang có lỗi được mở riêng ở độ phân giải đầy đủ để xem vùng đầu trang, trích yếu và chữ ký.
- Đã render lại 23 DOCX canonical thành PDF và PNG bằng LibreOffice **26.2.5.2**. Mỗi mẫu hiện render thành 1 trang A4; kiểm tra hình học trong pipeline đạt 23/23. Kết quả hình học không được dùng thay cho phần xem bằng mắt.
- Render cache cũ trong `qa/canonical-template-reports/visual.json` có SHA-256 DOCX khớp bản hiện tại ở **23/23** mẫu. Kết quả xem trong báo cáo này dùng bản render mới.
- Đã render và xem 5 stress fixture; nội dung Unicode đã được dựng lại sau khi loại bỏ một lượt fixture lỗi mã hóa. Có fixture báo cáo 3 trang, biên bản hai người ký 2 trang, và tờ trình đơn vị không có dòng số.
- Không ghi nhận P0. Các lỗi P1 tập trung ở trích yếu bị ép thành nhiều dòng hẹp, dòng số/ký hiệu bị gãy, nhãn người ký bị vỡ hoặc tách trang, và token cơ quan chủ quản còn lộ trong mẫu TKV.

## Phương pháp và giới hạn

LibreOffice chuyển từng DOCX sang PDF; pipeline raster hóa đủ trang ở 1.5× thành PNG. Tôi mở contact sheet theo nhóm IEMM, TVCI và TKV bằng trình xem ảnh của môi trường; mỗi contact sheet gồm toàn trang, và mở ảnh PNG riêng cho các vùng có vấn đề. Các vùng được soát gồm hai khối đầu trang, quốc hiệu/tiêu ngữ và gạch, số/ký hiệu, tiêu đề/trích yếu, thân bài, nơi nhận, chữ ký, chân trang và số trang.

Thư mục QA tạm, không nằm trong Git:

`C:\Users\HungX\AppData\Local\Temp\tvci-a4-visual-audit-20261019-4a4c701b8d454dcd8770bae4ffb7356a`

- Canonical PDF: `pdf/`; PNG trang: `images/{template-key}-page-1.png`.
- Contact sheet đã xem: `contact-sheets/iemm-01.png` đến `iemm-05.png`, `contact-sheets/tvci.png`, `contact-sheets/tkv.png`.
- Stress fixture DOCX/PDF/PNG/index: `fixtures/docx/`, `fixtures/pdf/`, `fixtures/images/`, `fixtures/index.html`.
- PNG và PDF không được chép vào repo.

Các mẫu IEMM thông thường có khối trái Tập đoàn Than - Khoáng sản Việt Nam rồi Viện Cơ khí Năng lượng và Mỏ - Vinacomin; khối phải có quốc hiệu và tiêu ngữ. Không có hình quốc huy trong các ảnh render. Do tên Viện chiếm nhiều dòng, gạch dưới ở khối trái chỉ nằm dưới dòng “VINACOMIN”; gạch dưới tiêu ngữ nằm dưới khối bên phải. Cả hai khối bắt đầu gần cùng cao độ nhưng khối trái kéo dài thấp hơn. Footer IEMM xuất hiện ở giữa cuối trang dưới dạng chữ nghiêng `Mẫu văn bản Viện Cơ khí Năng lượng và Mỏ - Vinacomin`; footer nhất quán, không bị cắt, nhưng chưa được xác nhận với bản gốc. Những mẫu cá nhân/nội bộ ghi riêng trong bảng không có đủ cả hai khối.

Các binary PLIV và PLVII không có trong workspace hiện tại và trong phiên này không có công cụ Drive để mở chúng. File [bằng chứng nguồn ngày 2026-10-16](a4-original-source-evidence-20261016.md) ghi Drive ID/hash và phạm vi đã đọc trước đó; ghi nhận đó không phải lượt mở bản gốc trong audit này. QĐ 731 có hash trong hồ sơ nhưng nội dung chưa được xác minh; QĐ 1456/2026 cũng chỉ có ghi nhận một phần trang 1. Vì vậy báo cáo **không chấm mẫu nào là đã khớp bản gốc** và không kết luận footer là sai quy chuẩn.

## Bảng xem 23 mẫu

`YES` nghĩa là PNG thật đã được mở và nhìn. Tất cả 23 file có 1 trang trong lần render mới. Trang 1 không có số trang hiển thị; footer/đánh số được ghi theo ảnh quan sát. Evidence là tên PNG trong thư mục QA tạm ở trên.

| ID | File canonical | Trang / render / xem mắt | Ghi nhận trực quan từ đầu đến cuối trang; mức | Evidence PNG |
|---|---|---|---|---|
| IEMM-01 | `iemm/01-quyet-dinh-ca-biet.docx` | 1 / PASS / YES | Đầu IEMM theo baseline §2; trái TKV–Viện nhiều dòng, phải quốc hiệu/tiêu ngữ gọn hơn. Có số/ký hiệu và ngày; “QUYẾT ĐỊNH” cùng trích yếu một dòng. Căn cứ và ba điều khoản tách rõ; Nơi nhận trái, một vùng ký phải. Footer IEMM, không số trang. Khoảng trắng nửa dưới lớn do nội dung mẫu ngắn; **P2**. | `images/iemm-quyet-dinh-ca-biet-page-1.png` |
| IEMM-02 | `iemm/02-quyet-dinh-ban-hanh-van-ban.docx` | 1 / PASS / YES | Đầu theo baseline §2. Số/ký hiệu và ngày nằm hai phía; tiêu đề, dòng “Về việc ban hành…” một dòng. Ba điều khoản và người ký nằm gọn; Nơi nhận trái. Footer IEMM, không số trang. Còn khoảng trắng dưới chữ ký; không thấy cắt/chồng lấn, chỉ có độ lệch chiều cao hai khối đầu **P2**. | `images/iemm-quyet-dinh-ban-hanh-page-1.png` |
| IEMM-03 | `iemm/03-quy-che-quy-dinh.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/ký hiệu và ngày rõ. “QUY CHẾ / QUY ĐỊNH”, dòng ban hành kèm quyết định và các chương/mục I–III đọc theo thứ tự; không có khối Nơi nhận, vùng chức vụ/tên người ký ở phải cuối thân bài. Footer IEMM, không số trang. Bố cục còn thoáng nhưng không có tràn chữ **P2**. | `images/iemm-quy-che-page-1.png` |
| IEMM-04 | `iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx` | 1 / PASS / YES | Đầu theo baseline §2; dòng văn bản kèm quyết định ở trái và ngày ở phải. Tiêu đề tên văn bản, dòng căn cứ/ban hành và hai mục nội dung phân tách được; vùng ký phải. Trích yếu/tên trường nằm trong cột giữa hẹp và xuống thành nhiều dòng; footer IEMM, không số trang **P1**. | `images/iemm-van-ban-kem-quyet-dinh-page-1.png` |
| IEMM-05 | `iemm/05-cong-van-hanh-chinh.docx` | 1 / PASS / YES | Đầu theo baseline §2. Số/ký hiệu `VCNM-{DON_VI_CHU_TRI}` bị ngắt sau tiền tố, đơn vị rơi xuống dòng kế; ngày ở phải. “V/v {TRICH_YEU}” một dòng; Kính gửi, nội dung và câu kết ở trái; Nơi nhận trái, chức vụ/tên người ký phải. Footer IEMM, không số trang. Dòng ký hiệu mất dáng một hàng **P1**. | `images/iemm-cong-van-page-1.png` |
| IEMM-06 | `iemm/06-thong-bao-noi-bo-vien.docx` | 1 / PASS / YES | Đầu theo baseline §2, số `/TB-VCNM` và ngày cân hai phía. Sau “THÔNG BÁO”, trích yếu “Về việc” bị ép thành ba dòng hẹp, token và gạch dưới rời rạc; thân bài/tổ chức thực hiện rõ. Nơi nhận trái, ký phải; footer IEMM, không số trang **P1**. | `images/iemm-thong-bao-page-1.png` |
| IEMM-07 | `iemm/07-to-trinh-cua-vien.docx` | 1 / PASS / YES | Đầu theo baseline §2, số `/TTr-VCNM` và ngày. Tiêu đề “TỜ TRÌNH” rõ nhưng trích yếu bị bẻ thành ba dòng hẹp. Ba mục đề xuất, Kính trình và Nơi nhận nằm trái; người ký phải, chưa chồng ở bản trống. Footer IEMM, không số trang **P1**. | `images/iemm-to-trinh-vien-page-1.png` |
| IEMM-08 | `iemm/08-to-trinh-cua-don-vi-gui-vien.docx` | 1 / PASS / YES | Đầu theo baseline §2 có thêm `{DON_VI_TRINH}`; không có dòng số, ngày ở phải. Trích yếu sau “TỜ TRÌNH” vỡ thành ba dòng. Ba mục nội dung đọc được; hàng “NGƯỜI VIẾT TỜ TRÌNH” đặt sát chức danh khối ký bên phải, hai placeholder tên dài bị ngắt dòng. Footer IEMM, không số trang **P1**. | `images/iemm-to-trinh-don-vi-page-1.png` |
| IEMM-09 | `iemm/09-bien-ban.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/ký hiệu và ngày. Trích yếu “Về việc” xuống ba dòng hẹp. Thời gian, địa điểm, chủ trì, thư ký, thành phần, diễn biến, kết luận theo cột trái; hai vùng ký CHỦ TRÌ/THƯ KÝ tách hai cột, tên nằm dưới. Footer IEMM, không số trang **P1**. | `images/iemm-bien-ban-page-1.png` |
| IEMM-10 | `iemm/10-van-ban-co-ten-loai.docx` | 1 / PASS / YES | Đầu theo baseline §2. Số/ký hiệu bị gãy ngay sau `-`, `VCNM` xuống dòng riêng. Tên loại đứng một dòng; trích yếu “Về việc” thành ba dòng. Hai mục nội dung rõ; Nơi nhận trái, chữ ký phải. Footer IEMM, không số trang **P1**. | `images/iemm-van-ban-co-ten-loai-page-1.png` |
| IEMM-11 | `iemm/11-ban-sao-van-ban.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/ngày ở hàng trái/phải. “BẢN SAO”, thông tin văn bản và “SAO Y BẢN CHÍNH” theo thứ tự; có cụm chức vụ/tên ký chứng thực và cụm người ký cạnh Nơi nhận, không chồng trong bản trống. Footer IEMM, không số trang. Nội dung ngắn để khoảng trắng lớn nhưng trường không vỡ **P2**. | `images/iemm-ban-sao-page-1.png` |
| IEMM-12 | `iemm/12-thu-moi-hop.docx` | 1 / PASS / YES | Đầu theo baseline §2; số `/MH-VCNM` và ngày. Sau “THƯ MỜI”, dòng “Về việc: {TRICH_YEU}” chạy liền sang “Kính gửi” trên cùng hàng, không có khoảng tách đủ rõ; các dòng thời gian/địa điểm/chủ trì/chuẩn bị bên dưới rõ. Nơi nhận trái, ký phải; footer IEMM **P1**. | `images/iemm-thu-moi-page-1.png` |
| IEMM-13 | `iemm/13-thu-bao-hoan-hop.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/ký hiệu và ngày rõ. Tiêu đề “THƯ BÁO HOÃN HỌP” và trích yếu một dòng; lịch cũ, lý do, lịch mới wrap tự nhiên. Nơi nhận trái, chữ ký phải. Footer IEMM, không số trang; không thấy tràn/chồng **P2**. | `images/iemm-thu-hoan-hop-page-1.png` |
| IEMM-14 | `iemm/14-cong-van-dinh-chinh.docx` | 1 / PASS / YES | Đầu theo baseline §2. Số/ký hiệu `VCNM-{DON_VI_CHU_TRI}` bị tách thành hai dòng; V/v đính chính một dòng. Kính gửi, văn bản gốc, nội dung đã ghi/đúng và Nơi nhận ở trái; chữ ký phải. Footer IEMM, không số trang **P1**. | `images/iemm-cong-van-dinh-chinh-page-1.png` |
| IEMM-15 | `iemm/15-bao-cao.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/BC và ngày. Tiêu đề “BÁO CÁO” rõ, trích yếu bị xếp thành ba dòng hẹp. Bốn mục nội dung có nhãn đậm; Nơi nhận trái, người ký phải. Footer IEMM, không số trang **P1**. | `images/iemm-bao-cao-page-1.png` |
| IEMM-16 | `iemm/16-ke-hoach.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/KH và ngày. “KẾ HOẠCH” rõ nhưng trích yếu “Về việc” vỡ ba dòng. Bốn phần mục tiêu, tiến độ, phân công, tổ chức thực hiện; Nơi nhận trái, ký phải. Footer IEMM, không số trang **P1**. | `images/iemm-ke-hoach-page-1.png` |
| IEMM-17 | `iemm/17-don-xin-nghi-phep.docx` | 1 / PASS / YES | Mẫu cá nhân: chỉ khối cơ quan trái và ngày phải; không quốc hiệu/tiêu ngữ, không số. Tiêu đề đơn, thông tin nghỉ và lý do theo hàng; ba cột người làm đơn/trưởng đơn vị/lãnh đạo phê duyệt. Cả ba placeholder tên dài gãy giữa token qua hai dòng. Footer IEMM, không số trang **P1**. | `images/iemm-don-xin-nghi-phep-page-1.png` |
| IEMM-18 | `iemm/18-chuong-trinh-cong-tac.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/ký hiệu và ngày. Tiêu đề “CHƯƠNG TRÌNH CÔNG TÁC”; trích yếu bị chia thành nhiều mảnh một âm tiết/ký tự trong cột hẹp. Bốn mục chương trình, Nơi nhận trái và chữ ký phải còn đọc được. Footer IEMM **P1**. | `images/iemm-chuong-trinh-page-1.png` |
| IEMM-19 | `iemm/19-giay-gioi-thieu.docx` | 1 / PASS / YES | Đầu theo baseline §2; số/ký hiệu và ngày. Tiêu đề “GIẤY GIỚI THIỆU”; Kính gửi, người được giới thiệu, chức vụ/đơn vị, liên hệ và thời hạn theo từng dòng, không gãy; chữ ký phải. Footer IEMM, không số trang; khoảng trống dưới lớn **P2**. | `images/iemm-giay-gioi-thieu-page-1.png` |
| IEMM-20 | `iemm/20-ban-cam-ket.docx` | 1 / PASS / YES | Mẫu cam kết: có khối cơ quan trái, không thấy khối quốc hiệu/tiêu ngữ, số hoặc ngày. Tiêu đề và trích yếu một dòng; nội dung cam kết và thời hạn ở trái; hai khối ký NGƯỜI CAM KẾT/XÁC NHẬN ĐƠN VỊ cân hai bên. Footer IEMM, không số trang. Tính chất thiếu khối đầu trang cần đối chiếu đúng loại mẫu, không tự xem là lỗi **P2**. | `images/iemm-ban-cam-ket-page-1.png` |
| TVCI-21 | `tvci-cong-van.docx` | 1 / PASS / YES | Khối trái gồm TKV, Viện và Trung tâm Thử nghiệm–Kiểm định Công nghiệp; khối phải quốc hiệu/tiêu ngữ và gạch dưới. Số/ký hiệu, ngày; V/v một dòng. Kính gửi, nội dung, Nơi nhận trái; ký phải. Không footer hoặc số trang trong ảnh. Khối trái cao hơn và nhiều dòng hơn phải **P2**. | `images/tvci-cong-van-page-1.png` |
| TVCI-22 | `tvci-thong-bao.docx` | 1 / PASS / YES | Hai khối đầu như TVCI-21; số `/TB-VCNM` và ngày. “THÔNG BÁO” rõ, trích yếu “Về việc” thành ba dòng hẹp và gạch nằm sát token; nội dung/tổ chức thực hiện rõ. Nơi nhận trái, chữ ký phải; không footer/số trang **P1**. | `images/tvci-thong-bao-page-1.png` |
| TKV-23 | `tkv-quyet-dinh.docx` | 1 / PASS / YES | Đầu trái lộ `{CO_QUAN_CHU_QUAN}` phía trên tên Tập đoàn; tên Tập đoàn tự xuống nhiều dòng. Khối phải có quốc hiệu/tiêu ngữ và gạch dưới. Số/ký hiệu, ngày; “QUYẾT ĐỊNH”, trích yếu, căn cứ, ba điều; Nơi nhận trái, người ký phải. Không footer/số trang. Token cơ quan chủ quản thừa là lỗi nhìn thấy được **P1**. | `images/tkv-quyet-dinh-page-1.png` |

## Stress fixtures đã render và xem

Các fixture là bản sao tạm của DOCX canonical, chỉ dùng QA và không sửa template/generator trong repo. Dữ liệu tiếng Việt được nhúng Unicode đúng; token đã được xác nhận thay hết trước render, ngoại trừ fixture chỉ stress tên cơ quan dài.

| Fixture | Render | Quan sát thực tế | Evidence |
|---|---|---|---|
| Tên cơ quan dài — bản sao công văn 05, tên đơn vị thay bằng tên viện nghiên cứu/khoa học dài | 1 trang | Tên cơ quan chiếm khoảng 15 dòng trong cột trái; khối phải thấp hơn nhiều; số/ký hiệu và ngày bị đẩy xuống. Không tràn khỏi trang nhưng đầu trang mất cân đối rõ **P1**. | `fixtures/images/stress-long-organization-page-1.png` |
| Token điền dữ liệu đại diện — bản sao công văn 05 | 1 trang | Số/ký hiệu chứa tên Trung tâm dài bị tách sau `VCNM-`; trích yếu dài wrap hai dòng; nội dung/nơi nhận xuống dòng tự nhiên, chức vụ/tên ký vẫn nằm gọn. **P1** cho ký hiệu; thân bài không tràn. | `fixtures/images/stress-filled-fields-page-1.png` |
| Nội dung nhiều trang — bản sao báo cáo 15, 4 mục có đoạn nội dung dài | 3 trang | Trang 1 trích yếu bị xếp thành cột rất hẹp, thân bài bắt đầu thấp. Trang 2–3 tiếp tục thân bài; số trang 2/3 ở giữa mép trên; footer lặp. Khối nơi nhận/chữ ký còn cùng nhau ở trang 3. Trích yếu vẫn **P1**. | `fixtures/images/stress-multipage-report-page-1.png`, `-page-2.png`, `-page-3.png` |
| Biên bản hai người ký — bản sao mẫu 09, điền chủ trì và thư ký | 2 trang | Trên trang 1, nhãn CHỦ TRÌ/THƯ KÝ nằm cuối nội dung; hai tên ký bị đẩy riêng lên đầu trang 2. Đây là tách chữ ký khỏi nhãn trong stress thực tế **P1**. | `fixtures/images/stress-two-signers-page-1.png`, `-page-2.png` |
| Tờ trình đơn vị không số — bản sao mẫu 08, điền đơn vị và nội dung | 2 trang | Không có dòng “Số:” sau khi điền; đúng luồng mẫu không số. Trích yếu dài bị xếp thành cột hẹp; hàng chức danh/chữ ký ở cuối trang 1 còn tên người viết và người ký ở đầu trang 2 **P1**. | `fixtures/images/stress-unit-proposal-no-number-page-1.png`, `-page-2.png` |

## Ưu tiên đề xuất

Mức độ: P0 = không dùng được/mất nội dung; P1 = wrap, tách trang hoặc token lộ làm giảm khả năng dùng; P2 = thẩm mỹ/nguồn cần xác nhận. Mỗi nhóm sửa dưới đây giới hạn ở tối đa hai DOCX để dễ review. Không có P0 trong lượt này.

| Ưu tiên | Nhóm / file tối đa 1–2 | Đề xuất task sửa |
|---|---|---|
| P0 | Không có | Không phát hiện PDF lỗi, trang trắng, chữ bị cắt hoặc chồng trong 23 trang canonical. |
| P1 | `iemm/05-cong-van-hanh-chinh.docx`; `iemm/14-cong-van-dinh-chinh.docx` | Tạo đủ chiều rộng cho số/ký hiệu và đơn vị chủ trì dài; render lại với tên đơn vị thực tế. |
| P1 | `iemm/06-thong-bao-noi-bo-vien.docx`; `tvci-thong-bao.docx` | Nới vùng trích yếu thông báo để cụm “Về việc” không rơi thành cột chữ dọc. |
| P1 | `iemm/07-to-trinh-cua-vien.docx`; `iemm/08-to-trinh-cua-don-vi-gui-vien.docx` | Nới/đổi vị trí trường trích yếu tờ trình; kiểm tra cùng tên đơn vị dài. |
| P1 | `iemm/09-bien-ban.docx`; `iemm/10-van-ban-co-ten-loai.docx` | Điều chỉnh cột trích yếu; giữ nhóm nhãn và tên hai người ký cùng nhau khi nội dung dài. |
| P1 | `iemm/15-bao-cao.docx`; `iemm/16-ke-hoach.docx` | Sửa vùng trích yếu giữa tiêu đề và thân bài để không bị ép xuống ba dòng hẹp. |
| P1 | `iemm/17-don-xin-nghi-phep.docx` | Nới ba cột chữ ký hoặc cho placeholder tên dài wrap ở ranh giới từ, không giữa token/tên. |
| P1 | `iemm/18-chuong-trinh-cong-tac.docx` | Nới trường trích yếu chương trình và kiểm tra nội dung đã điền dài. |
| P1 | `iemm/12-thu-moi-hop.docx` | Tách rõ dòng trích yếu khỏi Kính gửi để hai nhãn không chạy liền cùng một hàng. |
| P1 | `iemm/08-to-trinh-cua-don-vi-gui-vien.docx`; `iemm/09-bien-ban.docx` | Đặt nhóm chữ ký/name rows ở chế độ không tách qua trang; xác nhận bằng hai fixture đã render. |
| P1 | `tkv-quyet-dinh.docx` | Xác định nguồn của `{CO_QUAN_CHU_QUAN}` và xử lý token thừa trong mẫu TKV. |
| P2 | `iemm/05-cong-van-hanh-chinh.docx`; `iemm/20-ban-cam-ket.docx` | Đối chiếu nhãn footer IEMM “Mẫu văn bản … Vinacomin” với nguồn PLVII/nguồn mẫu được phê duyệt trước khi đổi hoặc bỏ. |
| P2 | `iemm/01-quyet-dinh-ca-biet.docx`; `tvci-cong-van.docx` | So tỷ lệ khối cơ quan, vị trí gạch dưới và độ cao hai khối với đúng bản nguồn khi binary gốc truy cập được; hiện chưa kết luận sai chuẩn. |

## Quyết định về nguồn gốc

Không thực hiện chấm “khớp bản gốc” ở mẫu nào trong đợt này. Để làm đối chiếu side-by-side, cần mở binary PLIV/PLVII cùng phiên bản áp dụng và xác định phạm vi QĐ 731/2023, QĐ 1456/2026 có liên quan từng mẫu; ghi nhận nguồn cũ trong `a4-original-source-evidence-20261016.md` chỉ là manh mối và giới hạn hiện có.
