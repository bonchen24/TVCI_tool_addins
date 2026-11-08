/**
 * 8 Canonical Vietnamese Administrative Form Schemas
 * Strictly conforming to Nghị định 30/2020/NĐ-CP & TVCI Standards.
 * Dual-key support for camelCase and SCREAMING_SNAKE_CASE tags.
 */

import type {
  DocumentFormSchema,
  DocumentTypeSchema,
  FormFieldDefinition,
  FormFieldOption,
  TemplateField,
  TemplateFormValues,
} from './types';

// Re-export type aliases
export type { DocumentFormSchema, DocumentTypeSchema, FormFieldDefinition, FormFieldOption };

/** Helper constructors for declarative field definitions */
function createTextField(
  id: string,
  label: string,
  opts: Partial<TemplateField> = {}
): TemplateField {
  return {
    id,
    tag: opts.tag || id,
    label,
    type: 'text',
    ...opts,
  };
}

function createTextareaField(
  id: string,
  label: string,
  opts: Partial<TemplateField> = {}
): TemplateField {
  return {
    id,
    tag: opts.tag || id,
    label,
    type: 'textarea',
    ...opts,
  };
}

function createDateField(
  id: string,
  label: string,
  opts: Partial<TemplateField> = {}
): TemplateField {
  return {
    id,
    tag: opts.tag || id,
    label,
    type: 'date',
    validationType: 'date',
    ...opts,
  };
}

function createRepeatableField(
  id: string,
  label: string,
  opts: Partial<TemplateField> = {}
): TemplateField {
  return {
    id,
    tag: opts.tag || id,
    label,
    type: 'repeatable',
    ...opts,
  };
}

