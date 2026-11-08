# Audit độ phủ token `{...}` trên 23 DOCX canonical/runtime — 2026-10-19

## Kết luận

**P0 — độ phủ điền form chưa đạt; không gọi là pass.** Báo cáo cấu trúc hiện có ghi `passed` cho **23/23** canonical và parity ghi `passed` cho **23/23** runtime. Hash hiện tại của cả 23 canonical và 23 runtime khớp các báo cáo đó, nhưng validator/parity không đo việc form có field để thay từng token.

Trong 23 mẫu có **272** lần xuất hiện, **44** tên token khác nhau và **240** cặp mẫu–token duy nhất. Theo schema/tag/alias Word Add-in đang chạy: **35 exact + 28 alias = 63 cặp có field**, còn **177 MISSING**. Tỷ lệ map là 26.2%. Các mẫu không có content-control tag trong OOXML; đường đi hiện tại phụ thuộc token fallback.

web_app có schema route cho 18/23 mẫu; so tên field/key/tag/alias trong schema cho **66 exact + 5 alias = 71 cặp schema-level**, còn **169 MISSING**. Đây **không phải** xác nhận web_app điền được các DOCX này: text fallback hiện chỉ thay `{{KEY}}` và `[KEY]`, trong khi 23 DOCX dùng `{KEY}` đơn.

## Phạm vi, phương pháp và ý nghĩa trạng thái

- Nguồn danh sách 23 canonical, `runtimePath` và `catalogIds`: `templates/specs/administrative-templates.v1.json`; Word Add-in route/schema: `src/templates/catalog.ts` + `src/templates/form-schema.ts`; web route/schema: `web_app/src/templates/catalog.ts` + `web_app/src/templates/form-schema.ts`.
- Python `zipfile`/OOXML quét tất cả `w:p` trong `word/document.xml`, `header*.xml`, `footer*.xml`, footnotes/endnotes/comments nếu có. Vì duyệt mọi paragraph OOXML đệ quy nên gồm paragraph trong bảng và bảng lồng. Ghép mọi `w:t` trong cùng paragraph để phát hiện token qua run; kiểm tra từng kết quả có nằm trọn trong một `w:r` hay không. `python-docx 1.2.0` hiện có trong môi trường; dùng OOXML để giữ ranh giới run và cover cả header/footer.
- Kết quả quét: token nằm ở `word/document.xml` (body/table), không thấy token trong header/footer hay phần khác; **0** token bị tách qua run; **0** content-control tag (`w:sdtPr/w:tag`) trong 23 canonical. Mỗi runtime có đúng tập và số lần token như canonical (**23/23**); các bản runtime cũng byte-exact theo `runtime-parity.json`.
- `MISSING` ở bảng dưới nghĩa là token không resolve thành field trong schema đang gắn cho route theo phép so exact/alias hiện hành. Đây là độ phủ schema/token; không giả định giá trị đúng đã được điền trong Word/web.
- Validator `passed` 23/23 chỉ là kết quả structural/semantic và parity hiện lưu trong `qa/canonical-template-reports/`; không chứng minh mọi token đã được thay. Theo yêu cầu, trạng thái fill coverage là **P0**.
- Không chạy test suite hay Docker; không có Word host được dùng, nên **Office E2E chưa xác minh**. Không sửa code, DOCX, catalog hoặc báo cáo khác; file này là artifact duy nhất của task.

## Phân tuyến Word Add-in và web_app

| Kết quả route | Số mẫu | Mẫu |
|---|---:|---|
| Có route Word Add-in | 19 | catalog Word có record; xem bảng chi tiết từng mẫu |
| Trong đó generic fallback Word | 7 | `iemm/03-quy-che-quy-dinh.docx`, `iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx`, `iemm/10-van-ban-co-ten-loai.docx`, `iemm/11-ban-sao-van-ban.docx`, `iemm/13-thu-bao-hoan-hop.docx`, `iemm/14-cong-van-dinh-chinh.docx`, `iemm/16-ke-hoach.docx` |
| Canonical/runtime có nhưng thiếu route Word | 4 | `iemm/18-chuong-trinh-cong-tac.docx`, `iemm/19-giay-gioi-thieu.docx`, `iemm/20-ban-cam-ket.docx`, `tkv-quyet-dinh.docx` |
| Có web_app route/schema | 18 | catalog web có record; xem bảng chi tiết |
| Có cả Word và web route | 14 | 14 mẫu |
| Word-only (đều generic fallback) | 5 | `iemm/03-quy-che-quy-dinh.docx`, `iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx`, `iemm/10-van-ban-co-ten-loai.docx`, `iemm/11-ban-sao-van-ban.docx`, `iemm/13-thu-bao-hoan-hop.docx` |
| web-only, thiếu Word Add-in route | 4 | `iemm/18-chuong-trinh-cong-tac.docx`, `iemm/19-giay-gioi-thieu.docx`, `iemm/20-ban-cam-ket.docx`, `tkv-quyet-dinh.docx` |
| Không có web_app route | 5 | `iemm/03-quy-che-quy-dinh.docx`, `iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx`, `iemm/10-van-ban-co-ten-loai.docx`, `iemm/11-ban-sao-van-ban.docx`, `iemm/13-thu-bao-hoan-hop.docx` |

