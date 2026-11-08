# Bằng chứng nguồn gốc cho audit mẫu hành chính — 2026-10-16

## Đính chính trạng thái truy xuất

Bốn binary gốc dưới đây đã được truy xuất từ Google Drive qua kết nối trong phiên ChatGPT. Các SHA-256 được tính trên bytes của binary thực, không lấy từ metadata. Vì vậy, nhận định rộng rằng mọi tài liệu nguồn đều chưa lấy được hoặc chỉ có metadata là sai. Cần phân biệt:

- **Đã truy xuất qua ChatGPT:** có binary và SHA-256 nguồn được ghi ở bảng dưới.
- **Đã đọc trong phiên ChatGPT:** chỉ các phần ghi rõ ở cột đọc; truy xuất binary không đồng nghĩa đã đọc toàn văn.
- **Đã có trong workspace của runner:** không. Kiểm tra workspace và ba thư mục đồng bộ Drive dễ nhận biết không tìm thấy các binary này. Trạng thái chính xác là **binary chưa trong workspace**, không phải chưa từng truy xuất được.

Trong `a4-rule-delta-20261016.md`, các câu “không có bản gốc nào được mở hoặc hash nào được xác minh tại task này” mô tả tình trạng truy cập ở task/thời điểm đó, bao gồm lần thử mở URL trực tiếp. Kết quả đó không chứng minh binary chưa từng được truy xuất qua kết nối Drive trong phiên ChatGPT. File này bổ sung evidence và làm rõ phạm vi; không sửa hay thay thế các audit đã có.

## Sổ đăng ký nguồn

| Nguồn gốc | Drive ID | SHA-256 trên binary thực | Đã đọc trong phiên ChatGPT | Binary tại workspace runner |
|---|---|---|---|---|
| PLIV — `3. Phu luc IV Chi tiet mau chu- Quy che van thu Vien.doc` | `1hqwE4JeEf9pnlHupr4-t3wiiE7Q26vTJ` | `50eabc984af468c73c10f8b836b423dd3d60e899acf611dd4d13bfba86d52608` | Có; các quy tắc được liệt kê ở mục “Trích xuất từ nguồn” bên dưới. | Không — **binary chưa trong workspace**. |
| PLVII — `4. Mau Chi tiet van ban cua Vien (PLVII) Quy che van thu Vien.doc` | `1_l-QPjZMY_rZNZsVSbakL53PD2908rjC` | `7cc1473da842fb8333800e86cc89e0f93db44e3b1b0e2f8d8257d3a8f40caed5` | Có; đã đọc mẫu 1.5, 1.6.3, 1.6.4 và ghi chú về khối liên hệ/chân trang. | Không — **binary chưa trong workspace**. |
| IEMM — QĐ 731/2023 (PDF; tên file gốc chưa ghi nhận trong hồ sơ này) | `1QixLiN0n_2coMWTakVKF2VjDA1hK5Xok` | `044e9e78d424fd99276a3d5463b02802a0f635a1c28a4daadc2fe9f57c0bbf91` | Binary đã truy xuất và băm; hồ sơ hiện có chưa ghi nhận phần nội dung đã đọc, nên không trích quy tắc từ PDF này. | Không — **binary chưa trong workspace**. |
| TKV — QĐ 1456/2026 (PDF; tên file gốc chưa ghi nhận trong hồ sơ này) | `1mD8LuhIR3r6_mVGgUWxu2ujCAqAsgcMH` | `c9f7d3868f316395ac562084bcb871cc73ff3196aff40132fad4c13cd71b635a` | Có, một phần: trang 1, khối tên cơ quan. Không coi đây là đọc hoặc kiểm tra toàn bộ phụ lục. | Không — **binary chưa trong workspace**. |

Kiểm tra runner có tìm theo tên trong workspace và trong `G:\My Drive\ChatGPT_Workspace_Bridge`, `G:\My Drive\TVCI_APP_TRANSFER`, `G:\My Drive\ChatGPT`; không tìm thấy file khớp. Đây là kiểm tra các vị trí đồng bộ dễ nhận biết, không phải tìm kiếm toàn máy. Không có binary nào được sao chép vào repo trong task này.

## Trích xuất từ nguồn đã đọc

Các quy tắc dưới đây là phần đọc được trong phiên ChatGPT, chưa kèm số trang/đoạn trích có thể kiểm chứng lại từ binary tại runner. Ghi nhận chúng như evidence để đối chiếu, không tự động áp cho mọi mẫu.

