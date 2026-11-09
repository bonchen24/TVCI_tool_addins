# Thiết kế Chi tiết: Tinh gọn UI/UX, Đón tiếp Người dùng & Tối ưu Giao diện Khách (Hướng A)

## 1. Mục tiêu và Lý do
- **Hiện trạng**: 
  - Vừa mở ứng dụng, sidebar bên trái lập tức hiển thị tab "Chuẩn hóa" với 31 cảnh báo lỗi màu đỏ/vàng trên nền mẫu mặc định đầy dấu ngoặc vuông `[...]`, gây quá tải nhận thức (cognitive overload), người dùng mới cảm thấy hoang mang không biết bắt đầu từ đâu.
  - Tài khoản khách (`khach`) vẫn hiển thị kết nối Google Drive riêng ở tab "Cá nhân", gây khó hiểu và không phù hợp với người dùng vãng lai.
  - Kích thước các nút ở Header (Lưu, Xuất DOCX) và thanh công cụ soạn thảo khá to, chiếm nhiều diện tích, font chữ giao diện chưa được tối ưu sắc nét.
- **Mục tiêu**:
  - Đón tiếp người dùng mới/khách bằng 3 lựa chọn tác vụ rõ ràng ngay khi mở tài liệu mới.
  - Không mở sẵn danh sách 31 lỗi khi chưa có lệnh của người dùng.
  - Phân tách rõ ràng tính năng của tài khoản Khách (Lưu trên máy / Tải DOCX, không hiển thị cấu hình Google Drive).
  - Tinh gọn font chữ (Inter), giảm kích cỡ nút bấm và thanh tiêu đề (tăng ~15% không gian cho trang A4).

---

## 2. Giải pháp Kỹ thuật Chi tiết (Hướng A)

### A. Màn hình đón tiếp (Welcome / Onboarding Card)
- Khi tài liệu chưa có nội dung hoặc vừa khởi tạo trang mới:
  - Hiển thị thẻ chọn tác vụ trung tâm ngay trên khổ giấy A4:
    1. **Chọn mẫu văn bản**: Mở tab Biểu mẫu bên trái (với danh mục chuẩn Nghị định 30).
    2. **Soạn thảo tự do**: Xóa mẫu trắng, đóng sidebar để người dùng tập trung gõ văn bản ngay.
    3. **Tải lên hoặc rà soát văn bản**: Hỗ trợ mở file DOCX hoặc dán nội dung để bắt đầu kiểm tra.
  - Khi người dùng đã bắt đầu gõ hoặc chọn mẫu, thẻ này tự động biến mất để nhường chỗ hoàn toàn cho trang giấy.

### B. Trạng thái Sidebar mặc định
- Khi tải trang lần đầu: Sidebar không tự động mở tab `audit` (tránh đập vào mắt 31 lỗi).
- Sidebar mở sẵn ở tab `templates` (Biểu mẫu) nếu người dùng chọn tạo văn bản theo mẫu, hoặc thu gọn để tối đa diện tích khổ giấy.
- Điểm chuẩn và nút kiểm tra thể thức nằm gọn gàng trên thanh StatusBar/Toolbar, chỉ quét chi tiết khi người dùng nhấn "Kiểm tra thể thức".

### C. Xử lý tài khoản Khách (`khach`) & Tab "Cá nhân"
- Nhận diện `user.username === 'khach'`.
- Tab "Cá nhân":
  - Đổi tiêu đề thành **"Lưu trên máy"** (hoặc chỉ hiển thị các bản thảo lưu trong LocalStorage và nút Tải file `.docx`).
  - Ẩn phần kết nối Google Drive token. Nếu người dùng nhấn "Đồng bộ đám mây", hiển thị popup nhẹ nhàng: *"Tính năng lưu đám mây yêu cầu tài khoản cá nhân. Bạn có muốn tạo tài khoản không?"*.

### D. Chuẩn hóa Typography & Kích thước Nút (Compact UI)
- **Font chữ UI**: Áp dụng font `Inter` cho toàn bộ thanh điều hướng, nút bấm, nhãn và modal.
- **Header**:
  - Chiều cao giảm từ 56px (`h-14`) xuống 44px (`h-11`).
  - Nút "Xuất DOCX": Chuyển sang kích thước compact `h-8`, font `text-xs font-semibold`, padding cân đối.
  - Nút "Lưu tài liệu": Đổi thành nút compact `h-8` kèm icon gọn gàng.
- **Toolbar soạn thảo**:
  - Cụm chọn Font/Size, In đậm, In nghiêng, Căn lề chuyển sang kích thước chuẩn `h-8`.
  - Icon kích thước 15px sắc nét, giảm padding thừa giữa các nhóm công cụ.
- **Sidebar**:
  - 5 tab công cụ ở đầu sidebar thu gọn chiều cao xuống `h-10` (`text-[11px]`).
  - Các card lỗi trong tab Chuẩn hóa hiển thị gọn gàng, có thể mở rộng (collapsible) để không choán hết màn hình.

---

## 3. Các bước Thực hiện (Kế hoạch hành động)
1. Cập nhật `EditorWorkspace.tsx`: Bổ sung Welcome/Onboarding card và điều chỉnh khởi tạo mặc định của sidebar.
2. Cập nhật `Sidebar.tsx`: Điều chỉnh tab "Cá nhân" cho user `khach` và tinh gọn typography/padding.
3. Cập nhật `Header.tsx` & `EditorToolbar.tsx`: Giảm chiều cao header xuống 44px, nút bấm compact `h-8`.
4. Chạy kiểm thử tự động (`pnpm --dir web_app test`, `pnpm --dir web_app lint`).
5. Rebuild container Docker production và kiểm tra thực tế trên `http://localhost:2350`.
