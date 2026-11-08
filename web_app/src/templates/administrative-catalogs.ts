/**
 * TVCI Administrative Catalogs (Single Source of Truth)
 * Standardized per Nghị định 30/2020/NĐ-CP & TVCI/IEMM/TKV Corporate Governance.
 * Conforms to:
 * - ORIGINAL_REQUEST.md (Requirement R2)
 * - PROJECT.md (Features F6 & F7)
 * - M2 Explorer 3 Technical Specification
 */

export interface CatalogOption {
  value: string;
  label: string;
  description?: string;
  category?: string;
}

export interface AdministrativePlace {
  code: string;
  name: string;
  fullName: string;
  region: "Bac" | "Trung" | "Nam";
  isCentrallyRunCity?: boolean;
}

/**
 * 63 Official Provinces and Centrally-run Cities of Vietnam
 * Conforming to GSO standards & Nghị định 30/2020/NĐ-CP (Điều 10, Khoản 3, Điểm a).
 */
export const VIETNAMESE_PROVINCES: readonly AdministrativePlace[] = [
  { code: "01", name: "Hà Nội", fullName: "Thành phố Hà Nội", region: "Bac", isCentrallyRunCity: true },
  { code: "02", name: "Hà Giang", fullName: "Tỉnh Hà Giang", region: "Bac" },
  { code: "04", name: "Cao Bằng", fullName: "Tỉnh Cao Bằng", region: "Bac" },
  { code: "06", name: "Bắc Kạn", fullName: "Tỉnh Bắc Kạn", region: "Bac" },
  { code: "08", name: "Tuyên Quang", fullName: "Tỉnh Tuyên Quang", region: "Bac" },
  { code: "10", name: "Lào Cai", fullName: "Tỉnh Lào Cai", region: "Bac" },
  { code: "11", name: "Điện Biên", fullName: "Tỉnh Điện Biên", region: "Bac" },
  { code: "12", name: "Lai Châu", fullName: "Tỉnh Lai Châu", region: "Bac" },
  { code: "14", name: "Sơn La", fullName: "Tỉnh Sơn La", region: "Bac" },
  { code: "15", name: "Yên Bái", fullName: "Tỉnh Yên Bái", region: "Bac" },
  { code: "17", name: "Hòa Bình", fullName: "Tỉnh Hòa Bình", region: "Bac" },
  { code: "19", name: "Thái Nguyên", fullName: "Tỉnh Thái Nguyên", region: "Bac" },
  { code: "20", name: "Lạng Sơn", fullName: "Tỉnh Lạng Sơn", region: "Bac" },
  { code: "22", name: "Quảng Ninh", fullName: "Tỉnh Quảng Ninh", region: "Bac" },
  { code: "24", name: "Bắc Giang", fullName: "Tỉnh Bắc Giang", region: "Bac" },
  { code: "25", name: "Phú Thọ", fullName: "Tỉnh Phú Thọ", region: "Bac" },
  { code: "26", name: "Vĩnh Phúc", fullName: "Tỉnh Vĩnh Phúc", region: "Bac" },
  { code: "27", name: "Bắc Ninh", fullName: "Tỉnh Bắc Ninh", region: "Bac" },
  { code: "30", name: "Hải Dương", fullName: "Tỉnh Hải Dương", region: "Bac" },
  { code: "31", name: "Hải Phòng", fullName: "Thành phố Hải Phòng", region: "Bac", isCentrallyRunCity: true },
  { code: "33", name: "Hưng Yên", fullName: "Tỉnh Hưng Yên", region: "Bac" },
  { code: "34", name: "Thái Bình", fullName: "Tỉnh Thái Bình", region: "Bac" },
  { code: "35", name: "Hà Nam", fullName: "Tỉnh Hà Nam", region: "Bac" },
  { code: "36", name: "Nam Định", fullName: "Tỉnh Nam Định", region: "Bac" },
  { code: "37", name: "Ninh Bình", fullName: "Tỉnh Ninh Bình", region: "Bac" },
  { code: "38", name: "Thanh Hóa", fullName: "Tỉnh Thanh Hóa", region: "Trung" },
  { code: "40", name: "Nghệ An", fullName: "Tỉnh Nghệ An", region: "Trung" },
  { code: "42", name: "Hà Tĩnh", fullName: "Tỉnh Hà Tĩnh", region: "Trung" },
  { code: "44", name: "Quảng Bình", fullName: "Tỉnh Quảng Bình", region: "Trung" },
  { code: "45", name: "Quảng Trị", fullName: "Tỉnh Quảng Trị", region: "Trung" },
  { code: "46", name: "Thừa Thiên Huế", fullName: "Tỉnh Thừa Thiên Huế", region: "Trung" },
  { code: "48", name: "Đà Nẵng", fullName: "Thành phố Đà Nẵng", region: "Trung", isCentrallyRunCity: true },
  { code: "49", name: "Quảng Nam", fullName: "Tỉnh Quảng Nam", region: "Trung" },
  { code: "51", name: "Quảng Ngãi", fullName: "Tỉnh Quảng Ngãi", region: "Trung" },
  { code: "52", name: "Bình Định", fullName: "Tỉnh Bình Định", region: "Trung" },
  { code: "54", name: "Phú Yên", fullName: "Tỉnh Phú Yên", region: "Trung" },
  { code: "56", name: "Khánh Hòa", fullName: "Tỉnh Khánh Hòa", region: "Trung" },
  { code: "58", name: "Ninh Thuận", fullName: "Tỉnh Ninh Thuận", region: "Trung" },
  { code: "60", name: "Bình Thuận", fullName: "Tỉnh Bình Thuận", region: "Trung" },
  { code: "62", name: "Kon Tum", fullName: "Tỉnh Kon Tum", region: "Trung" },
  { code: "64", name: "Gia Lai", fullName: "Tỉnh Gia Lai", region: "Trung" },
  { code: "66", name: "Đắk Lắk", fullName: "Tỉnh Đắk Lắk", region: "Trung" },
  { code: "67", name: "Đắk Nông", fullName: "Tỉnh Đắk Nông", region: "Trung" },
  { code: "68", name: "Lâm Đồng", fullName: "Tỉnh Lâm Đồng", region: "Trung" },
  { code: "70", name: "Bình Phước", fullName: "Tỉnh Bình Phước", region: "Nam" },
  { code: "72", name: "Tây Ninh", fullName: "Tỉnh Tây Ninh", region: "Nam" },
  { code: "74", name: "Bình Dương", fullName: "Tỉnh Bình Dương", region: "Nam" },
  { code: "75", name: "Đồng Nai", fullName: "Tỉnh Đồng Nai", region: "Nam" },
  { code: "77", name: "Bà Rịa - Vũng Tàu", fullName: "Tỉnh Bà Rịa - Vũng Tàu", region: "Nam" },
  { code: "79", name: "TP. Hồ Chí Minh", fullName: "Thành phố Hồ Chí Minh", region: "Nam", isCentrallyRunCity: true },
  { code: "80", name: "Long An", fullName: "Tỉnh Long An", region: "Nam" },
  { code: "82", name: "Tiền Giang", fullName: "Tỉnh Tiền Giang", region: "Nam" },
  { code: "83", name: "Bến Tre", fullName: "Tỉnh Bến Tre", region: "Nam" },
  { code: "84", name: "Trà Vinh", fullName: "Tỉnh Trà Vinh", region: "Nam" },
  { code: "86", name: "Vĩnh Long", fullName: "Tỉnh Vĩnh Long", region: "Nam" },
  { code: "87", name: "Đồng Tháp", fullName: "Tỉnh Đồng Tháp", region: "Nam" },
  { code: "89", name: "An Giang", fullName: "Tỉnh An Giang", region: "Nam" },
  { code: "91", name: "Kiên Giang", fullName: "Tỉnh Kiên Giang", region: "Nam" },
  { code: "92", name: "Cần Thơ", fullName: "Thành phố Cần Thơ", region: "Nam", isCentrallyRunCity: true },
  { code: "93", name: "Hậu Giang", fullName: "Tỉnh Hậu Giang", region: "Nam" },
  { code: "94", name: "Sóc Trăng", fullName: "Tỉnh Sóc Trăng", region: "Nam" },
  { code: "95", name: "Bạc Liêu", fullName: "Tỉnh Bạc Liêu", region: "Nam" },
  { code: "96", name: "Cà Mau", fullName: "Tỉnh Cà Mau", region: "Nam" },
];