| Nguồn / quy tắc được đọc | Phạm vi evidence hiện có | Giới hạn áp dụng |
|---|---|---|
| PLIV — Quốc hiệu 12–13 pt, đậm; Tiêu ngữ 13–14 pt, đậm và có dòng kẻ liền. | Quy tắc trình bày phần đầu văn bản. | Cần xác định mẫu và phiên bản áp dụng; chưa kết luận hiệu lực hiện tại. |
| PLIV — Dòng gạch dưới tên Viện dài bằng 1/2 chiều dài tên. | Ghi nhận tỷ lệ 1/2 như nguồn đã đọc. | Chưa xác định cách đo khi tên xuống dòng hoặc gạch thuộc đúng dòng nào; không thay bằng tỷ lệ trong code làm chuẩn nguồn. |
| PLIV — Tiêu đề văn bản có tên loại 14–15 pt, đậm; trích yếu có tên loại 14 pt, đậm, gạch dưới dài 1/2. | Giữ nguyên phân biệt tiêu đề và trích yếu theo ghi nhận nguồn. | Cần map từng block/mẫu PLVII và trường hợp ngoại lệ trước khi đánh giá DOCX. |
| PLIV — “Kính gửi” 14 pt thường. | Quy tắc được ghi nhận cho dòng Kính gửi. | Không gộp thành quy tắc về nơi nhận; xác nhận mẫu cụ thể khi đối chiếu. |
| PLIV — Tiêu đề “Nơi nhận” 12 pt nghiêng, đậm; các dòng danh sách 11 pt. | Phân biệt dòng nhãn với các dòng danh sách. | Chưa suy ra mọi loại văn bản đều có cùng khối Nơi nhận. |
| PLIV — Trình ký 13–14 pt. | Cỡ chữ được ghi nhận từ nguồn. | Cần xác định vùng trình ký và vai trò tương ứng trong từng mẫu. |
| PLVII — Mẫu 1.5 Công văn có “Kính gửi” và “Nơi nhận” riêng; có ghi chú số 3 và 5/6. | Cấu trúc khối riêng và các mục ghi chú được nhận diện. | Nội dung chi tiết của ghi chú cần đối chiếu khi mở lại bản gốc; không gộp hai khối. |
| PLVII — Mẫu 1.6.3, Tờ trình nội bộ đơn vị gửi Viện: không cấp số, không đóng dấu Viện, không lưu Văn thư Viện (theo ghi chú trang mẫu). | Quy tắc riêng cho mẫu/luồng nội bộ này. | Không khái quát cho tờ trình của Viện hoặc loại văn bản khác. |
| PLVII — Mẫu 1.6.4 Biên bản có hai chữ ký độc lập: THƯ KÝ và CHỦ TRÌ. | Hai vai trò ký riêng biệt. | Đối chiếu field và hai vùng ký độc lập trong DOCX; không dùng chung một tên giả định. |
| PLVII — Công văn có thể có khối liên hệ cuối văn bản; không có bằng chứng cho một chân trang “Mẫu văn bản Viện …” áp dụng cho mọi loại. | Khối liên hệ là tùy chọn theo ghi nhận; chưa có căn cứ về footer phổ quát. | Không kết luận mọi mẫu đều phải có hoặc đều không được có footer; cần so từng mẫu nguồn. |
| QĐ 1456/2026 TKV — trang 1 chỉ thấy “TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM” ở phần cơ quan; không thấy dòng cơ quan chủ quản đặt phía trên. | Quan sát giới hạn ở trang 1 của bản gốc đã đọc. | Không suy rộng thành quy tắc cho mọi mẫu TKV trước khi đối chiếu phụ lục. |

QĐ 731/2023 đã được truy xuất và có hash binary, nhưng chưa có trích đoạn nội dung trong evidence hiện có. Do đó, file này không gán cho QĐ 731 bất kỳ quy tắc trình bày nào.

## Niên đại và hiệu lực chưa được kết luận

- Chưa có trong hồ sơ này số quyết định ban hành, ngày, phiên bản hoặc điều khoản hiệu lực/thay thế của PLIV/PLVII. Không gọi chúng là “cũ”, “hết hiệu lực” hay “hiện hành” chỉ từ tên file.
- QĐ 731/2023 là mốc văn bản IEMM năm 2023, nhưng chưa xác minh quan hệ ban hành/dẫn chiếu/thay thế giữa quyết định này và PLIV/PLVII. Cần đọc nội dung PDF, trang ký ban hành, phạm vi áp dụng và điều khoản hiệu lực.
- QĐ 1456/2026 có năm ban hành sau QĐ 731/2023 nhưng thuộc TKV. Thứ tự năm không chứng minh QĐ 1456 cập nhật hay thay thế quy tắc nội bộ IEMM trong PLIV/PLVII. Quan sát trang 1 của QĐ 1456 chỉ áp cho đúng trang/mẫu đang xét.
- Vì vậy, hiệu lực và khả năng áp PLIV/PLVII đối với QĐ 731 và QĐ 1456 đều **chưa chắc chắn**. Với từng DOCX, cần xác định cơ quan ban hành, phiên bản nguồn và điều khoản áp dụng trước khi kết luận đạt/không đạt.

