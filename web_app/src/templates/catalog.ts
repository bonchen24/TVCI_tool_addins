/**
 * TVCI Administrative Template Catalog (22 templates)
 * Conforming to Nghị định 30/2020/NĐ-CP & Corporate Profiles (TVCI, IEMM, TKV, DANG).
 */

import type {
  AdministrativeTemplate,
  TemplateCategory,
  TemplateOrganization,
} from './types';
import { createBundledTemplateVerification, hasCompleteVerifiedProvenance } from './provenance.ts';

export function normalizeVietnamese(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const CATALOG_RECORDS: Omit<AdministrativeTemplate, 'verification'>[] = [
  {
    id: 'tvci-cv',
    name: 'Công văn TVCI chuẩn',
    title: 'Công văn TVCI chuẩn',
    category: 'cong_van',
    vietnameseCategory: 'Công văn',
    organization: 'TVCI',
    fileName: 'tvci-cong-van-template.docx',
    description: 'Mẫu công văn hành chính TVCI chuẩn theo Nghị định 30/2020/NĐ-CP gửi khách hàng và đối tác.',
    schemaId: 'cong_van',
    defaultProfile: 'ND30_TVCI',
    keywords: ['công văn', 'cong van', 'tvci', 'hành chính', 'gửi đối tác'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyDepartment: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/TVCI-VP',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'tvci-tb',
    name: 'Thông báo TVCI chuẩn',
    title: 'Thông báo TVCI chuẩn',
    category: 'thong_bao',
    vietnameseCategory: 'Thông báo',
    organization: 'TVCI',
    fileName: 'tvci-thong-bao-template.docx',
    description: 'Thông báo nội bộ TVCI về kế hoạch công tác, lịch kiểm định kỹ thuật và điều hành sản xuất.',
    schemaId: 'thong_bao',
    defaultProfile: 'ND30_TVCI',
    keywords: ['thông báo', 'thong bao', 'tvci', 'kế hoạch', 'nội bộ'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/TB-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'tkv-qd',
    name: 'Quyết định Tập đoàn TKV',
    title: 'Quyết định Tập đoàn TKV',
    category: 'quyet_dinh',
    vietnameseCategory: 'Quyết định',
    organization: 'TKV',
    fileName: 'tkv-quyet-dinh-template.docx',
    description: 'Mẫu quyết định quản trị và điều hành cấp Tập đoàn Công nghiệp Than - Khoáng sản Việt Nam.',
    schemaId: 'quyet_dinh',
    defaultProfile: 'TKV',
    keywords: ['quyết định', 'quyet dinh', 'tkv', 'tập đoàn', 'ban hành'],
    headerSetup: {
      agencyUpper: 'ỦY BAN QUẢN LÝ VỐN NHÀ NƯỚC TẠI DOANH NGHIỆP',
      agencyLower: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      documentSymbolPrefix: 'Số: …/QĐ-TKV',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'dang-sample',
    name: 'Văn bản mẫu Ban Đảng',
    title: 'Văn bản mẫu Ban Đảng',
    category: 'cong_van',
    vietnameseCategory: 'Công văn Đảng',
    organization: 'DANG',
    fileName: 'dang-sample.docx',
    description: 'Mẫu công văn, hướng dẫn của Đảng ủy Tập đoàn và Đảng bộ cơ sở theo Hướng dẫn 05-HD/VPTW.',
    schemaId: 'cong_van',
    defaultProfile: 'DANG_05_HD_VPTW_2026',
    keywords: ['đảng', 'dang', 'chi bộ', 'hướng dẫn', 'nghị quyết đảng'],
    headerSetup: {
      agencyUpper: 'ĐẢNG CỘNG SẢN VIỆT NAM',
      agencyLower: 'ĐẢNG ỦY TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyDepartment: 'ĐẢNG ỦY VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ',
      documentSymbolPrefix: 'Số: …-CV/ĐU',
      mottoUpper: 'ĐẢNG CỘNG SẢN VIỆT NAM',
      mottoLower: 'Đoàn kết - Tiên phong - Đổi mới',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-01',
    name: 'Quyết định cá biệt',
    title: 'Quyết định cá biệt',
    category: 'quyet_dinh',
    vietnameseCategory: 'Quyết định',
    organization: 'IEMM',
    fileName: 'iemm/01-quyet-dinh-ca-biet.docx',
    description: 'Quyết định cá biệt Viện IEMM áp dụng cho công tác nhân sự, bổ nhiệm, khen thưởng cán bộ kỹ thuật.',
    schemaId: 'quyet_dinh',
    defaultProfile: 'IEMM',
    keywords: ['quyết định cá biệt', 'iemm-01', 'bổ nhiệm', 'khen thưởng', 'nhân sự'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      documentSymbolPrefix: 'Số: …/QĐ-VCNM',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-02',
    name: 'Quyết định quy định',
    title: 'Quyết định quy định',
    category: 'quyet_dinh',
    vietnameseCategory: 'Quyết định',
    organization: 'IEMM',
    fileName: 'iemm/02-quyet-dinh-ban-hanh-van-ban.docx',
    description: 'Quyết định ban hành văn bản, quy chế, quy định kỹ thuật và an toàn nội bộ Viện IEMM.',
    schemaId: 'quyet_dinh',
    defaultProfile: 'IEMM',
    keywords: ['quy định', 'quy chế', 'ban hành văn bản', 'iemm', 'tiêu chuẩn'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      documentSymbolPrefix: 'Số: …/QĐ-VCNM',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-03',
    name: 'Công văn hành chính',
    title: 'Công văn hành chính',
    category: 'cong_van',
    vietnameseCategory: 'Công văn',
    organization: 'IEMM',
    fileName: 'iemm/05-cong-van-hanh-chinh.docx',
    description: 'Mẫu công văn hành chính chính thức của Viện IEMM trao đổi với các Bộ ngành và Tập đoàn.',
    schemaId: 'cong_van',
    defaultProfile: 'IEMM',
    keywords: ['công văn hành chính', 'iemm', 'giao dịch', 'văn bản đến đi'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      documentSymbolPrefix: 'Số: …/VCNM-VP',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-04',
    name: 'Tờ trình phê duyệt',
    title: 'Tờ trình phê duyệt',
    category: 'to_trinh',
    vietnameseCategory: 'Tờ trình',
    organization: 'IEMM',
    fileName: 'iemm/07-to-trinh-cua-vien.docx',
    description: 'Tờ trình của Viện IEMM trình cấp trên phê duyệt đề tài khoa học hoặc kinh phí mua sắm thiết bị kiểm định.',
    schemaId: 'to_trinh',
    defaultProfile: 'IEMM',
    keywords: ['tờ trình', 'phê duyệt', 'iemm', 'đề tài', 'dự án'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      documentSymbolPrefix: 'Số: …/TTr-VCNM',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-05',
    name: 'Thông báo kết luận',
    title: 'Thông báo kết luận',
    category: 'thong_bao',
    vietnameseCategory: 'Thông báo',
    organization: 'IEMM',
    fileName: 'iemm/06-thong-bao-noi-bo-vien.docx',
    description: 'Thông báo kết luận cuộc họp giao ban Lãnh đạo Viện với các đơn vị trực thuộc.',
    schemaId: 'thong_bao',
    defaultProfile: 'IEMM',
    keywords: ['kết luận', 'giao ban', 'thông báo', 'lãnh đạo viện'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      documentSymbolPrefix: 'Số: …/TB-VCNM',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-06',
    name: 'Biên bản cuộc họp',
    title: 'Biên bản cuộc họp',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Biên bản',
    organization: 'IEMM',
    fileName: 'iemm/09-bien-ban.docx',
    description: 'Mẫu biên bản cuộc họp giao ban, hội đồng nghiệm thu kỹ thuật nội bộ Viện.',
    schemaId: 'bien_ban',
    defaultProfile: 'IEMM',
    keywords: ['biên bản', 'họp', 'nghiệm thu', 'giao ban'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/BB-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-07',
    name: 'Báo cáo công tác',
    title: 'Báo cáo công tác',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Báo cáo',
    organization: 'IEMM',
    fileName: 'iemm/15-bao-cao.docx',
    description: 'Mẫu báo cáo công tác định kỳ (tháng, quý, năm) và báo cáo chuyên đề kỹ thuật an toàn.',
    schemaId: 'bao_cao',
    defaultProfile: 'IEMM',
    keywords: ['báo cáo', 'công tác', 'kết quả', 'định kỳ'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/BC-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-08',
    name: 'Kế hoạch hoạt động',
    title: 'Kế hoạch hoạt động',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Kế hoạch',
    organization: 'IEMM',
    fileName: 'iemm/16-ke-hoach.docx',
    description: 'Mẫu kế hoạch triển khai công tác nghiên cứu khoa học, thử nghiệm và an toàn lao động.',
    schemaId: "ke_hoach",
    defaultProfile: 'IEMM',
    keywords: ['kế hoạch', 'hoạt động', 'triển khai', 'nhiệm vụ'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/KH-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-09',
    name: 'Chương trình công tác',
    title: 'Chương trình công tác',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Chương trình',
    organization: 'IEMM',
    fileName: 'iemm/18-chuong-trinh-cong-tac.docx',
    description: 'Chương trình phối hợp công tác khoa học kỹ thuật giữa Viện IEMM và các đơn vị bạn.',
    schemaId: 'chuong_trinh_cong_tac',
    defaultProfile: 'IEMM',
    keywords: ['chương trình', 'công tác', 'phối hợp', 'hợp tác'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      documentSymbolPrefix: 'Số: …/CTr-VCNM',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-10',
    name: 'Giấy mời dự họp',
    title: 'Giấy mời dự họp',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Giấy mời',
    organization: 'IEMM',
    fileName: 'iemm/12-thu-moi-hop.docx',
    description: 'Mẫu giấy mời dự họp nghiệm thu, hội thảo khoa học và đánh giá chuyên đề kỹ thuật.',
    schemaId: 'thu_moi',
    defaultProfile: 'IEMM',
    keywords: ['giấy mời', 'họp', 'hội thảo', 'nghiệm thu'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/GM-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-11',
    name: 'Giấy giới thiệu',
    title: 'Giấy giới thiệu',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Giấy giới thiệu',
    organization: 'IEMM',
    fileName: 'iemm/19-giay-gioi-thieu.docx',
    description: 'Giấy giới thiệu cán bộ kỹ thuật và chuyên viên đến công tác, thử nghiệm tại hiện trường mỏ.',
    schemaId: 'giay_gioi_thieu',
    defaultProfile: 'IEMM',
    keywords: ['giấy giới thiệu', 'công tác', 'hiện trường', 'liên hệ'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/GGT-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-12',
    name: 'Giấy nghỉ phép',
    title: 'Giấy nghỉ phép',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Nghỉ phép',
    organization: 'IEMM',
    fileName: 'iemm/17-don-xin-nghi-phep.docx',
    description: 'Mẫu giấy xác nhận giải quyết nghỉ phép thường niên hoặc việc riêng cho cán bộ công nhân viên.',
    schemaId: 'don_nghi_phep',
    defaultProfile: 'IEMM',
    keywords: ['giấy nghỉ phép', 'nghỉ phép', 'phép năm', 'cán bộ'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'PHÒNG TỔ CHỨC CÁN BỘ',
      documentSymbolPrefix: 'Số: …/GNP-TCCB',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-13',
    name: 'Bản cam kết',
    title: 'Bản cam kết',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Cam kết',
    organization: 'IEMM',
    fileName: 'iemm/20-ban-cam-ket.docx',
    description: 'Bản cam kết an toàn lao động, bảo mật bí mật công nghệ và bảo vệ dữ liệu khách hàng.',
    schemaId: 'ban_cam_ket',
    defaultProfile: 'IEMM',
    keywords: ['cam kết', 'an toàn', 'bảo mật', 'lao động'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/CK-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-14',
    name: 'Công văn đính chính',
    title: 'Công văn đính chính',
    category: 'cong_van',
    vietnameseCategory: 'Công văn',
    organization: 'IEMM',
    fileName: 'iemm/14-cong-van-dinh-chinh.docx',
    description: 'Mẫu công văn đính chính sai sót kỹ thuật hoặc số liệu trong văn bản đã ban hành.',
    schemaId: 'cong_van',
    defaultProfile: 'IEMM',
    keywords: ['đính chính', 'công văn đính chính', 'sửa lỗi văn bản'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/ĐC-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-tt-nb',
    name: 'Tờ trình nội bộ',
    title: 'Tờ trình nội bộ',
    category: 'to_trinh',
    vietnameseCategory: 'Tờ trình',
    organization: 'IEMM',
    fileName: 'iemm/08-to-trinh-cua-don-vi-gui-vien.docx',
    description: 'Tờ trình từ Trung tâm TVCI hoặc phòng ban trực thuộc trình Viện trưởng giải quyết công việc nội bộ.',
    schemaId: 'to_trinh',
    defaultProfile: 'IEMM',
    keywords: ['tờ trình nội bộ', 'trình viện trưởng', 'đề xuất', 'mua sắm'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/TTr-TTTN',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-don-np',
    name: 'Đơn xin nghỉ phép',
    title: 'Đơn xin nghỉ phép',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Nghỉ phép',
    organization: 'IEMM',
    fileName: 'iemm/17-don-xin-nghi-phep.docx',
    description: 'Mẫu đơn xin nghỉ phép năm, nghỉ chế độ hoặc việc riêng của cán bộ nhân viên.',
    schemaId: 'don_nghi_phep',
    defaultProfile: 'ND30_TVCI',
    keywords: ['đơn nghỉ phép', 'nghỉ phép cán bộ', 'xin nghỉ phép', 'nhân sự'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyDepartment: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'ĐƠN XIN NGHỈ PHÉP',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Ý kiến duyệt:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'iemm-thu-moi',
    name: 'Thư mời đối tác',
    title: 'Thư mời đối tác',
    category: 'bieu_mau_noi_bo',
    vietnameseCategory: 'Thư mời',
    organization: 'IEMM',
    fileName: 'iemm/12-thu-moi-hop.docx',
    description: 'Thư mời đối tác tham gia hội thảo khoa học công nghệ và hội nghị khách hàng thường niên.',
    schemaId: 'thu_moi',
    defaultProfile: 'IEMM',
    keywords: ['thư mời', 'đối tác', 'hội nghị', 'khách hàng', 'khoa học'],
    headerSetup: {
      agencyUpper: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyLower: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/TM-TVCI',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
  {
    id: 'tvci-sample',
    name: 'Tài liệu mẫu chuẩn TVCI',
    title: 'Tài liệu mẫu chuẩn TVCI',
    category: 'cong_van',
    vietnameseCategory: 'Mẫu chuẩn TVCI',
    organization: 'TVCI',
    fileName: 'tvci-sample.docx',
    description: 'Tài liệu mẫu nguyên bản TVCI dùng cho kiểm thử tương thích, kiểm tra định dạng và hồi quy hệ thống.',
    schemaId: 'cong_van',
    defaultProfile: 'ND30_TVCI',
    keywords: ['tvci-sample', 'mẫu chuẩn', 'định dạng gốc', 'kiểm thử hồi quy'],
    headerSetup: {
      agencyUpper: 'TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM',
      agencyLower: 'VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN',
      agencyDepartment: 'TRUNG TÂM THỬ NGHIỆM - KIỂM ĐỊNH CÔNG NGHIỆP',
      documentSymbolPrefix: 'Số: …/VCNM-TTTN',
      mottoUpper: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
      mottoLower: 'Độc lập - Tự do - Hạnh phúc',
      defaultLocation: "[Địa danh]",
    },
    footerSetup: {
      recipientsTitle: 'Nơi nhận:',
      defaultRecipients: ["- [Cơ quan, tổ chức hoặc cá nhân nhận văn bản];", "- Lưu: [Đơn vị lưu trữ]."],
      signerPosition: "[Chức danh, chức vụ theo thẩm quyền ký]",
      signerName: "[Họ và tên người có thẩm quyền ký]",
    },
    initialBodyParagraphs: ["[Nhập nội dung văn bản]"],
    version: '1.0.0',
    status: 'active',
  },
];

export const ADMINISTRATIVE_TEMPLATES: AdministrativeTemplate[] = CATALOG_RECORDS.map((template) => ({
  ...template,
  verification: createBundledTemplateVerification(template.id, `/templates/${template.fileName}`),
}));

/** Compatibility alias for E2E test suites */
export const CATALOG = ADMINISTRATIVE_TEMPLATES;

export function isOfficialTemplateVerified(template: AdministrativeTemplate): boolean {
  return template.status === 'active'
    && template.verification.runtime.path === `/templates/${template.fileName}`
    && hasCompleteVerifiedProvenance(template.verification);
}

export function requireVerifiedTemplate(templateOrId: AdministrativeTemplate | string): AdministrativeTemplate {
  const normalizedId = typeof templateOrId === 'string' ? templateOrId.trim().toLowerCase() : '';
  const template = typeof templateOrId === 'string'
    ? ADMINISTRATIVE_TEMPLATES.find((candidate) =>
      candidate.id.toLowerCase() === normalizedId || candidate.schemaId.toLowerCase() === normalizedId)
    : ADMINISTRATIVE_TEMPLATES.find((candidate) =>
      candidate.id === templateOrId.id
      && candidate.schemaId === templateOrId.schemaId
      && candidate.fileName === templateOrId.fileName
      && candidate.organization === templateOrId.organization);

  const name = typeof templateOrId === 'string' ? templateOrId : templateOrId.id;
  if (!template) {
    throw new Error(`Mẫu biểu không tồn tại trong hệ thống: ${name}`);
  }
  if (!isOfficialTemplateVerified(template)) {
    throw new Error(`Không thể áp dụng biểu mẫu "${name}": chưa có nguồn DOCX canonical được xác minh.`);
  }
  return template;
}

export function getTemplateById(id: string): AdministrativeTemplate | undefined {
  if (!id) return undefined;
  const targetId = id.trim().toLowerCase();
  return ADMINISTRATIVE_TEMPLATES.find((t) => t.id.toLowerCase() === targetId && isOfficialTemplateVerified(t));
}

export function getTemplatesByCategory(category: string): AdministrativeTemplate[] {
  const available = ADMINISTRATIVE_TEMPLATES.filter(isOfficialTemplateVerified);
  if (!category || category === 'all') return available;
  const targetCategory = category.trim().toLowerCase();
  return available.filter(
    (t) => t.category.toLowerCase() === targetCategory
  );
}

export function getTemplatesByOrganization(org: TemplateOrganization | string): AdministrativeTemplate[] {
  const available = ADMINISTRATIVE_TEMPLATES.filter(isOfficialTemplateVerified);
  if (!org || org === 'all') return available;
  const targetOrg = org.trim().toUpperCase();
  return available.filter(
    (t) => t.organization.toUpperCase() === targetOrg
  );
}

export function searchTemplates(
  query: string,
  options?: {
    organization?: TemplateOrganization | 'all';
    category?: TemplateCategory | 'all';
  }
): AdministrativeTemplate[] {
  const normQuery = normalizeVietnamese(query);

  const matched = ADMINISTRATIVE_TEMPLATES.filter((template) => {
    if (!isOfficialTemplateVerified(template)) return false;
    // Org filter
    if (options?.organization && options.organization !== 'all') {
      if (template.organization.toUpperCase() !== options.organization.toUpperCase()) {
        return false;
      }
    }

    // Category filter
    if (options?.category && options.category !== 'all') {
      if (template.category.toLowerCase() !== options.category.toLowerCase()) {
        return false;
      }
    }

    if (!normQuery) return true;

    const normId = normalizeVietnamese(template.id);
    const normName = normalizeVietnamese(template.name);
    const normTitle = normalizeVietnamese(template.title);
    const normDesc = normalizeVietnamese(template.description);
    const normCat = normalizeVietnamese(template.vietnameseCategory);
    const normOrg = normalizeVietnamese(template.organization);
    const normKeywords = template.keywords.map(normalizeVietnamese).join(' ');

    return (
      normId.includes(normQuery) ||
      normName.includes(normQuery) ||
      normTitle.includes(normQuery) ||
      normDesc.includes(normQuery) ||
      normCat.includes(normQuery) ||
      normOrg.includes(normQuery) ||
      normKeywords.includes(normQuery)
    );
  });

  // Prioritize TVCI official operational templates first, then other verified organizations
  const orgRank = (template: AdministrativeTemplate): number => {
    if (template.organization === 'TVCI') {
      return template.id === 'tvci-sample' ? 1 : 0;
    }
    if (template.organization === 'IEMM') return 2;
    if (template.organization === 'TKV') return 3;
    if (template.organization === 'DANG') return 4;
    return 5;
  };

  return matched
    .map((template, index) => ({ template, index }))
    .sort((a, b) => {
      const rankDiff = orgRank(a.template) - orgRank(b.template);
      return rankDiff !== 0 ? rankDiff : a.index - b.index;
    })
    .map((entry) => entry.template);
}

export const searchAdministrativeTemplates = searchTemplates;