Word Add-in có 8 schema loại văn bản: Công văn, Quyết định, Thông báo, Tờ trình, Báo cáo, Biên bản, Thư mời, Đơn nghỉ phép. Resolver theo thứ tự: override đầy đủ theo ID (`iemm-to-trinh-noi-bo-001`), mapping loại theo ID (`iemm-nghi-phep-001`), `documentType`, rồi generic fallback. Generic fallback chỉ tạo field `NOI_DUNG_CHUNG` với `wordTarget: manual`; field đó không liên kết bất cứ brace token nào. Trong 19 record Word route, 7 route rơi vào generic.

Token fallback Word hiện resolve tag trùng chính xác trước, rồi chỉ dùng `SCHEMA_TOKEN_FIELD_CANDIDATES` ở `src/word/form-content-control.service.ts`. Các alias token→tag thực sự khác tên gồm `{SO_VAN_BAN}`→`SO_KY_HIEU`, `{NGAY_THANG}`→`NGAY_BAN_HANH`, `{HO_TEN_NGUOI_KY}`→`NGUOI_KY`, và `{KINH_GUI}`→tag phù hợp đầu tiên trong `KINH_GUI`/`NOI_NHAN_TRUC_TIEP`/`DOI_TUONG_NHAN`. Không có binding cho phần lớn token còn lại. Token `CAN_CU_1/2`, `DIEU_1/2/3` là index riêng; ánh xạ tất cả vào một repeatable field mà không có index-aware value selection sẽ không đủ để điền đúng từng token.

Các route khác nhau đáng chú ý:

- `iemm/18-chuong-trinh-cong-tac.docx`, `iemm/19-giay-gioi-thieu.docx`, `iemm/20-ban-cam-ket.docx`, `tkv-quyet-dinh.docx`: canonical/runtime tồn tại và web_app có schema route, nhưng không có Word Add-in catalog record.
- `iemm/03`, `04`, `10`, `11`, `13`: có Word catalog record nhưng dùng generic fallback; không có web_app route.
- `iemm/16-ke-hoach.docx`: Word route generic fallback, nhưng web_app route `ke_hoach` có field aliases riêng.
- web_app thay brace token theo value key bằng regex cho `{{KEY}}` và `[KEY]` (`web_app/src/templates/engine.ts`); canonical dùng `{KEY}`. Bởi vậy các con số web schema-level trong bảng không được tính là fill pass cho DOCX gốc. Web form là catalog/schema độc lập, không đồng nhất với Word Add-in.

## Token không nhập trực tiếp và token optional

