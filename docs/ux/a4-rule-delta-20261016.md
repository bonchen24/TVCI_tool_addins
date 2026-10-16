# Delta quy tắc A4 cho DOCX — 2026-10-16

## Mục đích và giới hạn kết luận

Tài liệu này ghi lại các quy tắc PLIV được nêu trong yêu cầu, đối chiếu với `templates/specs/administrative-templates.v1.json` và cách `scripts/generate-canonical-templates.py` tạo DOCX. Đây là bằng chứng để định hướng một task sửa style sau khi xác minh nguồn; không phải xác nhận pháp lý, nghiệm thu biểu mẫu, hay quyết định cập nhật spec.

Các số đo PLIV bên dưới hiện là **tiêu chí được giao để đối chiếu**, chưa được chép/kiểm chứng trực tiếp từ bản phụ lục gốc. Không thể từ các delta này kết luận biểu mẫu sai hoặc PLIV đã hết hiệu lực.

## Tình trạng nguồn

- [Audit nguồn biểu mẫu](../template-audit.md#scope-and-evidence-limits) ghi PLIV là file Drive `1hqwE4JeEf9pnlHupr4-t3wiiE7Q26vTJ`, hash được cung cấp `50eabc984af468c73c10f8b836b423dd3d60e899acf611dd4d13bfba86d52608`; PLVII là `1_l-QPjZMY_rZNZsVSbakL53PD2908rjC`, hash được cung cấp `7cc1473da842fb8333800e86cc89e0f93db44e3b1b0e2f8d8257d3a8f40caed5`. Audit cũng ghi ID Drive của Quy chế Văn thư QĐ 731-2023 là `1QixLiN0n_2coMWTakVKF2VjDA1hK5Xok`, không có hash nguồn.
- Các bản nhị phân PLIV, PLVII và Quy chế QĐ 731-2023 không có trong workspace. Thử truy cập hai URL Drive của PLIV/PLVII ngày 2026-10-16 trả về trang đăng nhập Google; vì vậy không có bản gốc nào được mở hoặc hash nào được xác minh tại task này. Hash nêu trên chỉ là metadata đã ghi trong audit.
- `templates/iemm-sample.docx` là fixture “BIỂU MẪU THỬ NGHIỆM ADD-IN” đã bị cách ly khỏi mẫu chính thức theo audit; phần chân trang trống của fixture này không chứng minh quy tắc PLIV/PLVII. Các DOCX sinh ra hoặc file legacy trong repo cũng không thay thế bản nguồn đã duyệt.
- Spec liệt kê Nghị định 30/2020/NĐ-CP, Phụ lục I làm baseline thể thức chung và liên kết [hồ sơ Nghị định trên Cổng văn bản Chính phủ](https://vanban.chinhphu.vn/default.aspx?docid=199378&pageid=27160). Đã xác nhận trang chính thức và PDF đính kèm; task này không làm rà soát hiệu lực pháp lý toàn văn hay kết luận quy tắc nội bộ nào bị thay thế.
- QĐ 1456/QĐ-TKV năm 2026 và các phụ lục chỉ xuất hiện dưới dạng metadata trong spec/audit; nội dung nguồn chưa có để kiểm tra. Đây không phải căn cứ kết luận style IEMM. Chỉ áp dụng cho biểu mẫu TKV/TVCI sau khi có bản và xác minh phạm vi liên quan.

## Bảng delta ứng viên

“Độ chắc chắn” tách riêng cấu hình repo và quy tắc nguồn: giá trị JSON/generator đã kiểm tra trực tiếp; nội dung quy tắc IEMM vẫn cần đối chiếu bản gốc có kiểm soát.

| Quy tắc PLIV được giao để kiểm tra | Spec hiện tại → generator | Delta / độ chắc chắn | Cần xác minh | Đề xuất cho task sửa style sau xác minh |
|---|---|---|---|---|
| Dưới tên Viện có gạch liền, dài bằng 1/2 chiều dài tên. | `organizationIssuer`: 12 pt, đậm, có gạch, `bottomRuleTextRatio: 0.4` (JSON dòng 239–247). Generator đo chiều dài dòng chữ đã render rồi nhân ratio và căn giữa (`_set_bottom_rule`, Python dòng 166–194). | Có delta cấu hình `0.4` so với tỷ lệ ứng viên `0.5`. **Repo: cao; PLIV: chưa xác minh; kết luận tuân thủ: chưa có.** Tỷ lệ trong code dựa trên độ rộng dòng render, không phải số ký tự tên. | “Tên” là tên Viện hay toàn khối cơ quan; cách đo khi tên dài/xuống dòng; gạch nằm dưới đúng dòng nào; quy tắc này còn trong bản được duyệt không. | Nếu bản có thẩm quyền xác nhận tỷ lệ 1/2, đổi ratio phù hợp và kiểm tra tên dài/ngắt dòng bằng DOCX render; không suy ra từ fixture.
| Quốc hiệu: 12–13 pt, đậm. | `nationalHeading`: 12 pt, đậm, căn giữa (JSON dòng 253–258). | Giá trị hiện tại nằm trong dải ứng viên. **Repo: cao; PLIV: chưa xác minh; quan hệ với NĐ30: cần đối chiếu.** | Nội dung, cỡ chữ và kiểu chữ trong PLIV/QĐ731 hiện hành và NĐ30 Phụ lục I; xác nhận áp dụng trên mẫu nội bộ nào. | Chưa đổi chỉ vì đang ở đầu dải; giữ hoặc chỉnh theo nguồn hiện hành được xác minh.
| Tiêu ngữ: 13–14 pt, đậm, có gạch liền. | `nationalMotto`: 13 pt, đậm, có gạch; ratio 1.0 (JSON dòng 260–267). Rule chung là `single`, đen (dòng 382–387); generator dựng border đoạn. | Cỡ chữ/đậm/gạch hiện phù hợp tiêu chí được giao; chưa đối chiếu gốc. **Repo: cao; PLIV: chưa xác minh.** | Dạng nét, vị trí và độ dài gạch; phạm vi PLIV so với baseline NĐ30/QĐ731. | Chỉ chỉnh nếu bản gốc hiện hành cho thấy khác; kiểm tra cả cấu trúc border trong DOCX, không chỉ ảnh preview.
| Dòng “Kính gửi” 14 pt thường. | Generator dùng `recipientLine` cho toàn dòng “Kính gửi: {NOI_NHAN}”; style là 13 pt thường (JSON dòng 352–361; Python dòng 475–476). | Chênh ứng viên `13 → 14 pt`. **Repo: cao; PLIV: chưa xác minh.** | Xác nhận đây là quy tắc cho nhãn và nội dung cùng cỡ/chữ thường, và áp dụng cho từng loại văn bản PLVII. | Nếu được xác nhận, nâng đúng style/field đang dùng; kiểm tra tên người nhận dài và không làm wrap/clipping.
| Tiêu đề có tên loại: 14–15 pt, đậm. | `documentTitle`: 13 pt đậm, chữ hoa, căn giữa (JSON dòng 278–285); generator dùng style này cho block `title` nếu block không chỉ định style khác (Python dòng 455–474). | Chênh ứng viên `13 → 14–15 pt`. **Repo: cao; PLIV: chưa xác minh.** | Mẫu nào có “tên loại”; lựa chọn 14 hay 15 trong dải; có ngoại lệ theo loại văn bản không. Style dùng chung có thể tác động nhiều mẫu. | Sau khi lập mapping block→mẫu, đổi style dùng chung nếu quy tắc áp dụng toàn bộ; nếu không, tách style theo phạm vi đã xác nhận.
| Trích yếu của văn bản có tên loại: 14 pt đậm, gạch dài 1/2 trích yếu. | `subjectBold`: 13 pt đậm, có gạch, `bottomRuleTextRatio: 0.4` (JSON dòng 294–304); generator dùng ratio cho độ rộng gạch. | Chênh ứng viên `13 → 14 pt` và `0.4 → 0.5`. **Repo: cao; PLIV: chưa xác minh.** Không mặc định mọi subject, nhất là `V/v` công văn, cùng quy tắc này. | Đúng trường trích yếu/mẫu nào; chiều dài gạch tính theo dòng render hay toàn trích yếu; trường hợp trích yếu nhiều dòng; nội dung nào đã được QĐ731/NĐ30 cập nhật. | Chỉ sửa `subjectBold` sau khi xác định đủ block áp dụng; nếu một số mẫu khác quy tắc thì tạo mapping/style riêng thay vì đổi rộng.
| “Nơi nhận:” 12 pt nghiêng đậm; từng dòng nơi nhận 11 pt. | `recipientHeading`: 12 pt nghiêng đậm; `recipientBody`: 11 pt (JSON dòng 319–330). Generator tạo hai paragraph/style tương ứng (Python dòng 407–416). | Khớp với tiêu chí được giao ở mức giá trị/style. **Repo: cao; PLIV: chưa xác minh.** | So mẫu PLVII gốc để xác nhận thứ tự, nhãn, khoảng cách và định dạng từng dòng; kiểm tra không trộn với `recipientLine` của “Kính gửi”. | Giữ nếu mẫu có thẩm quyền xác nhận; không suy ra mọi loại văn bản đều cần cùng khối “Nơi nhận”. |

## Chân trang và nguyên tắc không tự thêm

Nguyên tắc cho lần sửa sau: **không tự thêm chân trang, nhãn mẫu, số trang hoặc thông tin cơ quan nếu mẫu nguồn hiện hành không thể hiện hoặc không có quy tắc yêu cầu**. Không dùng footer của fixture/legacy hay nhãn nội bộ làm căn cứ cho mẫu chính thức. Việc bản gốc PLVII có hay không có chân trang hiện **chưa xác minh**.

Delta cần đánh giá: `organizations.IEMM.footerText` hiện có chuỗi “Mẫu văn bản Viện Cơ khí Năng lượng và Mỏ - Vinacomin” (JSON dòng 391); `_add_organization_footer` ghi chuỗi đó vào footer, 9 pt nghiêng, căn giữa (Python dòng 366–382). Đây là hành vi generator đã xác nhận, không phải bằng chứng nội dung footer được IEMM phê duyệt. Sau khi khôi phục mẫu nguồn, xác nhận đó là chân trang thật của biểu mẫu hay chỉ là nhãn phân loại; nếu nguồn không có thì đề xuất loại bỏ/không sinh chuỗi này. Tách kiểm tra số trang khỏi footer vì cấu hình và vị trí số trang là quy tắc riêng.

## Thứ tự nguồn, độ chắc chắn và blocker

1. Không gọi PLIV là “quy định cũ” hoặc “quy định hiện hành” chỉ từ tên file/metadata. Audit gắn nguồn với QĐ 731-2023 nhưng chưa có binary; cần xem trang ban hành, ngày hiệu lực, phiên bản phụ lục và điều khoản thay thế/sửa đổi.
2. NĐ30 là baseline thể thức chung được Chính phủ ban hành; phạm vi áp dụng và tương quan với quy tắc nội bộ cần người có thẩm quyền xác nhận. QĐ 731-2023 có thể cập nhật quy tắc nội bộ, nhưng nội dung chưa truy cập được. Không tự chọn bên ưu tiên hoặc kết luận xung đột từ bảng delta.
3. Blocker để kết luận mức chuẩn: lấy đúng bản PDF/DOC có kiểm soát của QĐ 731-2023, PLIV và PLVII; xác minh hash trên bytes thực; kiểm tra trang/ký hiệu phiên bản và tình trạng thay thế; đối chiếu trực quan các mẫu PLVII liên quan với DOCX Word render.
4. Các hash Drive trong audit không được tính lại; không có số điều/khoản hoặc trang trích dẫn PLIV/PLVII trong workspace. Vì vậy các con số trong bảng không được trình bày như trích dẫn nguyên văn từ nguồn.

## Dùng tài liệu này để mở task sửa style

Sau khi blocker nguồn được giải quyết, chuyển mỗi delta đã xác nhận thành task riêng: xác định style và tập mẫu bị ảnh hưởng; cập nhật test hồi quy trước; chỉnh spec/generator; render DOCX mục tiêu và kiểm tra Word fidelity, wrap, border/footer. Bảng này chỉ đưa ra ứng viên sửa, không ủy quyền áp thay đổi khi chưa xác minh nguồn. Kết quả “task tạo evidence thành công” không đồng nghĩa biểu mẫu đã được nghiệm thu.