/** Key industrial / mining hubs for TVCI and Vinacomin operations */
export const KEY_MINING_MUNICIPALITIES: readonly string[] = [
  "Cẩm Phả",
  "Hạ Long",
  "Uông Bí",
  "Móng Cái",
];

export const VIETNAMESE_PROVINCE_OPTIONS: CatalogOption[] = [
  { value: "Hà Nội", label: "Hà Nội (Thủ đô)", category: "Địa bàn trọng điểm TVCI" },
  { value: "Quảng Ninh", label: "Quảng Ninh (Trung tâm than)", category: "Địa bàn trọng điểm TVCI" },
  ...KEY_MINING_MUNICIPALITIES.map((name) => ({
    value: name,
    label: `${name} (Quảng Ninh)`,
    category: "Địa bàn trọng điểm TVCI",
  })),
  ...VIETNAMESE_PROVINCES.filter((p) => p.name !== "Hà Nội" && p.name !== "Quảng Ninh").map((p) => ({
    value: p.name,
    label: p.isCentrallyRunCity ? `${p.name} (T.Ư)` : p.name,
    description: p.fullName,
    category: p.region === "Bac" ? "Miền Bắc" : p.region === "Trung" ? "Miền Trung" : "Miền Nam",
  })),
];

export const ISSUING_AGENCY_OPTIONS: CatalogOption[] = [
  { value: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP", label: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP (TVCI)" },
  { value: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN", label: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN (IEMM)" },
  { value: "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM", label: "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM (TKV)" },
  { value: "ĐẢNG ỦY TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM", label: "ĐẢNG ỦY TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM" },
  { value: "ĐẢNG BỘ VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ", label: "ĐẢNG BỘ VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ" },
];