/** 8 Canonical Administrative Schemas per NĐ 30/2020/NĐ-CP */
export const FORM_SCHEMAS: DocumentFormSchema[] = [
  {
    id: 'cong_van',
    name: 'Công văn',
    category: 'hanh_chinh',
    defaultProfile: 'ND30_TVCI',
    description: 'Công văn hành chính gửi các cơ quan, đơn vị thành viên và đối tác',
    aliases: ['CONG_VAN', 'Công văn', 'congvan'],
    fields: [
      createTextField('agencyName', 'Cơ quan ban hành', {
        tag: 'CO_QUAN_BAN_HANH',
        aliases: ['CO_QUAN_BAN_HANH', 'agencyName'],
        defaultValue: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
        required: true,
      }),
      createTextField('parentAgencyName', 'Cơ quan chủ quản', {
        tag: 'CO_QUAN_CHU_QUAN',
        aliases: ['CO_QUAN_CHU_QUAN', 'parentAgencyName'],
        defaultValue: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      }),
      createTextField('SO_KY_HIEU', 'Số và ký hiệu', {
        tag: 'SO_KY_HIEU',
        aliases: ['documentNumber', 'subSymbol', 'soKyHieu'],
        required: true,

        placeholder: "Nhập số văn bản do Văn thư cấp (ví dụ định dạng: 01/[ký hiệu văn bản])",
        validationType: 'documentNumber',
      }),
      createTextField('place', 'Địa danh', {
        tag: 'place',
        aliases: ['place', 'diaDanh'],
        placeholder: "Nhập địa danh ban hành",
        required: true,
      }),
      createDateField('NGAY_BAN_HANH', 'Ngày ban hành', {
        tag: 'NGAY_BAN_HANH',
        aliases: ['date', 'ngayBanHanh', 'dateStr'],
        required: true,
        placeholder: "Nhập ngày ban hành thực tế",
      }),
      createTextField('TRICH_YEU', 'Trích yếu nội dung', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'abstract', 'trichYeu'],
        required: true,
        placeholder: "[V/v nội dung công văn]",

      }),
      createTextField('KINH_GUI', 'Kính gửi', {
        tag: 'KINH_GUI',
        aliases: ['directRecipients', 'kinhGui', 'NOI_NHAN_TRUC_TIEP'],
        required: true,
        placeholder: "Nhập cơ quan, tổ chức hoặc cá nhân nhận văn bản",

      }),
      createTextareaField('NOI_DUNG', 'Nội dung công văn', {
        tag: 'NOI_DUNG',
        aliases: ['body', 'content', 'noiDung'],
        required: true,
        placeholder: 'Nhập nội dung công văn chi tiết...',

      }),
      createTextField('signerRole', 'Chức vụ người ký', {
        tag: 'signerRole',
        aliases: ['signerRole', 'chucVuNguoiKy'],
        placeholder: "Nhập chức danh, chức vụ theo thẩm quyền ký; chỉ dùng KT./TL./TUQ. khi có căn cứ",
        required: true,
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: true,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
      createRepeatableField('NOI_NHAN', 'Nơi nhận', {
        tag: 'NOI_NHAN',
        aliases: ['recipients', 'noiNhan'],
        required: true,
        placeholder: "Nhập nơi nhận; mỗi dòng một cơ quan, tổ chức hoặc cá nhân",
      }),
    ],
  },
  {
    id: 'quyet_dinh',
    name: 'Quyết định',
    category: 'hanh_chinh',
    defaultProfile: 'ND30_TVCI',
    description: 'Quyết định hành chính (cá biệt hoặc ban hành quy định)',
    aliases: ['QUYET_DINH', 'Quyết định', 'quyetdinh'],
    fields: [
      createTextField('agencyName', 'Cơ quan ban hành', {
        tag: 'CO_QUAN_BAN_HANH',
        aliases: ['CO_QUAN_BAN_HANH', 'agencyName'],
        defaultValue: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
        required: true,
      }),
      createTextField('parentAgencyName', 'Cơ quan chủ quản', {
        tag: 'CO_QUAN_CHU_QUAN',
        aliases: ['CO_QUAN_CHU_QUAN', 'parentAgencyName'],
        defaultValue: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      }),
      createTextField('SO_KY_HIEU', 'Số và ký hiệu', {
        tag: 'SO_KY_HIEU',
        aliases: ['documentNumber', 'soKyHieu'],
        required: true,

        placeholder: "Nhập số văn bản do Văn thư cấp (ví dụ định dạng: 01/[ký hiệu văn bản])",
        validationType: 'documentNumber',
      }),
      createTextField('place', 'Địa danh', {
        tag: 'place',
        aliases: ['place', 'diaDanh'],
        placeholder: "Nhập địa danh ban hành",
        required: true,
      }),
      createDateField('NGAY_BAN_HANH', 'Ngày ban hành', {
        tag: 'NGAY_BAN_HANH',
        aliases: ['date', 'ngayBanHanh'],
        required: true,
        placeholder: "Nhập ngày ban hành thực tế",
      }),
      createTextField('TRICH_YEU', 'Về việc', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'abstract', 'trichYeu'],
        required: true,
        placeholder: "Nhập trích yếu nội dung",

      }),
      createRepeatableField('CAN_CU', 'Căn cứ pháp lý', {
        tag: 'CAN_CU',
        aliases: ['legalBases', 'canCu'],
        required: true,
        placeholder: "Nhập căn cứ pháp lý",
      }),
      createRepeatableField('QUYET_DINH_DIEU', 'Các điều khoản quyết định', {
        tag: 'QUYET_DINH_DIEU',
        aliases: ['decisionClauses', 'DIEU_KHOAN', 'dieuKhoan'],
        required: true,
        placeholder: "Nhập các điều khoản quyết định",
      }),
      createTextField('signerRole', 'Chức vụ người ký', {
        tag: 'signerRole',
        aliases: ['signerRole', 'chucVuNguoiKy'],
        placeholder: "Nhập chức danh, chức vụ theo thẩm quyền ký; chỉ dùng KT./TL./TUQ. khi có căn cứ",
        required: true,
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: true,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
      createRepeatableField('NOI_NHAN', 'Nơi nhận', {
        tag: 'NOI_NHAN',
        aliases: ['recipients', 'noiNhan'],
        required: true,
        placeholder: "Nhập nơi nhận; mỗi dòng một cơ quan, tổ chức hoặc cá nhân",
      }),
    ],
  },
  {
    id: 'thong_bao',
    name: 'Thông báo',
    category: 'hanh_chinh',
    defaultProfile: 'ND30_TVCI',
    description: 'Thông báo hành chính, kết luận cuộc họp, lịch nghỉ lễ',
    aliases: ['THONG_BAO', 'Thông báo', 'thongbao'],
    fields: [
      createTextField('agencyName', 'Cơ quan ban hành', {
        tag: 'CO_QUAN_BAN_HANH',
        aliases: ['CO_QUAN_BAN_HANH', 'agencyName'],
        defaultValue: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
        required: true,
      }),
      createTextField('parentAgencyName', 'Cơ quan chủ quản', {
        tag: 'CO_QUAN_CHU_QUAN',
        aliases: ['CO_QUAN_CHU_QUAN', 'parentAgencyName'],
        defaultValue: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      }),
      createTextField('SO_KY_HIEU', 'Số và ký hiệu', {
        tag: 'SO_KY_HIEU',
        aliases: ['documentNumber', 'soKyHieu'],
        required: true,

        placeholder: "Nhập số văn bản do Văn thư cấp (ví dụ định dạng: 01/[ký hiệu văn bản])",
        validationType: 'documentNumber',
      }),
      createTextField('place', 'Địa danh', {
        tag: 'place',
        placeholder: "Nhập địa danh ban hành",
        required: true,
      }),
      createDateField('NGAY_BAN_HANH', 'Ngày ban hành', {
        tag: 'NGAY_BAN_HANH',
        aliases: ['date', 'ngayBanHanh'],
        required: true,
        placeholder: "Nhập ngày ban hành thực tế",
      }),
      createTextField('TRICH_YEU', 'Về việc', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'abstract', 'trichYeu'],
        required: true,
        placeholder: "Nhập trích yếu nội dung",

      }),
      createTextField('DOI_TUONG_NHAN', "Đối tượng nhận (nếu cần)", {
        tag: 'DOI_TUONG_NHAN',
        aliases: ['directRecipients', 'KINH_GUI', 'recipientScope'],
        required: false,
        placeholder: "Nhập đối tượng thông báo nếu cần",
      }),
      createTextareaField('NOI_DUNG', 'Nội dung thông báo', {
        tag: 'NOI_DUNG',
        aliases: ['body', 'content', 'noiDung'],
        required: true,
        placeholder: "Nhập nội dung thông báo",
      }),
      createTextField('signerRole', 'Chức vụ người ký', {
        tag: 'signerRole',
        aliases: ['signerRole', 'chucVuNguoiKy'],
        placeholder: "Nhập chức danh, chức vụ theo thẩm quyền ký; chỉ dùng KT./TL./TUQ. khi có căn cứ",
        required: true,
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: true,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
      createRepeatableField('NOI_NHAN', 'Nơi nhận', {
        tag: 'NOI_NHAN',
        aliases: ['recipients', 'noiNhan'],
        required: false,
        placeholder: "Nhập nơi nhận; mỗi dòng một cơ quan, tổ chức hoặc cá nhân",
      }),
    ],
  },
  {
    id: 'to_trinh',
    name: 'Tờ trình',
    category: 'hanh_chinh',
    defaultProfile: 'ND30_TVCI',
    description: 'Tờ trình xin phê duyệt chủ trương, phương án hoặc kinh phí',
    aliases: ['TO_TRINH', 'Tờ trình', 'totrinh'],
    fields: [
      createTextField('agencyName', 'Cơ quan ban hành', {
        tag: 'CO_QUAN_BAN_HANH',
        aliases: ['CO_QUAN_BAN_HANH', 'agencyName'],
        defaultValue: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
        required: true,
      }),
      createTextField('parentAgencyName', 'Cơ quan chủ quản', {
        tag: 'CO_QUAN_CHU_QUAN',
        aliases: ['CO_QUAN_CHU_QUAN', 'parentAgencyName'],
        defaultValue: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      }),
      createTextField('SO_KY_HIEU', 'Số và ký hiệu', {
        tag: 'SO_KY_HIEU',
        aliases: ['documentNumber', 'soKyHieu'],
        required: true,

        placeholder: "Nhập số văn bản do Văn thư cấp (ví dụ định dạng: 01/[ký hiệu văn bản])",
        validationType: 'documentNumber',
      }),
      createTextField('place', 'Địa danh', {
        tag: 'place',
        placeholder: "Nhập địa danh ban hành",
        required: true,
      }),
      createDateField('NGAY_BAN_HANH', 'Ngày ban hành', {
        tag: 'NGAY_BAN_HANH',
        aliases: ['date', 'ngayBanHanh'],
        required: true,
        placeholder: "Nhập ngày ban hành thực tế",
      }),
      createTextField('TRICH_YEU', 'Về việc', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'abstract', 'trichYeu'],
        required: true,
        placeholder: "Nhập trích yếu nội dung",

      }),
      createTextField('KINH_GUI', 'Kính gửi', {
        tag: 'KINH_GUI',
        aliases: ['directRecipients', 'kinhGui'],
        required: true,
        placeholder: "Nhập cơ quan, tổ chức hoặc cá nhân nhận văn bản",
      }),
      createRepeatableField('CAN_CU', 'Căn cứ pháp lý', {
        tag: 'CAN_CU',
        aliases: ['legalBases', 'canCu'],
        required: false,
        placeholder: "Nhập căn cứ pháp lý",
      }),
      createTextareaField('SU_CAN_THIET', 'Sự cần thiết', {
        tag: 'SU_CAN_THIET',
        aliases: ['proposalNecessity', 'LY_DO', 'suCanThiet'],
        required: true,
        placeholder: "Nhập sự cần thiết",
      }),
      createTextareaField('NOI_DUNG_DE_XUAT', 'Nội dung đề xuất', {
        tag: 'NOI_DUNG_DE_XUAT',
        aliases: ['proposalContent', 'DE_XUAT_KIEN_NGHI', 'noiDungDeXuat'],
        required: true,
        placeholder: "Nhập nội dung đề xuất",
      }),
      createTextField('signerRole', 'Chức vụ người ký', {
        tag: 'signerRole',
        aliases: ['signerRole', 'chucVuNguoiKy'],
        placeholder: "Nhập chức danh, chức vụ theo thẩm quyền ký; chỉ dùng KT./TL./TUQ. khi có căn cứ",
        required: true,
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: true,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
      createRepeatableField('NOI_NHAN', 'Nơi nhận', {
        tag: 'NOI_NHAN',
        aliases: ['recipients', 'noiNhan'],
        required: false,
        placeholder: "Nhập nơi nhận; mỗi dòng một cơ quan, tổ chức hoặc cá nhân",
      }),
    ],
  },
  {
    id: 'bao_cao',
    name: 'Báo cáo',
    category: 'hanh_chinh',
    defaultProfile: 'ND30_TVCI',
    description: 'Báo cáo công tác định kỳ (tháng, quý, năm) hoặc báo cáo chuyên đề',
    aliases: ['BAO_CAO', 'Báo cáo', 'baocao'],
    fields: [
      createTextField('agencyName', 'Cơ quan ban hành', {
        tag: 'CO_QUAN_BAN_HANH',
        aliases: ['CO_QUAN_BAN_HANH', 'agencyName'],
        defaultValue: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
        required: true,
      }),
      createTextField('parentAgencyName', 'Cơ quan chủ quản', {
        tag: 'CO_QUAN_CHU_QUAN',
        aliases: ['CO_QUAN_CHU_QUAN', 'parentAgencyName'],
        defaultValue: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      }),
      createTextField('SO_KY_HIEU', 'Số và ký hiệu', {
        tag: 'SO_KY_HIEU',
        aliases: ['documentNumber', 'soKyHieu'],
        required: true,

        placeholder: "Nhập số văn bản do Văn thư cấp (ví dụ định dạng: 01/[ký hiệu văn bản])",
        validationType: 'documentNumber',
      }),
      createTextField('place', 'Địa danh', {
        tag: 'place',
        placeholder: "Nhập địa danh ban hành",
        required: true,
      }),
      createDateField('NGAY_BAN_HANH', 'Ngày ban hành', {
        tag: 'NGAY_BAN_HANH',
        aliases: ['date', 'ngayBanHanh'],
        required: true,
        placeholder: "Nhập ngày ban hành thực tế",
      }),
      createTextField('TRICH_YEU', 'Về việc', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'abstract', 'trichYeu'],
        required: true,
        placeholder: "Nhập trích yếu nội dung",

      }),
      createTextField('KY_BAO_CAO', 'Kỳ báo cáo', {
        tag: 'KY_BAO_CAO',
        aliases: ['reportPeriod', 'kyBaoCao'],
        required: true,
        placeholder: "Nhập kỳ báo cáo",
      }),
      createTextField('KINH_GUI', 'Kính gửi cấp trên', {
        tag: 'KINH_GUI',
        aliases: ['directRecipients', 'kinhGui'],
        required: false,
        placeholder: "Nhập cơ quan, tổ chức hoặc cá nhân nhận văn bản",
      }),
      createTextareaField('KET_QUA', 'Kết quả đạt được', {
        tag: 'KET_QUA',
        aliases: ['reportResults', 'NOI_DUNG', 'ketQua'],
        required: true,
        placeholder: "Nhập kết quả đạt được",
      }),
      createTextareaField('KIEN_NGHI', 'Kiến nghị đề xuất', {
        tag: 'KIEN_NGHI',
        aliases: ['reportProposals', 'kienNghi'],
        required: false,
        placeholder: "Nhập kiến nghị đề xuất",
      }),
      createTextField('signerRole', 'Chức vụ người ký', {
        tag: 'signerRole',
        aliases: ['signerRole', 'chucVuNguoiKy'],
        placeholder: "Nhập chức danh, chức vụ theo thẩm quyền ký; chỉ dùng KT./TL./TUQ. khi có căn cứ",
        required: true,
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: true,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
      createRepeatableField('NOI_NHAN', 'Nơi nhận', {
        tag: 'NOI_NHAN',
        aliases: ['recipients', 'noiNhan'],
        required: false,
        placeholder: "Nhập nơi nhận; mỗi dòng một cơ quan, tổ chức hoặc cá nhân",
      }),
    ],
  },
  {
    id: 'bien_ban',
    name: 'Biên bản',
    category: 'noi_bo',
    defaultProfile: 'IEMM',
    description: 'Biên bản cuộc họp, hội nghị nghiệm thu kỹ thuật',
    aliases: ['BIEN_BAN', 'Biên bản', 'bienban'],
    fields: [
      createTextField('agencyName', 'Đơn vị lập biên bản', {
        tag: 'CO_QUAN_BAN_HANH',
        aliases: ['CO_QUAN_BAN_HANH', 'agencyName'],
        defaultValue: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
        required: true,
      }),
      createTextField('TEN_BIEN_BAN', 'Tên biên bản', {
        tag: 'TEN_BIEN_BAN',
        aliases: ['meetingTitle', 'TRICH_YEU', 'subject'],
        required: true,
        placeholder: "Nhập tên nội dung/cuộc họp lập biên bản",
      }),
      createTextField('THOI_GIAN', 'Thời gian lập', {
        tag: 'THOI_GIAN',
        aliases: ['meetingTime', 'thoiGian'],
        required: true,
        placeholder: "Nhập thời gian lập biên bản thực tế",
      }),
      createTextField('DIA_DIEM', 'Địa điểm', {
        tag: 'DIA_DIEM',
        aliases: ['meetingLocation', 'diaDiem', 'place'],
        required: true,
        placeholder: "Nhập địa điểm lập biên bản thực tế",
      }),
      createTextField('CHU_TRI', 'Chủ trì cuộc họp', {
        tag: 'CHU_TRI',
        aliases: ['chairperson', 'chuTri'],
        required: true,
        placeholder: "Nhập họ tên và chức vụ người chủ trì thực tế",
      }),
      createTextField('THU_KY', 'Thư ký', {
        tag: 'THU_KY',
        aliases: ['secretary', 'thuKy'],
        required: true,
        placeholder: "Nhập họ tên và chức vụ người ghi biên bản",
      }),
      createTextareaField('THANH_PHAN', 'Thành phần tham dự', {
        tag: 'THANH_PHAN',
        aliases: ['attendees', 'thanhPhan'],
        required: true,
        placeholder: "Nhập thành phần tham dự",
      }),
      createTextareaField('DIEN_BIEN', 'Diễn biến cuộc họp', {
        tag: 'DIEN_BIEN',
        aliases: ['meetingContent', 'NOI_DUNG_DIEN_BIEN', 'dienBien'],
        required: true,
        placeholder: "Nhập diễn biến cuộc họp",
      }),
      createTextareaField('KET_LUAN', 'Kết luận cuộc họp', {
        tag: 'KET_LUAN',
        aliases: ['meetingConclusion', 'ketLuan'],
        required: true,
        placeholder: "Nhập kết luận cuộc họp",
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: false,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
      createTextField('HO_TEN_CHU_TRI', 'Họ tên ký (Chủ trì)', {
        tag: 'HO_TEN_CHU_TRI',
        aliases: ['chairSignerName', 'hoTenChuTri'],
        required: false,
        placeholder: "Tự động đồng bộ từ Chủ trì cuộc họp",
      }),
      createTextField('HO_TEN_THU_KY', 'Họ tên ký (Thư ký)', {
        tag: 'HO_TEN_THU_KY',
        aliases: ['secretarySignerName', 'hoTenThuKy'],
        required: false,
        placeholder: "Tự động đồng bộ từ Thư ký ghi biên bản",
      }),
    ],
  },
  {
    id: 'ke_hoach',
    name: 'Kế hoạch',
    category: 'hanh_chinh',
    defaultProfile: 'ND30_TVCI',
    description: 'Kế hoạch công tác, kế hoạch kiểm định và triển khai nhiệm vụ chuyên môn',
    aliases: ['KE_HOACH', 'Kế hoạch', 'kehoach'],
    fields: [
      createTextField('agencyName', 'Cơ quan ban hành', {
        tag: 'CO_QUAN_BAN_HANH',
        aliases: ['CO_QUAN_BAN_HANH', 'agencyName'],
        defaultValue: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
        required: true,
      }),
      createTextField('parentAgencyName', 'Cơ quan chủ quản', {
        tag: 'CO_QUAN_CHU_QUAN',
        aliases: ['CO_QUAN_CHU_QUAN', 'parentAgencyName'],
        defaultValue: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      }),
      createTextField('SO_KY_HIEU', 'Số và ký hiệu', {
        tag: 'SO_KY_HIEU',
        aliases: ['documentNumber', 'soKyHieu'],
        required: true,

        placeholder: "Nhập số văn bản do Văn thư cấp (ví dụ định dạng: 01/[ký hiệu văn bản])",
        validationType: 'documentNumber',
      }),
      createTextField('place', 'Địa danh', {
        tag: 'place',
        placeholder: "Nhập địa danh ban hành",
        required: true,
      }),
      createDateField('NGAY_BAN_HANH', 'Ngày ban hành', {
        tag: 'NGAY_BAN_HANH',
        aliases: ['date', 'ngayBanHanh'],
        required: true,
        placeholder: "Nhập ngày ban hành thực tế",
      }),
      createTextField('TRICH_YEU', 'Về việc', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'abstract', 'trichYeu'],
        required: true,
        placeholder: "Nhập trích yếu nội dung",
      }),
      createTextareaField('MUC_DICH_YEU_CAU', 'Mục đích, yêu cầu', {
        tag: 'MUC_DICH_YEU_CAU',
        aliases: ['planObjectives', 'mucDichYeuCau'],
        required: true,
        placeholder: "Nhập mục đích, yêu cầu",
      }),
      createTextareaField('NOI_DUNG_KE_HOACH', 'Nội dung kế hoạch', {
        tag: 'NOI_DUNG_KE_HOACH',
        aliases: ['planTasks', 'NOI_DUNG', 'noiDungKeHoach'],
        required: true,
        placeholder: "Nhập nội dung kế hoạch",
      }),
      createTextareaField('TIEN_DO', 'Tiến độ thực hiện', {
        tag: 'TIEN_DO',
        aliases: ['planSchedule', 'tienDo'],
        required: true,
        placeholder: "Nhập tiến độ thực hiện",
      }),
      createTextareaField('TO_CHUC_THUC_HIEN', 'Tổ chức thực hiện', {
        tag: 'TO_CHUC_THUC_HIEN',
        aliases: ['planImplementation', 'toChucThucHien'],
        required: true,
        placeholder: "Nhập tổ chức thực hiện",
      }),
      createTextField('signerRole', 'Chức vụ người ký', {
        tag: 'signerRole',
        aliases: ['signerRole', 'chucVuNguoiKy'],
        placeholder: "Nhập chức danh, chức vụ theo thẩm quyền ký; chỉ dùng KT./TL./TUQ. khi có căn cứ",
        required: true,
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: true,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
      createRepeatableField('NOI_NHAN', 'Nơi nhận', {
        tag: 'NOI_NHAN',
        aliases: ['recipients', 'noiNhan'],
        required: false,
        placeholder: "Nhập nơi nhận; mỗi dòng một cơ quan, tổ chức hoặc cá nhân",
      }),
    ],
  },
  {
    id: 'hop_dong',
    name: 'Hợp đồng',
    category: 'noi_bo',
    defaultProfile: 'ND30_TVCI',
    description: 'Hợp đồng dịch vụ thử nghiệm, kiểm định an toàn công nghiệp',
    aliases: ['HOP_DONG', 'Hợp đồng', 'hopdong'],
    fields: [
      createTextField('SO_KY_HIEU', 'Số hợp đồng', {
        tag: 'SO_KY_HIEU',
        aliases: ['contractNumber', 'documentNumber', 'soHopDong'],
        required: true,

        placeholder: "Nhập số văn bản do Văn thư cấp (ví dụ định dạng: 01/[ký hiệu văn bản])",
      }),
      createTextField('TRICH_YEU', 'Về việc', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'abstract', 'trichYeu'],
        required: true,
        placeholder: "Nhập trích yếu nội dung",
      }),
      createTextField('place', 'Địa danh lập hợp đồng', {
        tag: 'place',
        placeholder: "Nhập địa danh ban hành",
        required: true,
      }),
      createDateField('NGAY_BAN_HANH', 'Ngày ký hợp đồng', {
        tag: 'NGAY_BAN_HANH',
        aliases: ['date', 'ngayBanHanh'],
        required: true,
        placeholder: "Nhập ngày ban hành thực tế",
      }),
      createTextareaField('BEN_A', 'Thông tin Bên A (Bên giao việc)', {
        tag: 'BEN_A',
        aliases: ['partyA', 'benA'],
        required: true,
        placeholder: "Nhập thông tin bên a (bên giao việc)",
      }),
      createTextareaField('BEN_B', 'Thông tin Bên B (Bên thực hiện)', {
        tag: 'BEN_B',
        aliases: ['partyB', 'benB'],
        required: true,
        placeholder: "Nhập thông tin bên b (bên thực hiện)",
      }),
      createTextareaField('DOI_TUONG_HOP_DONG', 'Nội dung dịch vụ', {
        tag: 'DOI_TUONG_HOP_DONG',
        aliases: ['contractSubject', 'NOI_DUNG', 'noiDungHopDong'],
        required: true,
        placeholder: "Nhập nội dung dịch vụ",
      }),
      createTextField('GIA_TRI_HOP_DONG', 'Giá trị hợp đồng', {
        tag: 'GIA_TRI_HOP_DONG',
        aliases: ['contractValue', 'giaTriHopDong'],
        required: true,
        placeholder: "Nhập giá trị hợp đồng",
      }),
      createTextField('THOI_HAN_THUC_HIEN', 'Thời hạn thực hiện', {
        tag: 'THOI_HAN_THUC_HIEN',
        aliases: ['contractDuration', 'thoiHanThucHien'],
        required: true,
        placeholder: "Nhập thời hạn thực hiện",
      }),
      createTextField('DAI_DIEN_BEN_A', 'Đại diện Bên A ký', {
        tag: 'DAI_DIEN_BEN_A',
        aliases: ['signerA', 'daiDienBenA'],
        required: true,
        placeholder: "Nhập họ tên người đại diện Bên A được ủy quyền ký",
      }),
      createTextField('DAI_DIEN_BEN_B', 'Đại diện Bên B ký', {
        tag: 'DAI_DIEN_BEN_B',
        aliases: ['signerB', 'daiDienBenB', 'NGUOI_KY', 'signerName'],
        required: true,
        placeholder: "Nhập họ tên người đại diện Bên B được ủy quyền ký",
      }),
    ],
  },
];