- **Không nhập tự do:** `{LOAI_VAN_BAN}` ở `iemm/10-van-ban-co-ten-loai.docx` là mã loại văn bản theo loại được chọn; không có field Word/web route và nên là giá trị suy ra từ mẫu/loại văn bản. `{CO_QUAN_CHU_QUAN}` ở `tkv-quyet-dinh.docx` là thông tin profile tổ chức; web route map alias tới `parentAgencyName` có giá trị mặc định và không bắt buộc. Hiện Word không có route cho mẫu TKV. Đây là phân loại dựa trên ngữ cảnh token và cấu hình catalog/schema.
- `{KY_HIEU}` là mã/ký hiệu mẫu và không có Word binding hiện hành. Không phân loại chung là static vì web schema `chuong_trinh_cong_tac` và `giay_gioi_thieu` khai báo `KY_HIEU` là field bắt buộc; cần giữ khác biệt theo route.
- **Optional trong Word:** `iemm/08-to-trinh-cua-don-vi-gui-vien.docx`: `{HO_TEN_NGUOI_VIET_TO_TRINH_TUY_CHON}` → `HO_TEN_NGUOI_VIET_TO_TRINH_TUY_CHON`. Hàm fallback bỏ qua value rỗng, nên nếu để trống token literal có thể còn nguyên.
- **Optional trong web schema:** `iemm/06-thong-bao-noi-bo-vien.docx`: `{NOI_NHAN}` → `NOI_NHAN`; `iemm/07-to-trinh-cua-vien.docx`: `{NOI_NHAN}` → `NOI_NHAN`; `iemm/15-bao-cao.docx`: `{NOI_NHAN}` → `NOI_NHAN`; `iemm/16-ke-hoach.docx`: `{NOI_NHAN}` → `NOI_NHAN`; `iemm/18-chuong-trinh-cong-tac.docx`: `{NOI_NHAN}` → `NOI_NHAN`; `tvci-thong-bao.docx`: `{NOI_NHAN}` → `NOI_NHAN`; `tkv-quyet-dinh.docx`: `{CO_QUAN_CHU_QUAN}` → `parentAgencyName`. Requiredness khác nhau giữa Word và web; optional ở schema không tự chứng minh token đã được xóa khi value rỗng.
- Spec kê **45** placeholder; token được kê nhưng không xuất hiện trong 23 DOCX: `DON_VI_NHAN`. Không tìm thấy token hiện hành nào ngoài danh sách placeholder trong spec.

## Ma trận từng mẫu và từng token

Mỗi hàng liệt kê token unique trong mẫu, số lần xuất hiện, field/tag/alias chính xác theo schema hiện hành hoặc `MISSING`. Dấu `†` chỉ giá trị cấu hình/loại không nên nhập tự do; `‡` chỉ ký hiệu cần quyết định theo route.

### `iemm/01-quyet-dinh-ca-biet.docx`

- **Canonical → runtime:** `iemm/01-quyet-dinh-ca-biet.docx` → `/templates/iemm/01-quyet-dinh-ca-biet.docx`
- **Catalog/schema:** Word `iemm-qd-001` → schema `Quyết định`; web `iemm-01` → schema `quyet_dinh`
- **Token scan:** 13 lần xuất hiện, 13 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 5/13; web_app 2/13 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | Trích yếu [`TRICH_YEU`] | Về việc [`TRICH_YEU`] |
| `{CAN_CU_1}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{CAN_CU_2}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_1}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_2}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_3}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/02-quyet-dinh-ban-hanh-van-ban.docx`

- **Canonical → runtime:** `iemm/02-quyet-dinh-ban-hanh-van-ban.docx` → `/templates/iemm/02-quyet-dinh-ban-hanh-van-ban.docx`
- **Catalog/schema:** Word `iemm-qd-ban-hanh-001` → schema `Quyết định`; web `iemm-02` → schema `quyet_dinh`
- **Token scan:** 12 lần xuất hiện, 11 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 4/11; web_app 1/11 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TEN_VAN_BAN}` ×2 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{CAN_CU_1}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_2}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_3}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/03-quy-che-quy-dinh.docx`

- **Canonical → runtime:** `iemm/03-quy-che-quy-dinh.docx` → `/templates/iemm/03-quy-che-quy-dinh.docx`
- **Catalog/schema:** Word `iemm-quy-che-001` → schema `generic` *(generic fallback)*; web: **không có route**
- **Token scan:** 11 lần xuất hiện, 7 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/7; web_app 0/7 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{KY_HIEU}` ‡ ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{DIA_DANH}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NGAY_THANG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NOI_DUNG}` ×3 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |

### `iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx`