export const PARENT_AGENCY_OPTIONS: CatalogOption[] = [
  { value: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN", label: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" },
  { value: "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM", label: "TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM" },
  { value: "ỦY BAN QUẢN LÝ VỐN NHÀ NƯỚC TẠI DOANH NGHIỆP", label: "ỦY BAN QUẢN LÝ VỐN NHÀ NƯỚC TẠI DOANH NGHIỆP" },
  { value: "BỘ CÔNG THƯƠNG", label: "BỘ CÔNG THƯƠNG" },
  { value: "BỘ KHOA HỌC VÀ CÔNG NGHỆ", label: "BỘ KHOA HỌC VÀ CÔNG NGHỆ" },
  { value: "BỘ LAO ĐỘNG - THƯƠNG BINH VÀ XÃ HỘI", label: "BỘ LAO ĐỘNG - THƯƠNG BINH VÀ XÃ HỘI" },
  { value: "BỘ TÀI NGUYÊN VÀ MÔI TRƯỜNG", label: "BỘ TÀI NGUYÊN VÀ MÔI TRƯỜNG" },
];

export const DEPARTMENT_OPTIONS: CatalogOption[] = [
  { value: "Phòng Thử nghiệm & Đo lường chất lượng", label: "Phòng Thử nghiệm & Đo lường chất lượng" },
  { value: "Phòng Kiểm định an toàn thiết bị", label: "Phòng Kiểm định an toàn thiết bị" },
  { value: "Phòng Thí nghiệm Môi trường & Độc chất", label: "Phòng Thí nghiệm Môi trường & Độc chất" },
  { value: "Phòng Quản lý Khoa học và Hợp tác quốc tế", label: "Phòng Quản lý Khoa học và Hợp tác quốc tế" },
  { value: "Phòng Kế hoạch - Tài chính", label: "Phòng Kế hoạch - Tài chính" },
  { value: "Phòng Kế hoạch - Tổng hợp", label: "Phòng Kế hoạch - Tổng hợp" },
  { value: "Phòng Tổ chức - Hành chính", label: "Phòng Tổ chức - Hành chính" },
  { value: "Văn phòng Viện", label: "Văn phòng Viện" },
  { value: "Xưởng Cơ điện và Thực nghiệm", label: "Xưởng Cơ điện và Thực nghiệm" },
];