/** Additional internal schemas (thu_moi, don_nghi_phep) */
export const INTERNAL_SCHEMAS: DocumentFormSchema[] = [
  {
    id: 'thu_moi',
    name: 'Thư mời',
    category: 'noi_bo',
    defaultProfile: 'IEMM',
    description: 'Thư mời dự họp, hội nghị khách hàng',
    aliases: ['THU_MOI', 'Thư mời', 'thumoi'],
    fields: [
      createTextField('KINH_GUI', "Kính mời", {
        tag: 'KINH_GUI',
        aliases: ['directRecipients', 'kinhGui'],
        required: true,
        placeholder: "Nhập cơ quan, tổ chức hoặc cá nhân nhận văn bản",
      }),
      createTextField('LY_DO', 'Lý do mời', {
        tag: 'LY_DO',
        aliases: ['reason', 'subject', 'TRICH_YEU'],
        required: true,
        placeholder: "Nhập lý do mời",
      }),
      createTextareaField('THOI_GIAN_DIA_DIEM', 'Thời gian, địa điểm', {
        tag: 'THOI_GIAN_DIA_DIEM',
        aliases: ['timeAndLocation', 'thoiGianDiaDiem'],
        required: true,
        placeholder: "Nhập thời gian và địa điểm thực tế",
      }),
      createTextField('NGUOI_KY', 'Người ký', {
        tag: 'NGUOI_KY',
        aliases: ['signerName', 'nguoiKy'],
        required: false,
        placeholder: "Nhập họ tên người ký thực tế",
      }),
    ],
  },
  {
    id: 'don_nghi_phep',
    name: 'Đơn nghỉ phép',
    category: 'noi_bo',
    defaultProfile: 'ND30_TVCI',
    description: 'Đơn xin nghỉ phép năm, việc riêng của cán bộ nhân viên',
    aliases: ['DON_NGHI_PHEP', 'Đơn nghỉ phép', 'donnghiphep'],
    fields: [
      createTextField('HO_TEN', 'Họ và tên', {
        tag: 'HO_TEN',
        aliases: ['fullName', 'hoTen'],
        required: true,
        placeholder: "Nhập họ tên người làm đơn",
      }),
      createTextField('CHUC_VU', 'Chức vụ / Đơn vị', {
        tag: 'CHUC_VU',
        aliases: ['position', 'chucVu'],
        required: true,
        placeholder: "Nhập chức vụ / đơn vị",
      }),
      createTextField('SO_NGAY_NGHI', 'Số ngày nghỉ', {
        tag: 'SO_NGAY_NGHI',
        aliases: ['daysCount', 'soNgayNghi'],
        required: true,
        placeholder: "Nhập số ngày nghỉ",
      }),
      createDateField('TU_NGAY', 'Nghỉ từ ngày', {
        tag: 'TU_NGAY',
        aliases: ['startDate', 'tuNgay'],
        required: false,
        placeholder: "Nhập nghỉ từ ngày",
      }),
      createDateField('DEN_NGAY', 'Nghỉ đến ngày', {
        tag: 'DEN_NGAY',
        aliases: ['endDate', 'denNgay'],
        required: false,
        placeholder: "Nhập nghỉ đến ngày",
      }),
      createTextareaField('LY_DO', 'Lý do xin nghỉ', {
        tag: 'LY_DO',
        aliases: ['reason', 'lyDo'],
        required: true,
        placeholder: "Nhập lý do xin nghỉ",
      }),
    ],
  },
];