- **Canonical → runtime:** `iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx` → `/templates/iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx`
- **Catalog/schema:** Word `iemm-van-ban-kem-quyet-dinh-001` → schema `generic` *(generic fallback)*; web: **không có route**
- **Token scan:** 13 lần xuất hiện, 10 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/10; web_app 0/10 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{DIA_DANH}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NGAY_THANG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{TEN_VAN_BAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{KY_HIEU}` ‡ ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NOI_DUNG}` ×3 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{THOI_GIAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |

### `iemm/05-cong-van-hanh-chinh.docx`

- **Canonical → runtime:** `iemm/05-cong-van-hanh-chinh.docx` → `/templates/iemm/05-cong-van-hanh-chinh.docx`
- **Catalog/schema:** Word `iemm-cv-001` → schema `Công văn`; web `iemm-03` → schema `cong_van`
- **Token scan:** 10 lần xuất hiện, 10 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 7/10; web_app 4/10 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | Trích yếu V/v [`TRICH_YEU`] | Trích yếu nội dung [`TRICH_YEU`] |
| `{KINH_GUI}` ×1 | Kính gửi [`NOI_NHAN_TRUC_TIEP`] — alias `{KINH_GUI}` → `NOI_NHAN_TRUC_TIEP` | Kính gửi [`KINH_GUI`] |
| `{NOI_DUNG}` ×1 | Nội dung [`NOI_DUNG`] | Nội dung công văn [`NOI_DUNG`] |
| `{NOI_NHAN}` ×1 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/06-thong-bao-noi-bo-vien.docx`

- **Canonical → runtime:** `iemm/06-thong-bao-noi-bo-vien.docx` → `/templates/iemm/06-thong-bao-noi-bo-vien.docx`
- **Catalog/schema:** Word `iemm-tb-001` → schema `Thông báo`; web `iemm-05` → schema `thong_bao`
- **Token scan:** 9 lần xuất hiện, 9 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 5/9; web_app 3/9 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | Về việc [`TRICH_YEU`] |
| `{NOI_DUNG}` ×1 | Nội dung [`NOI_DUNG`] | Nội dung thông báo [`NOI_DUNG`] |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] *(optional)* |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/07-to-trinh-cua-vien.docx`

- **Canonical → runtime:** `iemm/07-to-trinh-cua-vien.docx` → `/templates/iemm/07-to-trinh-cua-vien.docx`
- **Catalog/schema:** Word `iemm-tt-001` → schema `Tờ trình`; web `iemm-04` → schema `to_trinh`
- **Token scan:** 13 lần xuất hiện, 10 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 5/10; web_app 3/10 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | Về việc [`TRICH_YEU`] |
| `{KINH_GUI}` ×1 | Kính gửi [`KINH_GUI`] | Kính gửi [`KINH_GUI`] |
| `{CAN_CU_1}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_DUNG}` ×3 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×2 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] *(optional)* |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/08-to-trinh-cua-don-vi-gui-vien.docx`

- **Canonical → runtime:** `iemm/08-to-trinh-cua-don-vi-gui-vien.docx` → `/templates/iemm/08-to-trinh-cua-don-vi-gui-vien.docx`
- **Catalog/schema:** Word `iemm-to-trinh-noi-bo-001` → schema `Tờ trình`; web `iemm-tt-nb` → schema `to_trinh`
- **Token scan:** 12 lần xuất hiện, 10 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 9/10; web_app 2/10 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{DON_VI_TRINH}` ×1 | Đơn vị trình [`DON_VI_TRINH`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày tháng [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | Trích yếu [`TRICH_YEU`] | Về việc [`TRICH_YEU`] |
| `{KINH_GUI}` ×1 | Kính gửi [`KINH_GUI`] | Kính gửi [`KINH_GUI`] |
| `{CAN_CU_1}` ×1 | Căn cứ [`CAN_CU_1`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_DUNG}` ×3 | Nội dung [`NOI_DUNG`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_VIET_TO_TRINH_TUY_CHON}` ×1 | Họ tên người viết tờ trình (nếu có) [`HO_TEN_NGUOI_VIET_TO_TRINH_TUY_CHON`] *(optional)* | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{CHUC_DANH_NGUOI_KY_PHONG}` ×1 | Chức danh người ký phòng [`CHUC_DANH_NGUOI_KY_PHONG`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY_PHONG}` ×1 | Họ tên người ký phòng [`HO_TEN_NGUOI_KY_PHONG`] | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/09-bien-ban.docx`

- **Canonical → runtime:** `iemm/09-bien-ban.docx` → `/templates/iemm/09-bien-ban.docx`
- **Catalog/schema:** Word `iemm-bb-001` → schema `Biên bản`; web `iemm-06` → schema `bien_ban`
- **Token scan:** 14 lần xuất hiện, 13 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 6/13; web_app 5/13 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{KY_HIEU}` ‡ ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | Tên biên bản [`TEN_BIEN_BAN`] — alias `{TRICH_YEU}` → `TEN_BIEN_BAN` |
| `{THOI_GIAN}` ×1 | Thời gian [`THOI_GIAN`] | Thời gian lập [`THOI_GIAN`] |
| `{DIA_DIEM}` ×1 | Địa điểm [`DIA_DIEM`] | Địa điểm [`DIA_DIEM`] |
| `{CHU_TRI}` ×1 | Chủ trì [`CHU_TRI`] | Chủ trì cuộc họp [`CHU_TRI`] |
| `{THU_KY}` ×1 | Thư ký [`THU_KY`] | Thư ký [`THU_KY`] |
| `{NGUOI_DU_HOP}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_DUNG}` ×2 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_CHU_TRI}` ×1 | Họ tên ký (Chủ trì) [`HO_TEN_CHU_TRI`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_THU_KY}` ×1 | Họ tên ký (Thư ký) [`HO_TEN_THU_KY`] | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/10-van-ban-co-ten-loai.docx`

- **Canonical → runtime:** `iemm/10-van-ban-co-ten-loai.docx` → `/templates/iemm/10-van-ban-co-ten-loai.docx`
- **Catalog/schema:** Word `iemm-van-ban-co-ten-loai-001` → schema `generic` *(generic fallback)*; web: **không có route**
- **Token scan:** 11 lần xuất hiện, 10 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/10; web_app 0/10 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{LOAI_VAN_BAN}` † ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{DIA_DANH}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NGAY_THANG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{TEN_VAN_BAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{TRICH_YEU}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NOI_DUNG}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NOI_NHAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |

### `iemm/11-ban-sao-van-ban.docx`

- **Canonical → runtime:** `iemm/11-ban-sao-van-ban.docx` → `/templates/iemm/11-ban-sao-van-ban.docx`
- **Catalog/schema:** Word `iemm-ban-sao-001` → schema `generic` *(generic fallback)*; web: **không có route**
- **Token scan:** 13 lần xuất hiện, 9 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/9; web_app 0/9 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{KY_HIEU}` ‡ ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{DIA_DANH}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NGAY_THANG}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{VAN_BAN_GOC}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{TRICH_YEU}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{CHUC_VU_NGUOI_KY}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{HO_TEN_NGUOI_KY}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NOI_NHAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |

### `iemm/12-thu-moi-hop.docx`

- **Canonical → runtime:** `iemm/12-thu-moi-hop.docx` → `/templates/iemm/12-thu-moi-hop.docx`
- **Catalog/schema:** Word `iemm-thu-moi-001` → schema `Thư mời`; web `iemm-10` → schema `thu_moi`
- **Token scan:** 12 lần xuất hiện, 12 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 4/12; web_app 2/12 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | Lý do mời [`LY_DO`] — alias `{TRICH_YEU}` → `LY_DO` |
| `{KINH_GUI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | Kính mời [`KINH_GUI`] |
| `{THOI_GIAN}` ×1 | Thời gian [`THOI_GIAN`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DIEM}` ×1 | Địa điểm [`DIA_DIEM`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{CHU_TRI}` ×1 | Chủ trì [`CHU_TRI`] | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_DUNG}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/13-thu-bao-hoan-hop.docx`

- **Canonical → runtime:** `iemm/13-thu-bao-hoan-hop.docx` → `/templates/iemm/13-thu-bao-hoan-hop.docx`
- **Catalog/schema:** Word `iemm-thu-hoan-hop-001` → schema `generic` *(generic fallback)*; web: **không có route**
- **Token scan:** 13 lần xuất hiện, 12 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/12; web_app 0/12 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{KY_HIEU}` ‡ ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{DIA_DANH}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NGAY_THANG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{TRICH_YEU}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{KINH_GUI}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{THOI_GIAN}` ×2 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{DIA_DIEM}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{LY_DO}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{NOI_NHAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có web_app route |

### `iemm/14-cong-van-dinh-chinh.docx`

- **Canonical → runtime:** `iemm/14-cong-van-dinh-chinh.docx` → `/templates/iemm/14-cong-van-dinh-chinh.docx`
- **Catalog/schema:** Word `iemm-cong-van-dinh-chinh-001` → schema `generic` *(generic fallback)*; web `iemm-14` → schema `cong_van`
- **Token scan:** 12 lần xuất hiện, 12 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/12; web_app 3/12 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | Trích yếu nội dung [`TRICH_YEU`] |
| `{KINH_GUI}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | Kính gửi [`KINH_GUI`] |
| `{VAN_BAN_GOC}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{SAI_NOI_DUNG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DUNG_NOI_DUNG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | Nơi nhận [`NOI_NHAN`] |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/15-bao-cao.docx`

- **Canonical → runtime:** `iemm/15-bao-cao.docx` → `/templates/iemm/15-bao-cao.docx`
- **Catalog/schema:** Word `iemm-bao-cao-001` → schema `Báo cáo`; web `iemm-07` → schema `bao_cao`
- **Token scan:** 11 lần xuất hiện, 8 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 5/8; web_app 3/8 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | Về việc [`TRICH_YEU`] |
| `{NOI_DUNG}` ×4 | Nội dung [`NOI_DUNG`] | Kết quả đạt được [`KET_QUA`] — alias `{NOI_DUNG}` → `KET_QUA` |
| `{NOI_NHAN}` ×1 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] *(optional)* |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/16-ke-hoach.docx`

- **Canonical → runtime:** `iemm/16-ke-hoach.docx` → `/templates/iemm/16-ke-hoach.docx`
- **Catalog/schema:** Word `iemm-ke-hoach-001` → schema `generic` *(generic fallback)*; web `iemm-08` → schema `ke_hoach`
- **Token scan:** 13 lần xuất hiện, 10 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/10; web_app 3/10 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | Về việc [`TRICH_YEU`] |
| `{NOI_DUNG}` ×4 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | Nội dung kế hoạch [`NOI_DUNG_KE_HOACH`] — alias `{NOI_DUNG}` → `NOI_DUNG_KE_HOACH` |
| `{THOI_GIAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | Nơi nhận [`NOI_NHAN`] *(optional)* |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — generic fallback chỉ có `NOI_DUNG_CHUNG` (`manual`) | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/17-don-xin-nghi-phep.docx`

- **Canonical → runtime:** `iemm/17-don-xin-nghi-phep.docx` → `/templates/iemm/17-don-xin-nghi-phep.docx`
- **Catalog/schema:** Word `iemm-nghi-phep-001` → schema `Đơn nghỉ phép`; web `iemm-12` → schema `don_nghi_phep`
- **Token scan:** 13 lần xuất hiện, 12 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 1/12; web_app 1/12 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{KINH_GUI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_LAM_DON}` ×2 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_BAT_DAU}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_KET_THUC}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{SO_NGAY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{LY_DO}` ×1 | Lý do [`LY_DO`] | Lý do xin nghỉ [`LY_DO`] |
| `{NGUOI_BAN_GIAO}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_TRUONG_DON_VI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_LANH_DAO_PHE_DUYET}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |

### `iemm/18-chuong-trinh-cong-tac.docx`

- **Canonical → runtime:** `iemm/18-chuong-trinh-cong-tac.docx` → `/templates/iemm/18-chuong-trinh-cong-tac.docx`
- **Catalog/schema:** Word: **không có route Add-in**; web `iemm-09` → schema `chuong_trinh_cong_tac`
- **Token scan:** 14 lần xuất hiện, 12 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/12; web_app 12/12 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Số văn bản [`SO_VAN_BAN`] |
| `{KY_HIEU}` ‡ ×1 | **MISSING** — không có route trong catalog Word Add-in | Ký hiệu [`KY_HIEU`] |
| `{DIA_DANH}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Địa danh [`DIA_DANH`] |
| `{NGAY_THANG}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Ngày ban hành [`NGAY_THANG`] |
| `{TRICH_YEU}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Về việc / nội dung chương trình [`TRICH_YEU`] |
| `{NOI_DUNG}` ×3 | **MISSING** — không có route trong catalog Word Add-in | Mục đích, nội dung và phân công [`NOI_DUNG`] |
| `{THOI_GIAN}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Thời gian thực hiện [`THOI_GIAN`] |
| `{DIA_DIEM}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Địa điểm thực hiện [`DIA_DIEM`] |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Đơn vị chủ trì [`DON_VI_CHU_TRI`] |
| `{NOI_NHAN}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Nơi nhận [`NOI_NHAN`] *(optional)* |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Chức vụ người ký [`CHUC_VU_NGUOI_KY`] |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Họ tên người ký [`HO_TEN_NGUOI_KY`] |