export const DOCUMENT_TYPE_OPTIONS: CatalogOption[] = [
  { value: "Công văn", label: "Công văn (CV)" },
  { value: "Quyết định", label: "Quyết định (QĐ)" },
  { value: "Tờ trình", label: "Tờ trình (TTr)" },
  { value: "Thông báo", label: "Thông báo (TB)" },
  { value: "Báo cáo", label: "Báo cáo (BC)" },
  { value: "Biên bản", label: "Biên bản (BB)" },
  { value: "Kế hoạch", label: "Kế hoạch (KH)" },
  { value: "Giấy mời", label: "Giấy mời (GM)" },
  { value: "Giấy giới thiệu", label: "Giấy giới thiệu (GGT)" },
  { value: "Phiếu yêu cầu / thử nghiệm", label: "Phiếu yêu cầu / thử nghiệm" },
  { value: "Quy chế", label: "Quy chế / Quy định" },
  { value: "Hướng dẫn", label: "Hướng dẫn (HD)" },
  { value: "Phương án", label: "Phương án (PA)" },
  { value: "Đơn nghỉ phép", label: "Đơn nghỉ phép" },
  { value: "Bản cam kết", label: "Bản cam kết" },
  { value: "Thư mời", label: "Thư mời" },
];

export const SIGNER_ROLE_OPTIONS: CatalogOption[] = [
  { value: "GIÁM ĐỐC", label: "GIÁM ĐỐC" },
  { value: "PHÓ GIÁM ĐỐC", label: "PHÓ GIÁM ĐỐC" },
  { value: "KT. GIÁM ĐỐC / PHÓ GIÁM ĐỐC", label: "KT. GIÁM ĐỐC / PHÓ GIÁM ĐỐC" },
  { value: "VIỆN TRƯỞNG", label: "VIỆN TRƯỞNG" },
  { value: "PHÓ VIỆN TRƯỞNG", label: "PHÓ VIỆN TRƯỞNG" },
  { value: "KT. VIỆN TRƯỞNG / PHÓ VIỆN TRƯỞNG", label: "KT. VIỆN TRƯỞNG / PHÓ VIỆN TRƯỞNG" },
  { value: "CHỦ TỊCH HỘI ĐỒNG THÀNH VIÊN", label: "CHỦ TỊCH HỘI ĐỒNG THÀNH VIÊN" },
  { value: "TỔNG GIÁM ĐỐC", label: "TỔNG GIÁM ĐỐC" },
  { value: "PHÓ TỔNG GIÁM ĐỐC", label: "PHÓ TỔNG GIÁM ĐỐC" },
  { value: "TRƯỞNG PHÒNG", label: "TRƯỞNG PHÒNG" },
  { value: "PHÓ TRƯỞNG PHÒNG", label: "PHÓ TRƯỞNG PHÒNG" },
  { value: "CHÁNH VĂN PHÒNG", label: "CHÁNH VĂN PHÒNG" },
  { value: "KẾ TOÁN TRƯỞNG", label: "KẾ TOÁN TRƯỞNG" },
  { value: "TL. VIỆN TRƯỞNG / CHÁNH VĂN PHÒNG", label: "TL. VIỆN TRƯỞNG / CHÁNH VĂN PHÒNG" },
  { value: "TL. GIÁM ĐỐC / TRƯỞNG PHÒNG TCHC", label: "TL. GIÁM ĐỐC / TRƯỞNG PHÒNG TCHC" },
  { value: "CHỦ TRÌ CUỘC HỌP", label: "CHỦ TRÌ CUỘC HỌP (Biên bản)" },
  { value: "THƯ KÝ CUỘC HỌP", label: "THƯ KÝ CUỘC HỌP (Biên bản)" },
];

