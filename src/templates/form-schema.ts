import type { TemplateOrganization, TemplateRecord } from "./library";

export const FORM_DOCUMENT_TYPES = [
  "Công văn",
  "Quyết định",
  "Thông báo",
  "Tờ trình",
  "Báo cáo",
  "Biên bản",
  "Thư mời",
  "Đơn nghỉ phép",
] as const;

export type FormDocumentType = (typeof FORM_DOCUMENT_TYPES)[number];
export type TemplateFormFieldType = "text" | "textarea" | "date" | "select" | "multi-line" | "repeatable";
export type TemplateFormValue = string | string[] | null;
export type TemplateFormValues = Record<string, TemplateFormValue>;

export interface TemplateFormOption {
  value: string;
  label: string;
}

export interface TemplateFormField {
  tag: string;
  label: string;
  type: TemplateFormFieldType;
  required?: boolean;
  options?: TemplateFormOption[];
  placeholder?: string;
  helpText?: string;
  wordTarget: "content-control" | "selection" | "manual";
}

export interface TemplateFormSchema {
  id: FormDocumentType | "generic";
  documentType: string;
  label: string;
  fields: TemplateFormField[];
  compatibility?: boolean;
}

const text = (tag: string, label: string, options: Partial<TemplateFormField> = {}): TemplateFormField => ({
  tag,
  label,
  type: "text",
  wordTarget: "content-control",
  ...options,
});

const area = (tag: string, label: string, options: Partial<TemplateFormField> = {}): TemplateFormField => ({
  tag,
  label,
  type: "textarea",
  wordTarget: "content-control",
  ...options,
});

const date = (tag: string, label: string, options: Partial<TemplateFormField> = {}): TemplateFormField => ({
  tag,
  label,
  type: "date",
  wordTarget: "content-control",
  ...options,
});

const multiLine = (tag: string, label: string, options: Partial<TemplateFormField> = {}): TemplateFormField => ({
  tag,
  label,
  type: "multi-line",
  wordTarget: "content-control",
  ...options,
});

const repeatable = (tag: string, label: string, options: Partial<TemplateFormField> = {}): TemplateFormField => ({
  tag,
  label,
  type: "repeatable",
  wordTarget: "content-control",
  ...options,
});

const select = (tag: string, label: string, options: TemplateFormOption[], config: Partial<TemplateFormField> = {}): TemplateFormField => ({
  tag,
  label,
  type: "select",
  options,
  wordTarget: "content-control",
  ...config,
});

function schema(id: FormDocumentType, fields: TemplateFormField[]): TemplateFormSchema {
  const tags = fields.map((field) => field.tag);
  if (new Set(tags).size !== tags.length) throw new Error(`Schema ${id} có tag trùng.`);
  if (fields.some((field) => !/^[A-Z][A-Z0-9_]*$/.test(field.tag))) throw new Error(`Schema ${id} có tag không hợp lệ.`);
  return { id, documentType: id, label: id, fields };
}

const leaveOptions: TemplateFormOption[] = [
  { value: "annual", label: "Nghỉ phép năm" },
  { value: "sick", label: "Nghỉ ốm" },
  { value: "unpaid", label: "Nghỉ không hưởng lương" },
  { value: "other", label: "Loại nghỉ khác" },
];