### `iemm/19-giay-gioi-thieu.docx`

- **Canonical → runtime:** `iemm/19-giay-gioi-thieu.docx` → `/templates/iemm/19-giay-gioi-thieu.docx`
- **Catalog/schema:** Word: **không có route Add-in**; web `iemm-11` → schema `giay_gioi_thieu`
- **Token scan:** 12 lần xuất hiện, 10 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/10; web_app 9/10 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Số văn bản [`SO_VAN_BAN`] |
| `{KY_HIEU}` ‡ ×1 | **MISSING** — không có route trong catalog Word Add-in | Ký hiệu [`KY_HIEU`] |
| `{DIA_DANH}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Địa danh [`DIA_DANH`] |
| `{NGAY_THANG}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Ngày ban hành [`NGAY_THANG`] |
| `{KINH_GUI}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×2 | **MISSING** — không có route trong catalog Word Add-in | Họ tên người được giới thiệu / người ký theo mẫu [`HO_TEN_NGUOI_KY`] |
| `{CHUC_VU_NGUOI_KY}` ×2 | **MISSING** — không có route trong catalog Word Add-in | Chức vụ người được giới thiệu / người ký theo mẫu [`CHUC_VU_NGUOI_KY`] |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Đơn vị công tác của người được giới thiệu [`DON_VI_CHU_TRI`] |
| `{TRICH_YEU}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Nội dung cần liên hệ [`TRICH_YEU`] |
| `{NGAY_KET_THUC}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Có giá trị đến ngày [`NGAY_KET_THUC`] |

### `iemm/20-ban-cam-ket.docx`

- **Canonical → runtime:** `iemm/20-ban-cam-ket.docx` → `/templates/iemm/20-ban-cam-ket.docx`
- **Catalog/schema:** Word: **không có route Add-in**; web `iemm-13` → schema `ban_cam_ket`
- **Token scan:** 9 lần xuất hiện, 8 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/8; web_app 8/8 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{DIA_DANH}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Địa danh [`DIA_DANH`] |
| `{NGAY_THANG}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Ngày lập bản cam kết [`NGAY_THANG`] |
| `{TRICH_YEU}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Về việc [`TRICH_YEU`] |
| `{HO_TEN_NGUOI_CAM_KET}` ×2 | **MISSING** — không có route trong catalog Word Add-in | Họ tên người cam kết [`HO_TEN_NGUOI_CAM_KET`] |
| `{DON_VI_CAM_KET}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Đơn vị người cam kết [`DON_VI_CAM_KET`] |
| `{NOI_DUNG}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Nội dung cam kết [`NOI_DUNG`] |
| `{NGAY_KET_THUC}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Thời hạn thực hiện đến ngày [`NGAY_KET_THUC`] |
| `{HO_TEN_NGUOI_XAC_NHAN}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Họ tên người xác nhận của đơn vị [`HO_TEN_NGUOI_XAC_NHAN`] |

### `tvci-cong-van.docx`

- **Canonical → runtime:** `tvci-cong-van.docx` → `/templates/tvci-cong-van-template.docx`
- **Catalog/schema:** Word `tvci-cv-001` → schema `Công văn`; web `tvci-cv` → schema `cong_van`
- **Token scan:** 9 lần xuất hiện, 9 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 7/9; web_app 4/9 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | Trích yếu V/v [`TRICH_YEU`] | Trích yếu nội dung [`TRICH_YEU`] |
| `{KINH_GUI}` ×1 | Kính gửi [`NOI_NHAN_TRUC_TIEP`] — alias `{KINH_GUI}` → `NOI_NHAN_TRUC_TIEP` | Kính gửi [`KINH_GUI`] |
| `{NOI_DUNG}` ×1 | Nội dung [`NOI_DUNG`] | Nội dung công văn [`NOI_DUNG`] |
| `{NOI_NHAN}` ×1 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `tvci-thong-bao.docx`

- **Canonical → runtime:** `tvci-thong-bao.docx` → `/templates/tvci-thong-bao-template.docx`
- **Catalog/schema:** Word `tvci-tb-001` → schema `Thông báo`; web `tvci-tb` → schema `thong_bao`
- **Token scan:** 9 lần xuất hiện, 9 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 5/9; web_app 3/9 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{SO_VAN_BAN}` ×1 | Số và ký hiệu [`SO_KY_HIEU`] — alias `{SO_VAN_BAN}` → `SO_KY_HIEU` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | Ngày ban hành [`NGAY_BAN_HANH`] — alias `{NGAY_THANG}` → `NGAY_BAN_HANH` | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | Về việc [`TRICH_YEU`] |
| `{NOI_DUNG}` ×1 | Nội dung [`NOI_DUNG`] | Nội dung thông báo [`NOI_DUNG`] |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | Nơi nhận [`NOI_NHAN`] | Nơi nhận [`NOI_NHAN`] *(optional)* |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có tag/alias tương ứng trong schema đang resolve | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | Người ký [`NGUOI_KY`] — alias `{HO_TEN_NGUOI_KY}` → `NGUOI_KY` | **MISSING** — không có key/tag/alias trong schema web đang route |

