# Audit tính đúng đắn biểu mẫu DOCX canonical — 2026-10-16

## Kết luận

**Chưa đủ bằng chứng để xác nhận phát hành bất kỳ mẫu nào.** 23/23 DOCX canonical hiện tại qua kiểm tra cấu trúc/ngữ nghĩa và render bằng LibreOffice 26.2.5.2. Đầu ra đều là một trang A4 dọc (210.01 × 297.00 mm); bộ kiểm tra không phát hiện clipping hoặc overlap. Đây là bằng chứng về file repo sinh ra, không chứng minh file khớp biểu mẫu gốc đã được đơn vị duyệt.

Spec dẫn Nghị định 30/2020/NĐ-CP, Phụ lục I và có [trang văn bản Chính phủ](https://vanban.chinhphu.vn/default.aspx?docid=199378&pageid=27160). Đây là nguồn chính thức làm baseline thể thức chung, không phải bản gốc nội bộ đã duyệt cho từng mẫu IEMM/TKV/TVCI. Spec nhắc QĐ 731-2023 và QĐ 1456/QĐ-TKV năm 2026 nhưng ghi thiếu binary nguồn, version/hash kiểm chứng và một số đường dẫn/ID phụ lục. Đơn xin nghỉ phép được đánh dấu nội bộ, chưa có mẫu đã duyệt/version để đối chiếu. Không suy ra kết luận pháp lý hay fidelity của mẫu riêng từ metadata.

**Trạng thái: P0 — chặn xác nhận phát hành cho cả 23 mẫu canonical cho tới khi có nguồn thực được duyệt/version và đối chiếu được.** Render đã thực hiện; so sánh với mẫu gốc bị chặn do thiếu file nguồn/version. Mức P1 trong ma trận là vấn đề bổ sung về mapping/preview/field cần xác nhận hoặc khắc phục.

## Phạm vi và phương pháp

- Đọc 23 khai báo và provenance trong templates/specs/administrative-templates.v1.json; catalog, schema/editor, các exporter; tests/templates/test_canonical_template_qa.py và test_canonical_template_rendering.py; báo cáo có sẵn trong qa/canonical-template-reports/ và docs/template-audit.md.
- Targeted validator:
  python scripts/verify-canonical-templates.py --all --input-dir canonical_templates/generated --report <TEMP>/structural.json
  Kết quả: passed (23/23).
- Targeted DOCX render:
  python scripts/render-canonical-templates.py --all --input-dir canonical_templates/generated --output-dir <TEMP>/renders --report <TEMP>/visual.json
  Kết quả: passed (23/23), LibreOffice 26.2.5.2. Mỗi DOCX thành PDF/PNG một trang A4 dọc, 210.01 × 297.00 mm; không có finding clipping/overlap.
- SHA-256 của 23 canonical khớp báo cáo canonical đã lưu; 23 bản runtime trong templates/ byte-identical với canonical. Điều này xác nhận parity file, không xác nhận nguồn/duyệt.
- Render riêng 15 DOCX ngoài bộ canonical trong templates/: 10 legacy và 5 sample/quarantined. Cả 15 mở được và render một trang A4, không có finding clipping/overlap; chúng không qua canonical structural/semantic QA.
- Mở xem ảnh render đại diện: công văn, thông báo, tờ trình, biên bản, báo cáo, đơn nghỉ phép, bản cam kết, quyết định TKV. Các mẫu khác được render và kiểm tra hình học tự động, chưa ghi nhận là đã xem bằng mắt từng trang. Không có bản gốc đã duyệt để visually compare, nên chưa thể xác nhận fidelity chi tiết.
- Đọc test suites nhưng không chạy suite. Không chạy full build/typecheck/test, không cài dependency. Chỉ chạy targeted validator, renderer và phép kiểm tra hash/parity.
- Không sửa source, template, git, Docker hay deployment. Báo cáo này là file duy nhất được tạo cho task.

## Bằng chứng nguồn

| Nguồn | Bằng chứng trong workspace | Kết luận |
|---|---|---|
| Nghị định 30/2020/NĐ-CP, Phụ lục I | Spec: templates/specs/administrative-templates.v1.json:6-15; trang Chính phủ ở trên | Có đường dẫn chính thức cho baseline thể thức chung; không phải bản gốc nội bộ đã duyệt của từng mẫu. |
| QĐ 731-2023 và phụ lục/hướng dẫn IEMM | Spec: :16-68; docs/template-audit.md:8,203 | Có metadata; spec/audit ghi binary nguồn thiếu hoặc hash chưa được cung cấp/đối chiếu. Không xác minh quy định riêng theo đơn vị/loại văn bản. |
| QĐ 1456/QĐ-TKV năm 2026, phụ lục 1–4 | Spec: :70-117,2168 | Repo ghi nội dung QĐ1456 chưa có; phụ lục không có ID file kiểm tra được. Không suy đoán cơ cấu/thứ bậc TKV. |
| Schema web app | Spec: :137-145; web_app/src/templates/form-schema.ts | Schema ứng dụng nội bộ, không phải mẫu được đơn vị phê duyệt. |
| Đơn xin nghỉ phép | Spec: :146-155,1994-2009 | Được đánh dấu internally-defined; thiếu mẫu nội bộ đã duyệt/version. Không gọi là mẫu luật định. |
| 15 DOCX thư viện ngoài canonical | docs/template-audit.md:34,54-55,157-166,176,188,190 | Legacy/sample/fixture; không có nguồn/version đã duyệt được kiểm chứng. Render được không làm chúng thành mẫu chính thức. |

## Ánh xạ nguồn → schema/form → editor A4 → DOCX

- Canonical: administrative-templates.v1.json (23 khai báo; ruleSpecVersion 1.0.3) → scripts/generate-canonical-templates.py (generator 1.0.2) → canonical_templates/generated/*.docx → templates/ (23 runtime copies byte-identical).
- Word Add-in: src/templates/catalog.ts → src/templates/form-schema.ts → src/taskpane/components/A4DocumentPreview.tsx và src/templates/form-preview.ts → src/word/template.service.ts insert file → src/word/document-export.service.ts export tài liệu hiện tại. Form schema có 8 document type; type khác có generic fallback.
- Web app là luồng độc lập: web_app/src/components/layout/Sidebar.tsx tạo Tiptap document từ template/fields → web_app/src/components/editor/EditorWorkspace.tsx export JSON → web_app/src/docx/exporter.ts dựng DOCX mới. Canonical generator render không kiểm chứng luồng exporter này hoặc Add-in insert-fill-export.
- HTML preview không đồng nhất với DOCX. A4DocumentPreview.tsx:135-143 đặt canvas 595×842 CSS px, padding 45×38px; DOCX canonical dùng A4 210×297 mm và lề trên/dưới/trái/phải 20/20/30/15 mm. 595×842 CSS px ở 96 px/in tương đương khoảng 157×223 mm, không phải trang vật lý A4 210×297 mm. HTML header chia cột 1fr/1.12fr, DOCX dùng 50/50.
- Nhánh HTML generic thông báo quan sát thấy tiêu đề 14.5pt và thiếu gạch chân; spec/DOCX dùng subject 13pt có rule. Nhánh A4 biên bản không đưa vai trò chủ trì/thư ký vào preview vì form-preview.ts không tạo các trường đó. Screenshot HTML không thay cho DOCX render.
- Web app A4Canvas đặt CSS A4/lề tại web_app/src/components/editor/a4-canvas.css:161-164; component lưu ý pagination có thể khác (A4Canvas.tsx:167). Exporter tại web_app/src/docx/exporter.ts:416-482 dựng section/body blocks nhưng không tạo Word header/footer/page-number objects. Cần render DOCX xuất từ đúng luồng phát hành.

### Mapping từng canonical spec tới form/editor và runtime DOCX

Các source ID là metadata trong spec, không phải chứng cứ đã truy cập được bản gốc. “Generic” nghĩa Add-in không có schema riêng cho documentType đó (src/templates/form-schema.ts:196-210). WebApp export JSON editor qua web_app/src/docx/exporter.ts; nó không lấy DOCX canonical làm đầu ra. Các Web schema dưới đây lấy từ web_app/src/templates/catalog.ts. Dấu “không có” nghĩa không thấy route riêng tương ứng trong web catalog.

| Spec key → canonicalFile | Source IDs (tình trạng) | typeSchema / catalog IDs | Add-in form và editor | Web catalog → editor schema → export |
|---|---|---|---|---|
| iemm-quyet-dinh-ca-biet → iemm/01-quyet-dinh-ca-biet.docx | nd30 (baseline), iemm-q731 (metadata-only) | decision_individual; iemm-qd-001, web:iemm-01 | Quyết định schema | iemm-01 → quyet_dinh → DOCX exporter |
| iemm-quyet-dinh-ban-hanh → iemm/02-quyet-dinh-ban-hanh-van-ban.docx | nd30, iemm-q731 metadata-only | decision_issue; iemm-qd-ban-hanh-001, web:iemm-02 | Quyết định schema | iemm-02 → quyet_dinh → DOCX exporter |
| iemm-quy-che → iemm/03-quy-che-quy-dinh.docx | nd30, iemm-q731 metadata-only | regulation; iemm-quy-che-001 | Generic fallback; không có web route | Không có → không map qua web editor |
| iemm-van-ban-kem-quyet-dinh → iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx | nd30, iemm-q731 metadata-only | accompanying_document; iemm-van-ban-kem-quyet-dinh-001 | Generic fallback; không có web route | Không có → không map qua web editor |
| iemm-cong-van → iemm/05-cong-van-hanh-chinh.docx | nd30, iemm-q731 metadata-only | official_letter; iemm-cv-001, web:iemm-03 | Công văn schema | iemm-03 → cong_van → DOCX exporter |
| iemm-thong-bao → iemm/06-thong-bao-noi-bo-vien.docx | nd30, iemm-q731 metadata-only | internal_notice; iemm-tb-001, web:iemm-05 | Thông báo schema | iemm-05 → thong_bao → DOCX exporter |
| iemm-to-trinh-vien → iemm/07-to-trinh-cua-vien.docx | nd30, iemm-q731 metadata-only | proposal_institute; iemm-tt-001, web:iemm-04 | Tờ trình schema | iemm-04 → to_trinh → DOCX exporter |
| iemm-to-trinh-don-vi → iemm/08-to-trinh-cua-don-vi-gui-vien.docx | nd30, iemm-q731 metadata-only | proposal_unit; iemm-to-trinh-noi-bo-001, web:iemm-tt-nb | Tờ trình schema | iemm-tt-nb → to_trinh → DOCX exporter |
| iemm-bien-ban → iemm/09-bien-ban.docx | nd30, iemm-q731 metadata-only | minutes; iemm-bb-001, web:iemm-06 | Biên bản schema | iemm-06 → bien_ban → DOCX exporter |
| iemm-van-ban-co-ten-loai → iemm/10-van-ban-co-ten-loai.docx | nd30, iemm-q731 metadata-only | general_titled_document; iemm-van-ban-co-ten-loai-001 | Generic fallback; không có web route | Không có → không map qua web editor |
| iemm-ban-sao → iemm/11-ban-sao-van-ban.docx | nd30, iemm-q731 metadata-only | certified_copy; iemm-ban-sao-001 | Generic fallback; không có web route | Không có → không map qua web editor |
| iemm-thu-moi → iemm/12-thu-moi-hop.docx | nd30, iemm-q731 metadata-only | meeting_invitation; iemm-thu-moi-001, web:iemm-10, web:iemm-thu-moi | Thư mời schema | iemm-10 / iemm-thu-moi → thu_moi → DOCX exporter |
| iemm-thu-hoan-hop → iemm/13-thu-bao-hoan-hop.docx | nd30, iemm-q731 metadata-only | meeting_postponement; iemm-thu-hoan-hop-001 | Generic fallback; không có web route | Không có → không map qua web editor |
| iemm-cong-van-dinh-chinh → iemm/14-cong-van-dinh-chinh.docx | nd30, iemm-q731 metadata-only | correction_letter; iemm-cong-van-dinh-chinh-001, web:iemm-14 | Generic fallback cho Công văn đính chính | iemm-14 → cong_van → DOCX exporter |
| iemm-bao-cao → iemm/15-bao-cao.docx | nd30, iemm-q731 metadata-only | report; iemm-bao-cao-001, web:iemm-07 | Báo cáo schema | iemm-07 → bao_cao → DOCX exporter |
| iemm-ke-hoach → iemm/16-ke-hoach.docx | nd30, iemm-q731 metadata-only | plan; iemm-ke-hoach-001, web:iemm-08 | Generic fallback cho Kế hoạch | iemm-08 → schemaId trống trong catalog → DOCX mapping chưa xác lập |
| iemm-don-xin-nghi-phep → iemm/17-don-xin-nghi-phep.docx | nd30; form nội bộ thiếu owner-approved source | leave_request; iemm-nghi-phep-001, web:iemm-12, web:iemm-don-np | Đơn nghỉ phép schema qua special template ID | iemm-12 → don_nghi_phep → DOCX exporter |
| iemm-chuong-trinh → iemm/18-chuong-trinh-cong-tac.docx | nd30, iemm-q731 metadata-only | work_program; web:iemm-09 | Không có local Add-in catalog item trong catalog.ts | iemm-09 → bao_cao → DOCX exporter (schema dùng lại, chưa chứng minh phù hợp form) |
| iemm-giay-gioi-thieu → iemm/19-giay-gioi-thieu.docx | nd30, iemm-q731 metadata-only | introduction_letter; web:iemm-11 | Không có local Add-in catalog item trong catalog.ts | iemm-11 → cong_van → DOCX exporter (schema dùng lại, chưa chứng minh phù hợp form) |
| iemm-ban-cam-ket → iemm/20-ban-cam-ket.docx | nd30, iemm-q731 metadata-only | commitment; web:iemm-13 | Không có local Add-in catalog item trong catalog.ts | iemm-13 → cong_van → DOCX exporter (schema dùng lại, chưa chứng minh phù hợp form) |
| tvci-cong-van → tvci-cong-van.docx | nd30, iemm-q731, tkv-1456 metadata-only | tvci_official_letter; tvci-cv-001, web:tvci-cv | Công văn schema; runtime path alias tvci-cong-van-template.docx | tvci-cv → cong_van → DOCX exporter; fileName là alias cùng hash canonical |
| tvci-thong-bao → tvci-thong-bao.docx | nd30, iemm-q731, tkv-1456 metadata-only | tvci_notice; tvci-tb-001, web:tvci-tb | Thông báo schema; runtime path alias tvci-thong-bao-template.docx | tvci-tb → thong_bao → DOCX exporter; fileName là alias cùng hash canonical |
| tkv-quyet-dinh → tkv-quyet-dinh.docx | nd30, tkv-1456 metadata-only | tkv_decision; web:tkv-qd | Không có local Add-in catalog item | tkv-qd → quyet_dinh → DOCX exporter; fileName alias cùng hash canonical |

Các route editor cho thấy không phải 23 mẫu đều có form chuyên biệt. WebApp thiếu route cho 5 mẫu IEMM (quy chế, văn bản kèm quyết định, văn bản có tên loại, bản sao, thư hoãn họp); Kế hoạch có schemaId trống; Chương trình công tác/Giấy giới thiệu/Bản cam kết dùng lại schema khác loại; ba mẫu IEMM cuối không có local Add-in catalog item. Các điểm này là P1 về coverage/mapping, chưa phải kết luận sai thể thức. Mọi runtime alias TVCI/TKV trong spec dùng tên file cũ nhưng hash trùng DOCX canonical; render canonical generator không thay việc render qua editor/exporter.

## Ma trận 23 mẫu canonical

Cấu trúc là kết quả aggregate 23/23, không phải chứng nhận đối chiếu riêng với mẫu gốc. Cột render nói về DOCX thực tế; “đại diện xem” là trang đã mở xem bằng mắt. P0 nghĩa là thiếu nguồn/version duyệt để xác nhận phát hành. Trong file:line, “spec” là templates/specs/administrative-templates.v1.json, “visual” là qa/canonical-template-reports/visual.json, “generator” là scripts/generate-canonical-templates.py.

| Mẫu / file canonical | Nguồn và test | Visual DOCX | Sai lệch/chưa xác nhận | Mức | File:line | Required fix và acceptance |
|---|---|---|---|---|---|---|
| Quyết định cá biệt IEMM — 01-quyet-dinh-ca-biet.docx | NĐ30 baseline; QĐ731/PL VII metadata-only; structural aggregate PASS | 1 trang A4; không finding hình học | Căn cứ, điều khoản, khối ký chưa so nguồn | P0 | spec:1617; visual:60; source:16-68 | Cung cấp bản duyệt/version; map từng vùng; DOCX Word render khớp nguồn |
| Quyết định ban hành/phê duyệt — 02-quyet-dinh-ban-hanh-van-ban.docx | NĐ30; QĐ731/PL VII metadata-only; PASS | 1 trang A4; không finding | Nội dung quyết định, phần kèm và ký chưa đối chiếu | P0 | spec:1642; visual:94 | Bản nguồn + version; xác nhận phần kèm/vai trò ký; render Word không tràn/trang trắng |
| Quy chế/quy định — 03-quy-che-quy-dinh.docx | NĐ30; QĐ731 metadata-only; PASS | 1 trang A4; không finding | Điều/khoản/mục chưa so nguồn; Add-in generic, web route thiếu | P0, P1 coverage | spec:1666; visual:128; src/templates/form-schema.ts:196-210 | Bản duyệt; quyết định có hỗ trợ web hay không; nếu có thì tạo route/schema; fixture dài nhiều trang và Word pagination đạt |
| Văn bản ban hành kèm quyết định — 04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx | NĐ30; QĐ731/PL VII metadata-only; PASS | 1 trang A4; không finding | Liên kết quyết định/phụ lục chưa xác nhận; Add-in generic, web route thiếu | P0, P1 coverage | spec:1688; visual:162; src/templates/form-schema.ts:196-210 | Đối chiếu quyết định/văn bản kèm; quyết định hỗ trợ web; nếu có thì tạo schema/route; đúng số-ký hiệu, phụ lục, header/footer |
| Công văn hành chính IEMM — 05-cong-van-hanh-chinh.docx | NĐ30; QĐ731/PL IV/VII metadata-only; PASS | 1 trang A4; đại diện đã xem | Header dài và quốc hiệu/tiêu ngữ wrap; HTML generic khác subject/rule DOCX | P0, P1 preview | spec:1710; visual:196; A4DocumentPreview.tsx:432 | Nguồn duyệt; so header/số-ký hiệu/ngày; sửa preview để khớp DOCX; không wrap sai/thiếu rule |
| Thông báo nội bộ IEMM — 06-thong-bao-noi-bo-vien.docx | NĐ30; QĐ731/PL IV/VII metadata-only; PASS | 1 trang A4; đại diện đã xem | Subject placeholder wrap; chưa so mẫu duyệt; HTML generic thiếu rule | P0, P1 preview | spec:1736; visual:230; A4DocumentPreview.tsx:432 | Nguồn duyệt; so subject/rule/body/nơi nhận; Word/preview khớp và wrap không che nội dung |
| Tờ trình của Viện — 07-to-trinh-cua-vien.docx | NĐ30; QĐ731/PL VII/hướng dẫn metadata-only; PASS | 1 trang A4; đại diện đã xem | Khối kính trình/kiến nghị/ký chưa so nguồn | P0 | spec:1761; visual:264 | Nguồn/version; đối chiếu khối nội dung; render Word với body dài không clipping |
| Tờ trình đơn vị gửi Viện — 08-to-trinh-cua-don-vi-gui-vien.docx | NĐ30; QĐ731/PL VII metadata-only; PASS | 1 trang A4; không finding | Tên/nơi gửi và tuyến trình chưa xác nhận | P0 | spec:1785; visual:298 | Nguồn + quy tắc đơn vị; field xác định; thử tên dài và render Word đúng |
| Biên bản IEMM — 09-bien-ban.docx | NĐ30; QĐ731/PL VII metadata-only; PASS | 1 trang A4; đại diện đã xem | CHỦ TRÌ/THƯ KÝ cùng tên placeholder; schema chỉ một NGUOI_KY nên không nhập độc lập được | P0, P1 role mapping | spec:1808; visual:332; generator:430,468-472; form-schema.ts:153-161 | Xác nhận vai trò từ nguồn; tách field nếu hai người; hai tên độc lập đi tới đúng vị trí DOCX |
| Văn bản có tên loại IEMM — 10-van-ban-co-ten-loai.docx | NĐ30; QĐ731/PL IV/VII metadata-only; PASS | 1 trang A4; không finding | Tên loại chưa so nguồn; Add-in generic, web route thiếu | P0, P1 coverage | spec:1831; visual:366; src/templates/form-schema.ts:196-210 | Bản duyệt; map title/subject/body; quyết định web route; nếu cần thì schema riêng; Word output đúng kiểu |
| Bản sao văn bản — 11-ban-sao-van-ban.docx | NĐ30; QĐ731/PL VII metadata-only; PASS | 1 trang A4; không finding | Dấu/ghi chú chưa so nguồn; Add-in generic, web route thiếu | P0, P1 coverage | spec:1854; visual:400; src/templates/form-schema.ts:196-210 | Bản gốc/version; quyết định web route; nếu cần thì schema riêng; đối chiếu dấu hiệu bản sao, Word không tách nhãn |
| Thư mời họp — 12-thu-moi-hop.docx | NĐ30; QĐ731/PL VII metadata-only; PASS | 1 trang A4; không finding | Người nhận/thời gian/địa điểm/ký chưa đối chiếu | P0 | spec:1876; visual:434 | Nguồn duyệt; test tên dài; đúng field và không tràn |
| Thư báo hoãn họp — 13-thu-bao-hoan-hop.docx | NĐ30; QĐ731/PL VII metadata-only; PASS | 1 trang A4; không finding | Lịch cũ/mới chưa so nguồn; Add-in generic, web route thiếu | P0, P1 coverage | spec:1900; visual:468; src/templates/form-schema.ts:196-210 | Nguồn/version; quyết định web route; nếu hỗ trợ thì schema riêng; đúng lịch/nơi nhận/wording trong Word |
| Công văn đính chính — 14-cong-van-dinh-chinh.docx | NĐ30; QĐ731/PL VII/quy chế chính metadata-only; PASS | 1 trang A4; không finding | Văn bản gốc chưa đối chiếu; web route dùng schema công văn chung | P0, P1 mapping | spec:1922; visual:502; web_app/src/templates/catalog.ts:544-562 | Có nguồn/văn bản được đính chính; xác nhận schema chuyên biệt hay dùng chung; tham chiếu và nội dung sửa đúng |
| Báo cáo IEMM — 15-bao-cao.docx | NĐ30; QĐ731/PL IV/VII metadata-only; PASS | 1 trang A4; đại diện đã xem | Chưa thử dữ liệu dài/bảng; chưa xác nhận pagination | P0, P1 pagination | spec:1946; visual:536 | Nguồn duyệt + fixture nhiều mục/bảng; Word pagination nhiều trang đúng, không trang trắng |
| Kế hoạch IEMM — 16-ke-hoach.docx | NĐ30; QĐ731/PL IV/VII metadata-only; PASS | 1 trang A4; không finding | Bảng/mốc thời gian chưa so nguồn; web schemaId trống, Add-in generic | P0, P1 mapping | spec:1970; visual:570; web_app/src/templates/catalog.ts:364-374; src/templates/form-schema.ts:196-210 | Nguồn + bảng nhiều hàng; gán schemaId/form đúng hoặc xác nhận generic; cột/ký đúng, không cắt hàng |
| Đơn nghỉ phép IEMM — 17-don-xin-nghi-phep.docx | NĐ30 baseline; nội bộ tự định nghĩa, chưa có bản owner-approved/version; PASS | 1 trang A4; đại diện đã xem | Chưa xác nhận field/luồng duyệt | P0 | spec:1994; visual:604; provenance:146-155 | Owner cung cấp mẫu/quyết định duyệt nội bộ; field và khối ký khớp |
| Chương trình công tác — 18-chuong-trinh-cong-tac.docx | NĐ30; QĐ731 metadata-only; PASS | 1 trang A4; không finding | Bảng/lịch chưa đối chiếu; web dùng schema báo cáo, không có local Add-in catalog | P0, P1 mapping | spec:2018; visual:638; web_app/src/templates/catalog.ts:394-404 | Nguồn + bảng nhiều dòng; quyết định schema chuyên biệt hay dùng báo cáo; form và DOCX đúng cột/hàng/phân trang |
| Giấy giới thiệu — 19-giay-gioi-thieu.docx | NĐ30; QĐ731 metadata-only; PASS | 1 trang A4; không finding | Web dùng schema công văn; không có local Add-in catalog | P0, P1 mapping | spec:2041; visual:672; web_app/src/templates/catalog.ts:454-464 | Nguồn duyệt; quyết định schema chuyên biệt hay dùng chung; field/wording đúng và DOCX qua luồng phát hành |
| Bản cam kết — 20-ban-cam-ket.docx | NĐ30; QĐ731 metadata-only; PASS | 1 trang A4; đại diện đã xem | Web dùng schema công văn; Add-in route thiếu; hai vai trò ký cùng dùng {HO_TEN_NGUOI_KY} | P0, P1 role/schema mapping | spec:2063; visual:706; generator:430,468-472; form-schema.ts:153-161; web catalog:514-524 | Xác nhận nguồn/vai trò; tách field người ký; quyết định schema riêng hay dùng chung; hai tên map đúng |
| Công văn TVCI — tvci-cong-van.docx | NĐ30; QĐ731/QĐ1456 metadata-only; spec yêu cầu xác nhận department line; PASS | 1 trang A4; đại diện đã xem | Hierarchy/header dài và quốc hiệu/tiêu ngữ wrap; department line chưa nguồn xác nhận | P0, P1 header | spec:2085; visual:740; source:70-117 | Lấy bản duyệt/phụ lục; xác nhận cấp cơ quan, department line; header khớp, không wrap sai |
| Thông báo TVCI — tvci-thong-bao.docx | NĐ30; QĐ731/QĐ1456 metadata-only; PASS | 1 trang A4; không finding | Hierarchy, subject, nơi nhận chưa so nguồn duyệt | P0 | spec:2118; visual:774; source:70-117 | Bản duyệt/version; so header/subject/nơi nhận; test nội dung dài qua Word |
| Quyết định TKV — tkv-quyet-dinh.docx | NĐ30; QĐ1456/PL1-4 metadata-only; repo ghi nội dung QĐ1456 chưa có; PASS | 1 trang A4; đại diện đã xem | Header còn {CO_QUAN_CHU_QUAN}; cơ cấu chưa xác nhận; không có local Add-in catalog route | P0, P1 unresolved field/coverage | spec:2150,2168; visual:808; source:70-117; web catalog:87-97 | Lấy QĐ1456/phụ lục; xác nhận hierarchy/required field và kênh hỗ trợ; không placeholder, Word khớp nguồn |

## Các DOCX còn lại trong thư viện

Cả các file dưới đây đều đã render riêng thành một trang A4, không có finding clipping/overlap; không qua canonical structural/semantic QA, không có nguồn/version được duyệt để chứng nhận. P0 nếu quảng bá/phát hành lại; acceptance cho từng file là owner quyết định còn dùng, cung cấp mẫu gốc/version, mapping và DOCX Word render đối chiếu đạt. Nếu chưa làm được, không cung cấp như mẫu chính thức.

| File | Bằng chứng nguồn / file:line | Mức và xử lý |
|---|---|---|
| templates/iemm-bien-ban-template.docx | Không thấy nguồn/version; docs/template-audit.md:157 | P0 nếu phát hành; audit riêng |
| templates/iemm-cong-van-template.docx | Không thấy nguồn/version; docs/template-audit.md:158 | P0 nếu phát hành; audit riêng |
| templates/iemm-don-xin-nghi-phep-template.docx | Không thấy nguồn/version; docs/template-audit.md:159 | P0 nếu phát hành; audit riêng |
| templates/iemm-quyet-dinh-template.docx | Không thấy nguồn/version; docs/template-audit.md:160 | P0 nếu phát hành; audit riêng |
| templates/iemm-thong-bao-template.docx | Không thấy nguồn/version; docs/template-audit.md:162 | P0 nếu phát hành; audit riêng |
| templates/iemm-thu-moi-template.docx | Không thấy nguồn/version; docs/template-audit.md:163 | P0 nếu phát hành; audit riêng |
| templates/iemm-to-trinh-noi-bo-template.docx | Không thấy nguồn/version; docs/template-audit.md:164 | P0 nếu phát hành; audit riêng |
| templates/iemm-to-trinh-template.docx | Không thấy nguồn/version; docs/template-audit.md:165 | P0 nếu phát hành; audit riêng |
| templates/iemm-van-ban-co-ten-loai-template.docx | Không thấy nguồn/version; docs/template-audit.md:166 | P0 nếu phát hành; audit riêng |
| templates/iemm/10-van-ban-chung.docx | Không thấy nguồn/version; docs/template-audit.md:176 | P0 nếu phát hành; audit riêng |
| templates/dang-sample.docx | Sample/quarantined; docs/template-audit.md:34 | P0 nếu bỏ quarantine; giữ là fixture |
| templates/iemm-sample.docx | Sample/quarantined; docs/template-audit.md:55 | P0 nếu bỏ quarantine; giữ là fixture |
| templates/tvci-sample.docx | Sample/quarantined; docs/template-audit.md:54 | P0 nếu bỏ quarantine; giữ là fixture |
| templates/tkv-sample.docx | Sample/quarantined; docs/template-audit.md:190 | P0 nếu bỏ quarantine; giữ là fixture |
| templates/sample-template.docx | Fixture/quarantined; docs/template-audit.md:188 | P0 nếu promotion; giữ là fixture |

## Kiểm tra hình thức và giới hạn

- Spec chung ghi A4 dọc 210×297 mm; lề trên/dưới/trái/phải 20/20/30/15 mm; Times New Roman đen; body 13pt, căn đều, line spacing 1.2, thụt dòng đầu 10 mm; header 2 cột; title/subject 13pt; page field 13pt giữa đầu trang, ẩn trang đầu; footer IEMM 9pt (administrative-templates.v1.json:190-370).
- Validator kiểm tra trang/lề, bảng header 2 cột, TNR/đen trên run, một số cỡ chữ/nhãn/title/subject/symbol, hierarchy, chữ ký/nơi nhận và page field/footer. Validator không áp đặt mọi body paragraph phải đúng cỡ/căn/spacing; không xác minh tên/người ký theo role, hoặc đối chiếu bố cục 3 cột với nguồn.
- Ảnh đã xem cho thấy header tổ chức dài và quốc hiệu/tiêu ngữ wrap; chưa gọi đây là sai quy định vì thiếu mẫu gốc. Thông báo có subject placeholder wrap. Đơn nghỉ phép có ba vai trò trong ba cột nhưng lặp {HO_TEN_NGUOI_KY}; biên bản có CHỦ TRÌ/THƯ KÝ nhưng lặp placeholder; bản cam kết có hai vai trò ký cùng placeholder. Quyết định TKV có {CO_QUAN_CHU_QUAN}. Xác minh với nguồn/owner trước khi kết luận đây là sai thể thức.
- Test suite có mutation/semantic checks và synthetic long-document pagination test; không đại diện dữ liệu thực cho 23 form qua mọi exporter. Các báo cáo cũ structural/deterministic/runtime-parity/visual pass xác nhận QA file/spec hiện tại, không phải nguồn duyệt.

## Gate chấp nhận cho từng mẫu

1. Cung cấp DOCX/PDF gốc đã được đơn vị có thẩm quyền duyệt; ghi owner/cơ quan, số quyết định hoặc duyệt nội bộ, ngày/version hiệu lực, hash và đường dẫn truy cập.
2. Mapping có thể kiểm tra từng vùng: quốc hiệu/tiêu ngữ/header; số-ký hiệu; địa danh/ngày; title/subject; body/bảng; nơi nhận; từng vai trò/người ký; header/footer/page number; schema/form field → editor → đúng DOCX exporter. Chỉ đánh dấu nguồn đạt khi file/version thực có và hash đối chiếu.
3. Điền dữ liệu đại diện cho từng type, gồm body dài, bảng nhiều dòng và người ký khác nhau theo mẫu. Xuất bằng đúng luồng định phát hành (Add-in hoặc Web app), render bằng Word/Office mục tiêu, lưu PDF/ảnh từng trang và so với bản gốc. HTML preview/canonical generator render không thay được bước này.
4. Xác nhận A4/portrait, lề, TNR/cỡ chữ/căn/spacing, quốc hiệu/tiêu ngữ/gạch chân, số-ký hiệu, ngày/nơi ban hành, body/bảng, nơi nhận, tên/vai trò ký, header/footer, pagination; không clipping, overlap, trang trắng ngoài ý muốn hoặc placeholder chưa map.
5. Lưu kết quả theo hash source, form/schema, exporter, DOCX và PDF/ảnh. Chỉ đạt khi mọi check của mẫu có bằng chứng truy xuất được và DOCX thực tế khớp nguồn/version đã duyệt.

**TEMP render evidence:** C:\Users\HungX\AppData\Local\Temp\tvci-canonical-audit-20261016-2a3e6ef632334fd58cd92fda09d3acf8\ (render/report 23 canonical, structural report và 15 DOCX ngoài canonical). Không truy cập binary nguồn nội bộ ngoài workspace.