## Checklist evidence còn thiếu cho kiểm tra thực tế 23 DOCX

Kiểm tra chỉ đọc sự tồn tại trong task này xác nhận có **23/23 file** dưới `canonical_templates/generated/`. Không mở nội dung, không so cấu trúc, không render lại và không kết luận fidelity trong bước kiểm tra này. Danh sách 23 file và kết quả kiểm tra trước được ghi trong [audit canonical DOCX](a4-docx-canonical-audit-20261016.md).

Áp dụng checklist sau cho **từng file trong 23 file**, lưu kết quả theo đường dẫn file và hash DOCX:

- [ ] Ghi nguồn mẫu chính xác: tên văn bản, cơ quan ban hành, số/ngày, phiên bản, Drive ID, SHA-256 trên binary và tình trạng phê duyệt của chủ sở hữu mẫu.
- [ ] Ghi trang/phụ lục/mẫu/ghi chú làm căn cứ cho từng vùng; lập mapping DOCX → mẫu nguồn, đánh dấu quy tắc bắt buộc, tùy chọn và ngoại lệ. Không mặc định 20 mẫu IEMM đều được cùng một mẫu PLIV/PLVII bao phủ.
- [ ] Xác minh quan hệ hiệu lực giữa PLIV/PLVII, QĐ 731/2023 và QĐ 1456/2026 bằng nội dung văn bản, phạm vi, điều khoản sửa đổi/thay thế và xác nhận của chủ sở hữu nguồn.
- [ ] Đối chiếu thực tế header/cấp cơ quan, quốc hiệu–tiêu ngữ, số/ký hiệu, ngày tháng, tên loại/trích yếu, thân bài/bảng, Kính gửi, Nơi nhận, chức danh/chữ ký, dấu/lưu văn thư, khối liên hệ và footer với đúng mẫu nguồn.
- [ ] Kiểm tra các luồng đặc biệt khi đúng loại: mẫu PLVII 1.5 giữ riêng Kính gửi/Nơi nhận và xem ghi chú 3, 5/6; mẫu 1.6.3 xác nhận quy tắc không cấp số/không đóng dấu Viện/không lưu Văn thư Viện; mẫu 1.6.4 có hai chữ ký THƯ KÝ và CHỦ TRÌ độc lập.
- [ ] Với `canonical_templates/generated/iemm/05-cong-van-hanh-chinh.docx`, xác nhận có đúng là mẫu PLVII 1.5 hay không; với `canonical_templates/generated/iemm/08-to-trinh-cua-don-vi-gui-vien.docx` và `canonical_templates/generated/iemm/09-bien-ban.docx`, xác nhận đúng mẫu 1.6.3/1.6.4. Đây là mapping ứng viên, chưa phải kết luận đã khớp nguồn.
- [ ] Với `canonical_templates/generated/tvci-cong-van.docx`, `tvci-thong-bao.docx` và `tkv-quyet-dinh.docx`, xác định nguồn phê duyệt và phạm vi QĐ 1456 áp cho từng mẫu; không dùng riêng quan sát trang 1 để kết luận quy tắc chung.
- [ ] Mở và kiểm tra từng DOCX thực tế trong Word; đối chiếu ngắt dòng, đường kẻ, khoảng cách, bố cục/chữ ký, trang tiếp theo và nội dung dài với bản nguồn. Lưu ảnh hoặc biên bản, phiên bản Word, hash DOCX và kết quả theo từng file.
- [ ] Ghi rõ pass/fail/chưa đủ bằng chứng cho từng mục; không biến “file tồn tại”, “render được” hoặc “cùng hash với bản sinh” thành xác nhận mẫu đã được duyệt hoặc đúng nguồn.

Task này chỉ bổ sung sổ đăng ký nguồn và checklist. Không sửa code, spec, template hay các file audit khác; không sao chép binary, build hoặc deploy.

## Bổ sung bằng chứng đọc mẫu 1.5 — 2026-10-19

- PLVII mẫu 1.5 Công văn: dòng trích yếu “V/v” dùng cỡ 12 pt và không gạch dưới. Không áp dụng quy tắc gạch dưới dài 1/2 của trích yếu văn bản có tên loại cho dòng V/v của Công văn.
- Ghi nhận này chỉ mô tả mẫu 1.5 đã đọc trong bản gốc qua ChatGPT. Chưa xác minh mẫu 1.5 là nguồn trực tiếp của template `iemm-cong-van`, chưa ghi số trang/đoạn trong binary tại runner, và chưa xác minh nội dung QĐ 731 có sửa/thay mẫu này hay không.