/** IEMM-specific forms that have dedicated canonical document layouts. */
export const SPECIALIZED_SCHEMAS: DocumentFormSchema[] = [
  {
    id: 'chuong_trinh_cong_tac',
    name: 'Chương trình công tác',
    category: 'noi_bo',
    defaultProfile: 'IEMM',
    description: 'Chương trình công tác với mục đích, thời gian, nội dung và phân công riêng.',
    aliases: ['CHUONG_TRINH_CONG_TAC', 'chuongtrinhcongtac'],
    fields: [
      createTextField('SO_VAN_BAN', 'Số văn bản', {
        tag: 'SO_VAN_BAN',
        aliases: ['documentNumber', 'soVanBan'],
        required: true,
        placeholder: 'Nhập số văn bản do văn thư cấp',
      }),
      createTextField('KY_HIEU', 'Ký hiệu', {
        tag: 'KY_HIEU',
        aliases: ['documentSymbol', 'kyHieu'],
        required: true,
        placeholder: 'Nhập ký hiệu theo văn bản đã được cấp',
      }),
      createTextField('DIA_DANH', 'Địa danh', {
        tag: 'DIA_DANH',
        aliases: ['place', 'diaDanh', 'location'],
        required: true,
        placeholder: 'Nhập địa danh ban hành',
      }),
      createDateField('NGAY_THANG', 'Ngày ban hành', {
        tag: 'NGAY_THANG',
        aliases: ['issueDate', 'ngayThang'],
        required: true,
        placeholder: 'Nhập ngày ban hành thực tế',
      }),
      createTextField('TRICH_YEU', 'Về việc / nội dung chương trình', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'trichYeu'],
        required: true,
        placeholder: 'Nhập trích yếu chương trình công tác',
      }),
      createTextareaField('NOI_DUNG', 'Mục đích, nội dung và phân công', {
        tag: 'NOI_DUNG',
        aliases: ['programContent', 'noiDung'],
        required: true,
        placeholder: 'Nhập nội dung chương trình công tác',
        helpText: 'Mẫu hiện tại dùng chung trường này ở các mục Mục đích, Nội dung chương trình và Phân công.',
      }),
      createTextField('THOI_GIAN', 'Thời gian thực hiện', {
        tag: 'THOI_GIAN',
        aliases: ['schedule', 'thoiGian'],
        required: true,
        placeholder: 'Nhập thời gian hoặc khoảng thời gian thực hiện',
      }),
      createTextField('DIA_DIEM', 'Địa điểm thực hiện', {
        tag: 'DIA_DIEM',
        aliases: ['location', 'diaDiem'],
        required: true,
        placeholder: 'Nhập địa điểm thực hiện',
      }),
      createTextField('DON_VI_CHU_TRI', 'Đơn vị chủ trì', {
        tag: 'DON_VI_CHU_TRI',
        aliases: ['leadUnit', 'donViChuTri'],
        required: true,
        placeholder: 'Nhập đơn vị chủ trì',
      }),
      createRepeatableField('NOI_NHAN', 'Nơi nhận', {
        tag: 'NOI_NHAN',
        aliases: ['recipients', 'noiNhan'],
        placeholder: 'Nhập nơi nhận; mỗi dòng một cơ quan, tổ chức hoặc cá nhân',
      }),
      createTextField('CHUC_VU_NGUOI_KY', 'Chức vụ người ký', {
        tag: 'CHUC_VU_NGUOI_KY',
        aliases: ['signerRole', 'chucVuNguoiKy'],
        required: true,
        placeholder: 'Nhập chức danh, chức vụ theo thẩm quyền ký',
      }),
      createTextField('HO_TEN_NGUOI_KY', 'Họ tên người ký', {
        tag: 'HO_TEN_NGUOI_KY',
        aliases: ['signerName', 'hoTenNguoiKy'],
        required: true,
        placeholder: 'Nhập họ tên người ký thực tế',
      }),
    ],
  },
  {
    id: 'giay_gioi_thieu',
    name: 'Giấy giới thiệu',
    category: 'noi_bo',
    defaultProfile: 'IEMM',
    description: 'Giấy giới thiệu với người được cử, đơn vị, nội dung liên hệ và thời hạn.',
    aliases: ['GIAY_GIOI_THIEU', 'giaygioithieu'],
    fields: [
      createTextField('SO_VAN_BAN', 'Số văn bản', {
        tag: 'SO_VAN_BAN',
        aliases: ['documentNumber', 'soVanBan'],
        required: true,
        placeholder: 'Nhập số văn bản do văn thư cấp',
      }),
      createTextField('KY_HIEU', 'Ký hiệu', {
        tag: 'KY_HIEU',
        aliases: ['documentSymbol', 'kyHieu'],
        required: true,
        placeholder: 'Nhập ký hiệu theo văn bản đã được cấp',
      }),
      createTextField('DIA_DANH', 'Địa danh', {
        tag: 'DIA_DANH',
        aliases: ['place', 'diaDanh', 'location'],
        required: true,
        placeholder: 'Nhập địa danh ban hành',
      }),
      createDateField('NGAY_THANG', 'Ngày ban hành', {
        tag: 'NGAY_THANG',
        aliases: ['issueDate', 'ngayThang'],
        required: true,
        placeholder: 'Nhập ngày ban hành thực tế',
      }),
      createTextField('NOI_NHAN', 'Kính gửi', {
        tag: 'NOI_NHAN',
        aliases: ['recipient', 'noiNhan'],
        required: true,
        placeholder: 'Nhập cơ quan, tổ chức hoặc cá nhân được giới thiệu đến',
      }),
      createTextField('HO_TEN_NGUOI_KY', 'Họ tên người được giới thiệu / người ký theo mẫu', {
        tag: 'HO_TEN_NGUOI_KY',
        aliases: ['introducedPersonName', 'signerName', 'hoTenNguoiKy'],
        required: true,
        placeholder: 'Nhập họ tên theo mẫu',
        helpText: 'Mẫu hiện tại dùng chung tag này cho người được giới thiệu và người ký.',
      }),
      createTextField('CHUC_VU_NGUOI_KY', 'Chức vụ người được giới thiệu / người ký theo mẫu', {
        tag: 'CHUC_VU_NGUOI_KY',
        aliases: ['introducedPersonRole', 'signerRole', 'chucVuNguoiKy'],
        required: true,
        placeholder: 'Nhập chức vụ theo mẫu',
        helpText: 'Mẫu hiện tại dùng chung tag này cho chức vụ người được giới thiệu và chức vụ người ký.',
      }),
      createTextField('DON_VI_CHU_TRI', 'Đơn vị công tác của người được giới thiệu', {
        tag: 'DON_VI_CHU_TRI',
        aliases: ['introducedPersonUnit', 'donViChuTri'],
        required: true,
        placeholder: 'Nhập đơn vị công tác thực tế',
      }),
      createTextField('TRICH_YEU', 'Nội dung cần liên hệ', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'trichYeu'],
        required: true,
        placeholder: 'Nhập nội dung công việc cần liên hệ',
      }),
      createDateField('NGAY_KET_THUC', 'Có giá trị đến ngày', {
        tag: 'NGAY_KET_THUC',
        aliases: ['validUntil', 'ngayKetThuc'],
        required: true,
        placeholder: 'Nhập ngày hết hiệu lực ghi trên giấy giới thiệu',
      }),
    ],
  },
  {
    id: 'ban_cam_ket',
    name: 'Bản cam kết',
    category: 'noi_bo',
    defaultProfile: 'IEMM',
    description: 'Bản cam kết có nội dung do người dùng cung cấp và hai người ký riêng biệt.',
    aliases: ['BAN_CAM_KET', 'bancamket'],
    fields: [
      createTextField('DIA_DANH', 'Địa danh', {
        tag: 'DIA_DANH',
        aliases: ['place', 'diaDanh', 'location'],
        required: true,
        placeholder: 'Nhập địa danh lập bản cam kết',
      }),
      createDateField('NGAY_THANG', 'Ngày lập bản cam kết', {
        tag: 'NGAY_THANG',
        aliases: ['issueDate', 'ngayThang'],
        required: true,
        placeholder: 'Nhập ngày lập thực tế',
      }),
      createTextField('TRICH_YEU', 'Về việc', {
        tag: 'TRICH_YEU',
        aliases: ['subject', 'trichYeu'],
        required: true,
        placeholder: 'Nhập nội dung khái quát của cam kết',
      }),
      createTextField('HO_TEN_NGUOI_CAM_KET', 'Họ tên người cam kết', {
        tag: 'HO_TEN_NGUOI_CAM_KET',
        aliases: ['committingPersonName', 'hoTenNguoiCamKet'],
        required: true,
        placeholder: 'Nhập họ tên người cam kết',
      }),
      createTextField('DON_VI_CAM_KET', 'Đơn vị người cam kết', {
        tag: 'DON_VI_CAM_KET',
        aliases: ['committingUnit', 'donViCamKet'],
        required: true,
        placeholder: 'Nhập đơn vị của người cam kết',
      }),
      createTextareaField('NOI_DUNG', 'Nội dung cam kết', {
        tag: 'NOI_DUNG',
        aliases: ['commitmentContent', 'noiDung'],
        required: true,
        placeholder: 'Nhập nội dung cam kết',
      }),
      createDateField('NGAY_KET_THUC', 'Thời hạn thực hiện đến ngày', {
        tag: 'NGAY_KET_THUC',
        aliases: ['validUntil', 'ngayKetThuc'],
        required: true,
        placeholder: 'Nhập ngày kết thúc thời hạn thực hiện',
      }),
      createTextField('HO_TEN_NGUOI_XAC_NHAN', 'Họ tên người xác nhận của đơn vị', {
        tag: 'HO_TEN_NGUOI_XAC_NHAN',
        aliases: ['confirmingPersonName', 'hoTenNguoiXacNhan'],
        required: true,
        placeholder: 'Nhập họ tên người xác nhận thực tế',
      }),
    ],
  },
];