export const SYMBOL_PREFIX_OPTIONS: CatalogOption[] = [
  { value: "TVCI", label: "TVCI (Trung tâm)" },
  { value: "VCNM", label: "VCNM (Viện)" },
  { value: "VCNM-TTTN", label: "VCNM-TTTN (Viện - Trung tâm)" },
  { value: "IEMM", label: "IEMM" },
  { value: "CV-TVCI", label: "CV-TVCI (Công văn)" },
  { value: "QĐ-TVCI", label: "QĐ-TVCI (Quyết định)" },
  { value: "TB-TVCI", label: "TB-TVCI (Thông báo)" },
  { value: "TTr-TVCI", label: "TTr-TVCI (Tờ trình)" },
  { value: "BC-TVCI", label: "BC-TVCI (Báo cáo)" },
  { value: "BB-TVCI", label: "BB-TVCI (Biên bản)" },
  { value: "TKV-VP", label: "TKV-VP (Tập đoàn)" },
  { value: "CĐM-KHCN", label: "CĐM-KHCN" },
];

export const STANDARD_RECIPIENT_OPTIONS: CatalogOption[] = [
  { value: "- Như trên;", label: "- Như trên; (Tự động khi có Kính gửi)" },
  { value: "- Như Điều 3;", label: "- Như Điều 3; (Dành cho Quyết định)" },
  { value: "- Lưu: VT, TVCI.", label: "- Lưu: VT, TVCI." },
  { value: "- Lưu: VT, TCHC.", label: "- Lưu: VT, TCHC." },
  { value: "- Lưu: VT, hồ sơ.", label: "- Lưu: VT, hồ sơ." },
  { value: "- Tổng giám đốc Tập đoàn (để b/c);", label: "- Tổng giám đốc Tập đoàn (để b/c);" },
  { value: "- Ban Giám đốc TVCI (để b/c);", label: "- Ban Giám đốc TVCI (để b/c);" },
  { value: "- Lãnh đạo Viện (để b/c);", label: "- Lãnh đạo Viện (để b/c);" },
  { value: "- Các phòng nghiệp vụ (để t/h);", label: "- Các phòng nghiệp vụ (để t/h);" },
  { value: "- Các đơn vị liên quan (để t/h);", label: "- Các đơn vị liên quan (để t/h);" },
];

/**
 * Returns catalog options matching a field's identifier or semantic tag.
 */
export function getCatalogOptionsForField(
  fieldIdOrTag: string,
  tag?: string,
  explicitOptions?: Array<string | CatalogOption>
): CatalogOption[] | null {
  if (Array.isArray(explicitOptions) && explicitOptions.length > 0) {
    return explicitOptions.map((opt) =>
      typeof opt === "string" ? { value: opt, label: opt } : opt
    );
  }

  const key = (tag || fieldIdOrTag).toUpperCase();

  if (key === "DIA_DANH" || key === "PLACE" || key === "LOCATION") {
    return VIETNAMESE_PROVINCE_OPTIONS;
  }
  if (key === "CO_QUAN_BAN_HANH" || key === "AGENCYNAME" || key === "ISSUING_AGENCY") {
    return ISSUING_AGENCY_OPTIONS;
  }
  if (key === "CO_QUAN_CHU_QUAN" || key === "PARENTAGENCYNAME" || key === "GOVERNING_AGENCY") {
    return PARENT_AGENCY_OPTIONS;
  }
  if (key === "CHUC_VU_NGUOI_KY" || key === "SIGNERROLE" || key === "SIGNER_TITLE") {
    return SIGNER_ROLE_OPTIONS;
  }
  if (key === "LOAI_VAN_BAN" || key === "DOCTYPE" || key === "DOCUMENTTYPE") {
    return DOCUMENT_TYPE_OPTIONS;
  }
  if (key === "DON_VI" || key === "DEPARTMENT" || key === "DON_VI_DE_XUAT") {
    return DEPARTMENT_OPTIONS;
  }
  if (key === "SO_KY_HIEU" || key === "SYMBOL_PREFIX") {
    return SYMBOL_PREFIX_OPTIONS;
  }
  if (key === "NOI_NHAN" || key === "RECIPIENTS" || key === "KINH_GUI") {
    return STANDARD_RECIPIENT_OPTIONS;
  }

  return null;
}