export const FORM_SCHEMA_REGISTRY: Readonly<Record<FormDocumentType, TemplateFormSchema>> = {
  "Công văn": schema("Công văn", [
    text("CO_QUAN_CHU_QUAN", "Cơ quan chủ quản", { placeholder: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" }),
    text("CO_QUAN_BAN_HANH", "Cơ quan ban hành", { required: true, placeholder: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP" }),
    text("SO_KY_HIEU", "Số và ký hiệu", { required: true, placeholder: "12/VCNM-TTTN" }),
    text("DIA_DANH", "Địa danh", { required: true, placeholder: "Hà Nội" }),
    date("NGAY_BAN_HANH", "Ngày ban hành", { required: true }),
    multiLine("NOI_NHAN_TRUC_TIEP", "Kính gửi", { required: true, placeholder: "Mỗi cơ quan hoặc đơn vị một dòng", helpText: "Một nơi nhập một dòng; từ hai nơi trình bày mỗi nơi một dòng, dòng cuối kết thúc bằng dấu chấm." }),
    text("TRICH_YEU", "Trích yếu V/v", { required: true, placeholder: "V/v triển khai công việc" }),
    area("NOI_DUNG", "Nội dung", { required: true }),
    text("CHUC_VU_NGUOI_KY", "Chức vụ người ký", { required: true, placeholder: "GIÁM ĐỐC" }),
    text("NGUOI_KY", "Người ký", { required: true, placeholder: "Họ và tên người ký" }),
    multiLine("NOI_NHAN", "Nơi nhận", { required: true, helpText: "Mỗi nơi nhận một dòng; dòng Lưu: luôn được đặt ở cuối." }),
  ]),
  "Quyết định": schema("Quyết định", [
    text("CO_QUAN_CHU_QUAN", "Cơ quan chủ quản", { placeholder: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" }),
    text("CO_QUAN_BAN_HANH", "Cơ quan ban hành", { required: true, placeholder: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP" }),
    text("SO_KY_HIEU", "Số và ký hiệu", { required: true, placeholder: "123/QĐ-VCNM" }),
    text("DIA_DANH", "Địa danh", { required: true, placeholder: "Hà Nội" }),
    date("NGAY_BAN_HANH", "Ngày ban hành", { required: true }),
    text("TRICH_YEU", "Trích yếu", { required: true }),
    repeatable("CAN_CU", "Căn cứ", { required: true, placeholder: "Mỗi căn cứ một dòng" }),
    repeatable("DIEU_KHOAN", "Các điều và khoản", { required: true, placeholder: "Mỗi điều hoặc khoản một dòng" }),
    text("CHUC_VU_NGUOI_KY", "Chức vụ người ký", { required: true, placeholder: "GIÁM ĐỐC" }),
    text("NGUOI_KY", "Người ký", { required: true }),
    multiLine("NOI_NHAN", "Nơi nhận", { required: true, helpText: "Dòng Lưu: được đặt ở cuối." }),
  ]),
  "Thông báo": schema("Thông báo", [
    text("CO_QUAN_CHU_QUAN", "Cơ quan chủ quản", { placeholder: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" }),
    text("CO_QUAN_BAN_HANH", "Cơ quan ban hành", { required: true, placeholder: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP" }),
    text("SO_KY_HIEU", "Số và ký hiệu", { required: true, placeholder: "12/VCNM-TTTN" }),
    text("DIA_DANH", "Địa danh", { required: true, placeholder: "Hà Nội" }),
    date("NGAY_BAN_HANH", "Ngày ban hành", { required: true }),
    area("NOI_DUNG", "Nội dung", { required: true }),
    multiLine("DOI_TUONG_NHAN", "Kính gửi", { required: true, placeholder: "Mỗi cơ quan hoặc đơn vị một dòng", helpText: "Trình bày theo khối Kính gửi của mẫu chuẩn." }),
    text("CHUC_VU_NGUOI_KY", "Chức vụ người ký", { required: true, placeholder: "GIÁM ĐỐC" }),
    text("NGUOI_KY", "Người ký", { required: true }),
    multiLine("NOI_NHAN", "Nơi nhận", { required: true, helpText: "Theo mẫu chuẩn: Như trên; dòng cuối Lưu: VT, VP." }),
  ]),
  "Tờ trình": schema("Tờ trình", [
    text("CO_QUAN_CHU_QUAN", "Cơ quan chủ quản", { placeholder: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" }),
    text("CO_QUAN_BAN_HANH", "Cơ quan ban hành", { required: true, placeholder: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP" }),
    text("SO_KY_HIEU", "Số và ký hiệu", { required: true, placeholder: "12/TTr-VCNM" }),
    text("DIA_DANH", "Địa danh", { required: true, placeholder: "Hà Nội" }),
    date("NGAY_BAN_HANH", "Ngày ban hành", { required: true }),
    multiLine("KINH_GUI", "Kính gửi", { required: true, helpText: "Một nơi có thể nhập một dòng; từ hai nơi sẽ được trình bày theo từng dòng." }),
    repeatable("CAN_CU", "Căn cứ", { required: true }),
    area("LY_DO", "Lý do", { required: true }),
    area("DE_XUAT_KIEN_NGHI", "Đề xuất và kiến nghị", { required: true }),
    text("CHUC_VU_NGUOI_KY", "Chức vụ người ký", { required: true, placeholder: "GIÁM ĐỐC" }),
    text("NGUOI_KY", "Người ký", { required: true }),
    multiLine("NOI_NHAN", "Nơi nhận", { required: true }),
  ]),
  "Báo cáo": schema("Báo cáo", [
    text("CO_QUAN_CHU_QUAN", "Cơ quan chủ quản", { placeholder: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" }),
    text("CO_QUAN_BAN_HANH", "Cơ quan ban hành", { required: true, placeholder: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP" }),
    text("SO_KY_HIEU", "Số và ký hiệu", { required: true, placeholder: "12/BC-VCNM" }),
    text("DIA_DANH", "Địa danh", { required: true, placeholder: "Hà Nội" }),
    date("NGAY_BAN_HANH", "Ngày ban hành", { required: true }),
    multiLine("KINH_GUI", "Kính gửi khi báo cáo cấp trên", { helpText: "Chỉ nhập khi báo cáo thuộc trường hợp gửi cấp trên." }),
    text("KY_BAO_CAO", "Kỳ báo cáo", { required: true, placeholder: "Quý I năm 2026" }),
    area("NOI_DUNG", "Nội dung", { required: true }),
    area("KIEN_NGHI", "Kiến nghị", { placeholder: "Có thể để trống nếu không có kiến nghị" }),
    text("CHUC_VU_NGUOI_KY", "Chức vụ người ký", { required: true, placeholder: "GIÁM ĐỐC" }),
    text("NGUOI_KY", "Người ký", { required: true }),
    multiLine("NOI_NHAN", "Nơi nhận", { required: true }),
  ]),
  "Biên bản": schema("Biên bản", [
    text("CO_QUAN_CHU_QUAN", "Cơ quan chủ quản", { placeholder: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" }),
    text("CO_QUAN_BAN_HANH", "Cơ quan ban hành", { required: true, placeholder: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP" }),
    text("THOI_GIAN", "Thời gian", { required: true, placeholder: "08 giờ 30, ngày 16/09/2026" }),
    text("DIA_DIEM", "Địa điểm", { required: true }),
    repeatable("THANH_PHAN", "Thành phần", { required: true, placeholder: "Mỗi thành phần một dòng" }),
    text("CHU_TRI", "Chủ trì", { required: true }),
    text("THU_KY", "Thư ký", { required: true }),
    area("NOI_DUNG_DIEN_BIEN", "Nội dung diễn biến", { required: true }),
    area("KET_LUAN", "Kết luận", { required: true }),
    text("NGUOI_KY", "Người ký", { required: true }),
    text("HO_TEN_CHU_TRI", "Họ tên ký (Chủ trì)", {
      required: true,
      helpText: "Họ tên hiển thị dưới vùng chữ ký Chủ trì; nhập riêng với người chủ trì nội dung.",
    }),
    text("HO_TEN_THU_KY", "Họ tên ký (Thư ký)", {
      required: true,
      helpText: "Họ tên hiển thị dưới vùng chữ ký Thư ký; nhập riêng với người thư ký nội dung.",
    }),
  ]),
  "Thư mời": schema("Thư mời", [
    text("CO_QUAN_CHU_QUAN", "Cơ quan chủ quản", { placeholder: "VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN" }),
    text("CO_QUAN_BAN_HANH", "Cơ quan ban hành", { required: true, placeholder: "TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP" }),
    text("DIA_DANH", "Địa danh", { required: true, placeholder: "Hà Nội" }),
    date("NGAY_BAN_HANH", "Ngày ban hành", { required: true }),
    multiLine("DOI_TUONG_MOI", "Đối tượng mời", { required: true }),
    area("NOI_DUNG_CUOC_HOP", "Nội dung cuộc họp", { required: true }),
    text("THOI_GIAN", "Thời gian", { required: true }),
    text("DIA_DIEM", "Địa điểm", { required: true }),
    text("CHU_TRI", "Chủ trì", { required: true }),
    area("CHUAN_BI", "Nội dung cần chuẩn bị", { placeholder: "Tài liệu, báo cáo hoặc yêu cầu chuẩn bị" }),
    text("CHUC_VU_NGUOI_KY", "Chức vụ người ký", { required: true, placeholder: "GIÁM ĐỐC" }),
    text("NGUOI_KY", "Người ký", { required: true }),
  ]),
  "Đơn nghỉ phép": schema("Đơn nghỉ phép", [
    text("DIA_DANH", "Địa danh", { required: true, placeholder: "Hà Nội" }),
    date("NGAY_BAN_HANH", "Ngày làm đơn", { required: true }),
    text("HO_TEN", "Họ và tên", { required: true }),
    text("DON_VI_CONG_VIEC", "Đơn vị và công việc", { required: true }),
    select("LOAI_NGHI", "Loại nghỉ", leaveOptions, { required: true }),
    date("TU_NGAY", "Nghỉ từ ngày", { required: true }),
    date("DEN_NGAY", "Nghỉ đến ngày", { required: true }),
    area("LY_DO", "Lý do", { required: true }),
    text("NGUOI_DUYET", "Người duyệt", { required: true }),
  ]),
};

const schemaByTemplateId: Readonly<Record<string, FormDocumentType>> = {
  "iemm-nghi-phep-001": "Đơn nghỉ phép",
};

const schemaOverridesByTemplateId: Readonly<Record<string, TemplateFormSchema>> = {
  "iemm-to-trinh-noi-bo-001": {
    ...schema("Tờ trình", [
      text("DON_VI_TRINH", "Đơn vị trình", { required: true }),
      date("NGAY_BAN_HANH", "Ngày tháng", { required: true }),
      text("TRICH_YEU", "Trích yếu", { required: true }),
      multiLine("KINH_GUI", "Kính gửi", { required: true }),
      area("CAN_CU_1", "Căn cứ", { required: true }),
      area("NOI_DUNG", "Nội dung", { required: true }),
      text("CHUC_DANH_NGUOI_KY_PHONG", "Chức danh người ký phòng", { required: true }),
      text("HO_TEN_NGUOI_KY_PHONG", "Họ tên người ký phòng", { required: true }),
      text("HO_TEN_NGUOI_VIET_TO_TRINH_TUY_CHON", "Họ tên người viết tờ trình (nếu có)", {
        helpText: "Để trống nếu người viết tờ trình không cần ký riêng.",
      }),
    ]),
    label: "Tờ trình của đơn vị gửi Viện",
  },
};

const documentTypeAliases: Readonly<Record<string, FormDocumentType>> = {
  "Đơn": "Đơn nghỉ phép",
  "Đơn nghỉ phép": "Đơn nghỉ phép",
  "cong_van": "Công văn",
  "quyet_dinh": "Quyết định",
  "thong_bao": "Thông báo",
  "to_trinh": "Tờ trình",
  "bao_cao": "Báo cáo",
  "bien_ban": "Biên bản",
  "thu_moi": "Thư mời",
  "don_nghi_phep": "Đơn nghỉ phép",
};

function supportedOrganization(organization: TemplateOrganization): boolean {
  return organization === "IEMM" || organization === "TVCI" || organization === "DANG";
}

export function getTemplateFormSchemaByDocumentType(documentType: string): TemplateFormSchema {
  const canonical = documentTypeAliases[documentType] ?? documentType;
  if (Object.prototype.hasOwnProperty.call(FORM_SCHEMA_REGISTRY, canonical)) {
    return FORM_SCHEMA_REGISTRY[canonical as FormDocumentType];
  }
  return {
    id: "generic",
    documentType,
    label: documentType || "Văn bản chung",
    compatibility: true,
    fields: [
      area("NOI_DUNG_CHUNG", "Nội dung văn bản", { wordTarget: "manual", helpText: "Mẫu chưa có schema riêng; hãy kiểm tra và chỉnh trực tiếp trong Word." }),
    ],
  };
}

export function getTemplateFormSchema(template: TemplateRecord): TemplateFormSchema | null {
  if (!supportedOrganization(template.organization)) return null;
  const override = schemaOverridesByTemplateId[template.id];
  if (override) return override;
  const documentType = schemaByTemplateId[template.id] ?? template.documentType;
  return getTemplateFormSchemaByDocumentType(documentType);
}

/**
 * Determines whether a form field represents main narrative or block content
 * that should span the full width (span 2 / 100%) of the drafting form,
 * or a compact metadata field that can be paired side-by-side in 2 columns.
 */
export function isMainContentField(
  field: Pick<TemplateFormField, "tag"> & Partial<Pick<TemplateFormField, "type" | "label">>
): boolean {
  if (field.type === "textarea" || field.type === "multi-line" || field.type === "repeatable") {
    return true;
  }
  const tag = (field.tag || "").toUpperCase();
  const MAIN_TAGS = [
    "TRICH_YEU",
    "TIEU_DE",
    "TEN_DE_TAI",
    "NOI_DUNG",
    "NOI_DUNG_CHUNG",
    "NOI_DUNG_DIEN_BIEN",
    "NOI_DUNG_CUOC_HOP",
    "CAN_CU",
    "DIEU_KHOAN",
    "LY_DO",
    "DE_XUAT_KIEN_NGHI",
    "KIEN_NGHI",
    "DIEN_BIEN",
    "KET_LUAN",
    "Y_KIEN",
    "NOI_NHAN",
    "KINH_GUI",
    "DOI_TUONG_MOI",
    "CHUAN_BI",
    "THANH_PHAN",
    "GHI_CHU",
    "TOM_TAT",
  ];
  return MAIN_TAGS.some((t) => tag === t || tag.startsWith(`${t}_`) || tag.endsWith(`_${t}`));
}