/** Complete list of all registered schemas */
export const ALL_SCHEMAS: DocumentFormSchema[] = [...FORM_SCHEMAS, ...INTERNAL_SCHEMAS, ...SPECIALIZED_SCHEMAS];

/** Compatibility alias */
export const CANONICAL_SCHEMAS = ALL_SCHEMAS;

/** Resolves schema by ID, alias, or Vietnamese title (case-insensitive) */
export function getFormSchema(typeOrId: string): DocumentFormSchema | undefined {
  if (!typeOrId) return undefined;
  const query = typeOrId.trim().toLowerCase();

  return ALL_SCHEMAS.find(
    (s) =>
      s.id.toLowerCase() === query ||
      s.name.toLowerCase() === query ||
      s.aliases?.some((a) => a.toLowerCase() === query)
  );
}

/** Strict getter that throws if schema not found (matches E2E tier 2 boundary expectation) */
export function getTemplateFormSchemaByDocumentType(documentType: string): DocumentFormSchema {
  const found = getFormSchema(documentType);
  if (!found) {
    throw new Error(`Mẫu biểu không tồn tại trong hệ thống: ${documentType}`);
  }
  return found;
}

/**
 * Returns default values object for a schema with dual keys populated
 */
export function getDefaultValuesForSchema(typeOrId: string): TemplateFormValues {
  const schema = getFormSchema(typeOrId);
  if (!schema) return {};

  const values: TemplateFormValues = {};

  for (const field of schema.fields) {
    const defaultVal = field.defaultValue ?? (field.type === 'repeatable' ? [] : '');
    values[field.id] = defaultVal;

    if (field.tag && field.tag !== field.id) {
      values[field.tag] = defaultVal;
    }

    if (field.id === 'place' || field.tag === 'place') {
      values['place'] = defaultVal;
      values['diaDanh'] = defaultVal;
      values['DIA_DANH'] = defaultVal;
    }

    if (field.aliases) {
      for (const alias of field.aliases) {
        if (!(alias in values)) {
          values[alias] = defaultVal;
        }
      }
    }
  }

  return values;
}