### `tkv-quyet-dinh.docx`

- **Canonical → runtime:** `tkv-quyet-dinh.docx` → `/templates/tkv-quyet-dinh-template.docx`
- **Catalog/schema:** Word: **không có route Add-in**; web `tkv-qd` → schema `quyet_dinh`
- **Token scan:** 14 lần xuất hiện, 14 token khác nhau; Word content-control tag trong DOCX: 0.
- **Độ phủ schema:** Word 0/14; web_app 3/14 (schema-level).

| Token trong DOCX | Word Add-in: input/tag/alias hiện hành | web_app: field/alias theo schema route |
|---|---|---|
| `{CO_QUAN_CHU_QUAN}` † ×1 | **MISSING** — không có route trong catalog Word Add-in | Cơ quan chủ quản [`parentAgencyName`] — alias `{CO_QUAN_CHU_QUAN}` → `parentAgencyName` *(optional)* |
| `{SO_VAN_BAN}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{KY_HIEU}` ‡ ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIA_DANH}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NGAY_THANG}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{TRICH_YEU}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Về việc [`TRICH_YEU`] |
| `{CAN_CU_1}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DON_VI_CHU_TRI}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_1}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_2}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{DIEU_3}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{NOI_NHAN}` ×1 | **MISSING** — không có route trong catalog Word Add-in | Nơi nhận [`NOI_NHAN`] |
| `{CHUC_VU_NGUOI_KY}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |
| `{HO_TEN_NGUOI_KY}` ×1 | **MISSING** — không có route trong catalog Word Add-in | **MISSING** — không có key/tag/alias trong schema web đang route |

## Fix slices đề xuất (mỗi slice 1–2 DOCX)

1. **Generic fallback — `iemm/03-quy-che-quy-dinh.docx` + `iemm/04-van-ban-ban-hanh-kem-theo-quyet-dinh.docx`:** lần lượt 0/7 và 0/10 token Word được map. Cả hai có catalog record nhưng form chỉ generic `NOI_DUNG_CHUNG` thủ công; mọi brace token còn MISSING. Cùng pattern còn ở 10/11/13/14/16, nên đây là lát nhỏ để chốt cách xử lý generic trước khi lặp.
2. **Quyết định — `iemm/01-quyet-dinh-ca-biet.docx` + `iemm/02-quyet-dinh-ban-hanh-van-ban.docx`:** Word map lần lượt 5/13 và 4/11; MISSING gồm `DIA_DANH`, căn cứ/điều khoản dạng index, đơn vị chủ trì và chức vụ người ký. Web route chỉ map 2/13 và 1/11 theo alias hiện tại. Cần chốt cách map căn cứ/điều khoản theo vị trí, không chỉ gán chung cả list cho mọi token.
3. **Mapping theo ID — `iemm/17-don-xin-nghi-phep.docx`:** resolver đã chọn schema Đơn nghỉ phép bằng `iemm-nghi-phep-001`, nhưng chỉ `LY_DO` trong 12 token khớp tag/alias; 11 token khác MISSING ở cả hai schema route. Cần đối chiếu tên input ngày, người làm đơn, số ngày và các chữ ký với token; xác định token nào tính từ dữ liệu khác và token nào cần field riêng.

## Nguồn mã và QA đối chiếu

- Word schema registry, ID mapping, ID override và generic resolver: `src/templates/form-schema.ts:106-243`.
- Word token candidate, missing-field binding và `body.search('{TOKEN}')`: `src/word/form-content-control.service.ts:157-253`.
- Word catalog IDs: `src/templates/catalog.ts`; canonical `catalogIds`/runtime paths: `templates/specs/administrative-templates.v1.json`.
- web_app field schemas/aliases: `web_app/src/templates/form-schema.ts:78-1085`; routes: `web_app/src/templates/catalog.ts`.
- web Tier-2 placeholder regex: `web_app/src/templates/engine.ts:63-78`; field edits update `fieldId` tại `web_app/src/components/layout/Sidebar.tsx:220-225`.
- QA trạng thái structural/parity hiện hành: `qa/canonical-template-reports/structural.json` và `qa/canonical-template-reports/runtime-parity.json`. Cả hai report ghi `passed` 23/23 và hash được đối chiếu với file hiện tại; đây không phải kết quả E2E fill.
