export const TERMS_VERSION = '2026-10-02-v1';

export const TERMS_COPY = {
  version: TERMS_VERSION,
  title: 'Cam kết quyền riêng tư, dữ liệu và Điều kiện sử dụng',
  paragraphs: [
    'TVCI DocMaster được thiết kế theo nguyên tắc tôn trọng quyền riêng tư và quyền kiểm soát dữ liệu của người dùng. Ứng dụng không yêu cầu và không chủ động thu thập họ tên, email, số điện thoại, địa chỉ, ngày sinh, giới tính hoặc thông tin định danh cá nhân khác để tạo tài khoản. Người dùng chỉ cần tên đăng nhập và mật khẩu; khuyến nghị không dùng họ tên thật, email hoặc số điện thoại làm tên đăng nhập.',
    'Nội dung văn bản do người dùng soạn thảo, chỉnh sửa, chuẩn hóa hoặc tạo với sự hỗ trợ của AI được lưu trữ trong cơ sở dữ liệu nội bộ riêng biệt theo tài khoản người dùng trên hệ thống máy chủ TVCI (PostgreSQL self-hosted). Người dùng cũng có thể xuất tệp DOCX về máy cá nhân bất cứ lúc nào.',
    'Kho lưu trữ nội bộ hỗ trợ lưu trữ Văn bản, Thư viện mẫu cá nhân, Tri thức và Tài liệu tham khảo. Người dùng sở hữu và toàn quyền kiểm soát các tài liệu này; dữ liệu được cô lập theo tài khoản cá nhân và chỉ người dùng mới có quyền truy cập, chỉnh sửa hoặc xóa.',
    'Nhóm tác giả và đơn vị phát triển cam kết không chủ động xâm nhập, khai thác hoặc sử dụng trái phép dữ liệu cá nhân hay nội dung văn bản của người dùng. Mọi cơ chế kỹ thuật tuân theo nguyên tắc quyền tối thiểu, dữ liệu tối thiểu và bảo mật tối đa cho người dùng.',
    'Phần mềm hiện đang trong giai đoạn phát triển và hoàn thiện. Các chức năng kiểm tra thể thức, chuẩn hóa và hỗ trợ bằng trí tuệ nhân tạo chỉ nhằm hỗ trợ công việc; người dùng chịu trách nhiệm kiểm tra tính chính xác, nội dung, căn cứ, thẩm quyền và tính phù hợp của văn bản trước khi sử dụng hoặc phát hành chính thức.',
  ],
  feedback: {
    heading: 'Góp ý, phản hồi lỗi và đề xuất cải tiến',
    author: 'Lương Xuân Hùng',
    phone: '0983565139',
    email: 'luongxuanhung2402@gmail.com',
  },
  acceptanceLabel: 'Tôi đã đọc, hiểu và chấp nhận Cam kết quyền riêng tư, dữ liệu và Điều kiện sử dụng nêu trên.',
} as const;
