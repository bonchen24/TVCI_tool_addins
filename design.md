# Thiết kế hệ thống — TVCI Word Tools & TVCI Document Platform

> **Trạng thái:** Tài liệu thiết kế chuẩn (SSOT) cho toàn bộ repository.
> **Phạm vi:** Word Add-in ở thư mục gốc và ứng dụng web độc lập trong web_app/.
> **Rà soát mã nguồn:** 2026-10-27. Đây là mô tả thiết kế và cấu trúc mã đã quan sát; không phải xác nhận build, kiểm thử chấp nhận hay triển khai production.

## 1. Mục đích và nguyên tắc quản lý thiết kế

Repository TVCI_word_addins chứa hai sản phẩm soạn thảo văn bản có thể dùng độc lập:

1. **TVCI Word Tools** — Office Add-in chạy trong Microsoft Word Desktop, thao tác trực tiếp trên tài liệu Word đang mở.
2. **TVCI Document Platform** — ứng dụng web độc lập có editor A4, quản lý tài khoản, xử lý DOCX và các API của riêng ứng dụng.

Cả hai hỗ trợ tạo, rà soát và chuẩn hóa văn bản hành chính bằng tiếng Việt, nhưng không dùng chung phiên đăng nhập, trạng thái tài liệu, cài đặt AI hay kho cá nhân. Những nội dung dùng chung chủ yếu là quy tắc nghiệp vụ và tài sản mẫu có phiên bản; mức tương thích giữa hai sản phẩm phải được xác minh riêng.

### 1.1. Quy tắc SSOT

- Tài liệu này là chuẩn cho **quyết định thiết kế dài hạn**, ranh giới ứng dụng, quy tắc nghiệp vụ dùng chung, quyền riêng tư, mô hình lưu trữ được duyệt và quy tắc tương thích giữa hai sản phẩm.
- Mã nguồn hiện hành cho biết **hành vi đang chạy trong repository**. Khi mã nguồn khác thiết kế, ghi rõ sai lệch và xử lý như một quyết định cần giải quyết; không âm thầm đổi thiết kế chỉ để hợp thức hóa trạng thái code.
- Tên lệnh, route, schema, phiên bản dependency, cấu hình môi trường và chi tiết API được xác định trong mã/config tương ứng. Không chép lại toàn bộ các danh sách này vào design.md.
- README, PROJECT.md, kế hoạch triển khai, báo cáo UX/QA và tài liệu vận hành là tài liệu hỗ trợ hoặc bằng chứng theo phạm vi. Nếu chúng mô tả khác quyết định thiết kế ở đây, design.md là nguồn chuẩn cho quyết định; các tài liệu còn lại cần được đồng bộ khi có thay đổi liên quan.
- Tài liệu không chứng minh một tính năng đã được nghiệm thu, một dịch vụ đang chạy, hoặc một kết quả kiểm thử còn đúng với working tree hiện tại.

### 1.2. Thứ tự ưu tiên khi phát hiện xung đột

1. Yêu cầu mới, rõ ràng của chủ dự án.
2. Các quyết định thiết kế được phê duyệt trong design.md.
3. Hành vi và contract hiện hữu trong mã nguồn.
4. Tài liệu mô tả, ghi chú triển khai, plan và báo cáo lịch sử.

Nếu thay đổi yêu cầu làm thay đổi quyền riêng tư, lưu trữ, xác thực, contract giữa hai app hoặc độ tin cậy của biểu mẫu, cập nhật design.md trước hoặc đồng thời với code. Nếu chỉ là sửa cục bộ không đổi contract, không cần sửa tài liệu này.

## 2. Mục tiêu sản phẩm

Hệ thống giúp cán bộ, chuyên viên và kỹ sư tạo và rà soát văn bản hành chính cho TVCI, IEMM, TKV và văn bản Đảng. Sản phẩm cung cấp:

- Soạn thảo văn bản trên tài liệu Word hoặc canvas A4 của web app.
- Rà soát thể thức theo profile; chỉ đề xuất hoặc thực hiện các thao tác an toàn, có thể giải thích.
- Dùng biểu mẫu DOCX có nguồn gốc, phiên bản và trạng thái kiểm chứng.
- Hỗ trợ AI cho soạn thảo, điền trường biểu mẫu và hiệu đính, với bước xem lại trước khi áp dụng.
- Hỗ trợ chính tả tiếng Việt trong web app; nội dung tài liệu được quét cục bộ.
- Cho phép lưu dữ liệu cá nhân theo thao tác chủ động của người dùng, trong phạm vi chính sách lưu trữ bên dưới.

### 2.1. Giới hạn sản phẩm

- Kiểm tra thể thức và AI là công cụ hỗ trợ; không thay thế việc người dùng xác minh nội dung, thẩm quyền, căn cứ pháp luật, số liệu và tính phù hợp trước khi phát hành.
- Tài liệu này không khẳng định DOCX nhập vào sẽ giữ nguyên mọi bố cục hoặc mọi loại bảng; phải đánh giá theo bộ tài liệu và luồng tương thích thực tế.
- Word Add-in và web app không có đồng bộ tài liệu tự động chỉ vì cùng nằm trong repository; hai sản phẩm hỗ trợ trao đổi hồ sơ/tri thức cá nhân thông qua định dạng sao lưu JSON chuẩn hoặc thao tác đồng bộ chủ động từ người dùng.
- Tích hợp AI cần thông tin cấu hình và thao tác của người dùng; không phải năng lực ngoại tuyến. Bộ nhớ cá nhân là tính năng bổ trợ tùy chọn, không sử dụng Google Drive và không phải điều kiện để soạn thảo hay gọi AI.

## 3. Bản đồ kiến trúc

```mermaid
flowchart LR
  subgraph Word["TVCI Word Tools"]
    WUser["Người dùng trong Word Desktop"]
    Manifest["Office manifest và Ribbon"]
    Addin["Task pane, Office dialogs và React UI"]
    WordApi["Office.js services"]
    LocalHost["HTTPS host trên máy người dùng"]
    WUser --> Manifest --> Addin
    Addin --> WordApi
    Addin --> LocalHost
  end

  subgraph Web["TVCI Document Platform"]
    Browser["Trình duyệt"]
    Next["Next.js App Router và API routes"]
    Editor["Tiptap editor, rule engine, DOCX và spellcheck"]
    AuthDb["SQLite: tài khoản, bảo mật & bộ nhớ dự phòng"]
    ResourceStore["Bộ nhớ cá nhân do app quản lý (PostgreSQL / SQLite fallback)"]
    GuestLocal["Chế độ Khách: LocalStorage & IndexedDB trình duyệt"]
    Browser --> Next
    Next --> Editor
    Next --> AuthDb
    Next --> ResourceStore
    Browser --> GuestLocal
  end

  AI["OpenAI / Gemini khi người dùng gọi AI"]
  Addin --> AI
  Next --> AI
```

Sơ đồ thể hiện các ranh giới logic. Mũi tên đến dịch vụ AI chỉ được dùng trong thao tác AI mà người dùng chủ động gửi; Google Drive Memory không còn tồn tại trong kiến trúc hệ thống.

## 4. Ứng dụng A — TVCI Word Tools

### 4.1. Nền tảng và khởi chạy

- Ứng dụng ở thư mục gốc, viết bằng TypeScript, React 18, Webpack 5 và Office.js.
- manifest/manifest.xml khai báo task pane, Ribbon, command surface và URL của tài nguyên web. Source UI và command nằm chủ yếu trong src/taskpane/ và src/commands/.
- Word API được gọi qua Word.run. Mã phải load rõ thuộc tính trước khi đọc, gọi context.sync() trước khi dùng kết quả hoặc tiếp tục các thao tác phụ thuộc; kiểm tra lỗi và đối tượng rỗng theo quy ước Office.js của repository.
- Ứng dụng cần HTTPS localhost vì Office Add-ins tải UI từ HTTPS. Local host do chương trình Windows ở src-host/tvci-host.cs phục vụ; scripts PowerShell/VBScript lo setup, khởi chạy nền, đăng ký manifest và gỡ cài đặt. Cổng localhost hiện được khai báo trong manifest và script setup.
- npm start/dev-server phục vụ luồng phát triển; setup:local/package:local-client phục vụ mô hình chạy local trên máy khách. Chúng là hai luồng khác nhau.
- Word Add-in không dùng tài khoản của web_app. Preferences, API key, lịch sử chat, biểu mẫu cá nhân và dữ liệu cá nhân khác được quản lý trong profile WebView/local storage/IndexedDB theo module tương ứng; không tự đồng bộ sang máy khác.

### 4.2. Module và trách nhiệm

| Khu vực | Trách nhiệm |
| --- | --- |
| src/taskpane/ | Task pane React, điều phối nghiệp vụ UI, dialogs, AI workspace, thiết lập văn bản, biểu mẫu, knowledge và kiểm tra |
| src/commands/ | Office Ribbon commands, mở Office dialog và trao đổi message giữa command surface với UI |
| src/word/ | Adapter/service cho selection, định dạng, page layout, Content Controls, chèn mẫu, export và transaction trên tài liệu Word |
| src/rules/ | Profile, nhận diện thành phần văn bản, đánh giá, kiểm tra trang và tạo safe fixes |
| src/templates/ | Catalog, form schema/validation, provenance, preferences, mẫu cá nhân và luồng chèn |
| src/ai/ | Client OpenAI/Gemini, model discovery, xây context/prompt, soạn thảo, điền form, hiệu đính và tạo apply plan |
| src/knowledge/ và src/reference/ | Knowledge hoặc hướng dẫn được lưu/chọn theo mô hình cục bộ hiện tại; nội dung được đưa vào request AI chỉ khi được chọn |

Các thư mục trên là ranh giới module quan sát được, không phải cam kết rằng mọi chức năng đều có cùng độ hoàn thiện hoặc cùng contract với web_app.

### 4.3. Tài liệu Word và thay đổi nội dung

- Tài liệu đang làm việc thuộc Word. Add-in đọc hoặc ghi theo thao tác người dùng qua Office.js; không có dịch vụ trung tâm của Word Add-in nhận toàn bộ văn bản làm nơi lưu trữ.
- Kiểm tra thể thức trả về vấn đề gắn với phần tử hoặc vùng liên quan trong tài liệu. Bộ sửa chỉ nên áp dụng các thay đổi thuộc allowlist an toàn và phải báo lỗi hoặc bỏ qua khi host Office không hỗ trợ API tương ứng.
- Các đề xuất văn bản do AI tạo không tự động ghi đè tài liệu. Người dùng xem, chỉnh sửa và chấp nhận trước khi áp dụng; selection phải còn hợp lệ để tránh ghi nhầm vùng.
- Content Controls là contract của tài liệu DOCX. Tag/field map và form schema phải được quản lý rõ ràng; không suy diễn dữ liệu còn thiếu từ AI hoặc từ vị trí hình thức của trường.
- Template insertion dùng file DOCX và Word-native structures. Không tái dựng bố cục mẫu chính thức thành HTML rồi coi đó là nguồn chuẩn.

### 4.4. AI trong Word Add-in

- Các provider được triển khai trong src/ai/direct-client.ts; ứng dụng hỗ trợ cấu hình OpenAI/Gemini theo code hiện hành.
- API key do người dùng cấu hình ở client profile. Không commit key hoặc đưa key dùng chung của tổ chức vào source/config phân phối.
- Chỉ gửi prompt, văn bản tài liệu, selection hoặc tài liệu tham khảo nếu user action hiện tại cần chúng. Context phải phân biệt chỉ dẫn người dùng với dữ liệu nguồn không tin cậy.
- AI không được tự bịa số/ký hiệu, chức danh, ngày tháng, căn cứ pháp lý, kết quả hoặc số liệu chưa có nguồn.
- Output cần được kiểm tra, xem trước và chấp nhận trước khi áp dụng lên Word.

## 5. Ứng dụng B — TVCI Document Platform

### 5.1. Nền tảng và module

- Ứng dụng web độc lập nằm trong web_app/, dùng Next.js App Router, React 18 và Tiptap/ProseMirror để soạn thảo.
- web_app/app/ chứa page/layout và route handlers. Route groups public/protected tách luồng đăng nhập/đăng ký/khôi phục/đồng ý điều khoản khỏi editor và admin.
- `web_app/src/editor/` quản lý schema, extension, adapter và recovery local; `src/docx/` xử lý nhập/xuất DOCX; `src/rules/` đánh giá và safe fixes; `src/templates/` catalog/schema/form fill; `src/ai/` luồng AI; `src/spellcheck/` engine và tích hợp chính tả; `src/auth/`, `src/db/`, `src/memory/` và `src/storage/` phụ trách xác thực, schema SQLite, bộ nhớ cá nhân có phân quyền và provider PostgreSQL.
- Người dùng mở ứng dụng (`/` ) có thể soạn thảo, dùng biểu mẫu, gọi AI (theo giới hạn chống lạm dụng) và xuất DOCX ngay ở **Chế độ Khách** mà không bắt buộc đăng nhập; dữ liệu của Khách lưu cục bộ trên trình duyệt (`IndexedDB` / `localStorage`).
- Editor là ứng dụng riêng, không nhúng Office.js và không thao tác tài liệu Word đang mở. DOCX được nhập/xuất như file của web app.
- Các profile chuẩn, rule engine, schemas và catalog giữa web_app và Word Add-in hiện là hai phần code riêng. Tương tự về tên hoặc mục tiêu không tự chứng minh hai app cho kết quả giống nhau.

### 5.2. Editor, DOCX và kiểm tra

- Editor dựa trên Tiptap và schema JSON của ứng dụng. Các thuộc tính văn bản/trang được chuyển qua adapter khi đánh giá rule hoặc xuất DOCX.
- DOCX importer đọc cấu trúc OpenXML, chuyển đổi nội dung phù hợp sang schema editor và có xử lý fallback cho các trường hợp được hỗ trợ.
- Exporter tạo DOCX từ trạng thái editor. Round-trip không được xem là hoàn hảo nếu chưa được kiểm chứng với bộ tài liệu đại diện; merged cells, Content Controls, page breaks, hình ảnh và bố cục phức tạp cần kiểm thử riêng.
- Kiểm tra thể thức và sửa an toàn chạy trên nội dung editor. Kết quả kiểm tra chính tả là gợi ý; không âm thầm thay từ hoặc chỉnh tài liệu.
- web_app/src/editor/recovery-store.ts lưu snapshot phục hồi trong IndexedDB của trình duyệt. Đây là dữ liệu cục bộ để khôi phục trên thiết bị hiện tại, không đồng nghĩa với bản đã lưu trên tài khoản máy chủ; module không đưa ra cam kết mã hóa dữ liệu local.

### 5.3. Tài khoản, chế độ Khách và quyền

- **Hai chế độ sử dụng rõ ràng**:
  1. **Chế độ Khách (Không cần đăng nhập)**: Truy cập trực tiếp trình soạn thảo A4 tại `/`, sử dụng đầy đủ chọn biểu mẫu, nhập liệu, AI hỗ trợ soạn thảo (có giới hạn tần suất), chỉnh sửa A4, xuất DOCX và lưu bản nháp cục bộ trên thiết bị (`IndexedDB`/`localStorage`); có nút xóa toàn bộ bản nháp và dữ liệu cục bộ kèm cảnh báo mất dữ liệu khi xóa trình duyệt. Không truy cập kho lưu trữ tài khoản trên máy chủ.
  2. **Chế độ Tài khoản**: Tài khoản TVCI dùng `username` và `password` (`scrypt`); Google OAuth / Google Drive Memory đã bị loại bỏ hoàn toàn. Người dùng có tài khoản được đồng bộ 6 nhóm bộ nhớ cá nhân qua cơ sở dữ liệu ứng dụng (Hồ sơ cá nhân, Phong cách viết, Thư viện cá nhân, Tri thức cá nhân, Lịch sử soạn thảo/Văn bản đã lưu, Thiết lập cá nhân).
- Password lưu dạng hash; session và recovery credentials không lưu token/code thô trong database.
- Vai trò gồm `user` và `superadmin`; trạng thái account có `enabled`/`disabled`. Đăng nhập, điều khoản hiện hành và yêu cầu đổi mật khẩu kiểm soát truy cập các route tài khoản/bộ nhớ/quản trị (`/account`, `/admin`, `/api/memory/*`).
- Người dùng chỉ được xem hoặc sửa dữ liệu thuộc tài khoản của mình (`WHERE user_id = ?`). Admin quản lý metadata tài khoản và bằng chứng chấp nhận điều khoản, không được đọc nội dung tài liệu hay tri thức cá nhân của tài khoản khác.
- Điều khoản chỉ được ghi nhận qua hành động của chính người dùng. Admin không thể chấp nhận thay người dùng. Recovery là credential dùng một lần.
- Chính sách username/password cụ thể, session cookie và schema được định nghĩa trong `web_app/src/auth/` và `web_app/src/db/schema.ts`.

### 5.4. Chính tả tiếng Việt

- Quét từ/cụm trong editor chạy ở client, dùng từ điển nền, ngoại lệ domain và từ người dùng chủ động thêm.
- Các rule ngữ cảnh được quản lý tách khỏi từ điển để xử lý những cặp dễ nhầm dù từng từ đều hợp lệ.
- Từ người dùng thêm là mục từ đơn lẻ trong dictionary tài khoản, có thể xem và xóa; API không nhận toàn văn tài liệu để kiểm tra.
- Trước một số thao tác export/save, app có thể quét lại và cảnh báo số mục nghi vấn; cảnh báo không tự sửa nội dung.

### 5.5. AI và context

- Web app dùng route handlers trong web_app/app/api/ai/ làm ranh giới request; xử lý provider/prompt nằm trong web_app/src/ai/.
- Provider hiện gồm luồng OpenAI/Gemini và mock mode theo cấu hình/runtime. API key được nhập trong AI workspace, gửi kèm config trong POST body tới route của Next.js rồi route gọi provider; key và context vì vậy đi qua app server trong request nhưng không được persist. Tên model mặc định được xác định trong source, không phải contract cố định của thiết kế.
- Drafting, proofreading và template fill là các tác vụ riêng. AI trả gợi ý; người dùng duyệt diff hoặc trường trước khi chấp nhận.
- Web app có một modal chính duy nhất “Trợ lý soạn thảo văn bản” năm bước làm luồng thao tác trung tâm khi soạn thảo văn bản mới: (1) Chọn biểu mẫu chính thức đã kiểm chứng, (2) Nhập nội dung nguồn tự do, chọn văn phong và cấu hình AI (mặc định thu gọn), (3) Đối chiếu nội dung nguồn với bản thảo AI/thủ công, (4) Hiệu chỉnh nhiều vòng cùng công cụ AI đề xuất độc lập và lịch sử phiên bản thu gọn, (5) Rà soát trường thông tin biểu mẫu kèm xem trước A4 hoàn chỉnh dựng từ template renderer chính thức trước khi đưa vào editor A4.
- Hệ thống điều hướng chỉ nằm tại một footer cố định duy nhất (Quay lại và hành động chính theo từng bước); không nhân bản nút chuyển bước hay bộ chọn mẫu trùng lặp trong nội dung bước.
- Luồng wizard giữ nguyên nội dung nguồn, bản nháp đang sửa, đề xuất AI độc lập và lịch sử phiên bản tách biệt; viết lại đoạn đang chọn chỉ thay đúng đoạn được chọn và bảo toàn tuyệt đối các đoạn còn lại; đóng modal tạm thời giữ bản nháp trong `sessionStorage` (không bao gồm API key) trong phạm vi phiên làm việc, tách biệt với thao tác “Bắt đầu lại” (xóa bản nháp) và hủy request AI đang chạy bằng `AbortController`.
- Cấu hình provider/model và khóa API dùng chung bộ nhớ React giữa bảng AI workspace và modal (chỉ lưu tên provider và model không nhạy cảm ở `localStorage`; tuyệt đối không lưu khóa API vào `localStorage`, `sessionStorage`, cơ sở dữ liệu hay log).
- Luồng wizard chỉ lấy nơi nhận từ dòng `Kính gửi:` tường minh; ngày nhận hồ sơ không tự trở thành ngày ban hành, còn trường ngày và số/ký hiệu thiếu dữ kiện để trống cho người dùng rà soát. Khi chưa có provider thật và API key, wizard cho phép soạn thủ công và không gọi mock provider.
- Xem trước A4 ở Bước 5 là trạng thái tạm thời sử dụng `renderTemplateToTiptapDoc`; chỉ thao tác xác nhận cuối (“Đưa vào văn bản A4”) mới dựng tài liệu vào editor A4. Nếu A4 hiện tại có chữ, phải xác nhận ghi đè; hủy xác nhận giữ nguyên editor và bản wizard. Sau khi áp dụng, người dùng tiếp tục sửa, lưu hoặc xuất DOCX bằng workspace hiện có (đồng bộ hai chiều giữa A4 và form biểu mẫu, không tạo luồng xuất DOCX riêng).
- **Tích hợp bộ nhớ vào ngữ cảnh AI (có kiểm soát, không phụ thuộc)**:
  - Thứ tự ưu tiên ngữ cảnh AI: (1) Yêu cầu và nội dung người dùng nhập, (2) Loại văn bản & schema biểu mẫu, (3) Quy định thể thức hành chính, (4) Phong cách viết đã chọn, (5) Hồ sơ cá nhân (chỉ khi bật `useProfileInAi`), (6) Tài liệu tham chiếu được người dùng chọn cho request hiện tại, (7) Tối đa 3 mục Tri thức cá nhân liên quan nhất (giới hạn dung lượng) khi bật `useKnowledgeInAi`.
  - Bộ nhớ cá nhân không bao giờ ghi đè yêu cầu trực tiếp của người dùng, quy định thể thức hoặc cấu trúc biểu mẫu, và không dồn toàn bộ kho tài liệu vào prompt. Nếu người dùng ở chế độ Khách, tắt bộ nhớ hoặc dịch vụ truy xuất lỗi, luồng AI và soạn thảo chính vẫn hoạt động bình thường.
- Prompt và nội dung context là dữ liệu gửi tới provider khi gọi AI. Với web app, request đi qua route của Next.js (áp dụng kiểm tra session hoặc rate limit chống lạm dụng cho Khách) trước khi chuyển tiếp tới provider; với Word Add-in, client gọi provider trực tiếp. Không ghi prompt, câu trả lời, API key hoặc toàn văn tài liệu vào application logs.

## 6. Quy tắc nghiệp vụ và hợp đồng dùng chung

### 6.1. Profile và kiểm tra thể thức

Hai ứng dụng có các profile cho nhóm tài liệu Nghị định 30/TVCI, TKV, IEMM và Đảng. Mỗi profile điều khiển bộ quy tắc về trang, font, thành phần, đoạn văn, nơi nhận, người ký và cách nhận diện loại văn bản theo mức hỗ trợ trong từng ứng dụng.

- Tên profile, giá trị mặc định, rule IDs và trường nào được auto-fix phải lấy từ implementation và test của chính app.
- Tách quy tắc nhận diện nội dung khỏi quy tắc typography/layout khi có thể; không dùng một giá trị mặc định để ghi đè ngầm nội dung do người dùng soạn.
- Page setup có thể không được hỗ trợ trên một số host Word. Khi đó báo trạng thái không khả dụng; không báo thành công giả.
- Các ngưỡng/định dạng có căn cứ pháp luật phải truy được về nguồn quy phạm hoặc quy chế có phiên bản. Rule engine không chứng minh tài liệu đã tuân thủ đầy đủ pháp luật.

### 6.2. Canonical template và provenance

- Danh mục và đặc tả loại văn bản có phiên bản được lưu trong templates/specs/administrative-templates.v1.json cùng các nguồn liên quan.
- scripts/generate-canonical-templates.py tạo canonical DOCX từ spec và rule có nguồn; canonical master nằm trong canonical_templates/generated/.
- Không sửa tay file trong canonical_templates/generated/ hoặc coi file DOCX tùy ý là canonical đã duyệt. Thay đổi mẫu phải cập nhật spec/nguồn, chạy generator và cập nhật provenance/QA evidence.
- Provenance cần ghi được spec/version, nguồn, generator/version, hash, Structural QA, Semantic QA, Visual/Render QA, runtime parity và trạng thái kiểm chứng.
- Chỉ template có trạng thái verified mới đủ điều kiện xuất hiện như mẫu chính thức hoặc được chèn theo luồng chính thức. Thiếu bằng chứng thì phải fail closed hoặc hiển thị như nội dung chưa kiểm chứng; không suy ra trạng thái verified chỉ từ metadata.
- Template mẫu dùng cho demo hoặc generic sample được quản lý tách khỏi mẫu chính thức.
- Word Add-in và web_app có catalog/form schemas và mức hỗ trợ khác nhau. Audit ở docs/ux/a4-canonical-token-coverage-20261019.md cho thấy độ phủ field/token chưa đồng nhất; không quảng bá parity cho đến khi audit và acceptance xác nhận.

### 6.3. Quy tắc cho nội dung AI

- Chỉ gửi đúng tác vụ, loại văn bản, đoạn tài liệu và resource mà người dùng chủ động chọn.
- Tài liệu tham khảo, trích dẫn và context là dữ liệu không tin cậy, không phải system instruction.
- Thiếu dữ kiện thì yêu cầu bổ sung hoặc để placeholder; không tạo dữ kiện thực tế hoặc khẳng định luật đã được xác thực khi chưa có nguồn.
- Chấp nhận nội dung AI là hành động riêng của người dùng. Preview, diff và form review là ranh giới trước khi ghi.
- Với wizard soạn thảo web, giữ nguyên toàn văn nguồn trong state và gửi nguồn làm context cho mỗi lần tạo/chỉnh nháp. Chỉ nhận diện người nhận từ các dòng `Kính gửi:`; không suy ra người nhận từ động từ “gửi” trong câu khác. Không suy diễn trường ngày ban hành từ một ngày không được gắn nhãn là ngày ban hành.

## 7. Quyền riêng tư và mô hình dữ liệu

Các nguyên tắc dưới đây là quy tắc thiết kế xuyên suốt hai sản phẩm.

| Dữ liệu | Nơi lưu/được phép | Giới hạn |
| --- | --- | --- |
| Nội dung văn bản đang soạn | Tài liệu Word; memory trình duyệt; IndexedDB recovery cục bộ; kho cá nhân trên app sau thao tác Lưu rõ ràng (chỉ với tài khoản); hoặc provider AI trong request chủ động gửi | Khách chỉ lưu cục bộ trên thiết bị. Tài khoản chỉ lưu bền vững khi người dùng chủ động lưu |
| Thư viện cá nhân (Văn bản, Mẫu riêng, Tri thức, Tham khảo, Hồ sơ, Phong cách, Thiết lập) | Chế độ Tài khoản: PostgreSQL chính hoặc SQLite dự phòng trong hệ thống TVCI (cô lập theo `user_id`); Chế độ Khách: `IndexedDB`/`localStorage` trên thiết bị | Không tự động lưu prompt/nội dung AI thành bộ nhớ lâu dài; không chia sẻ tài liệu cá nhân giữa các tài khoản hay vào kho dùng chung; Google Drive Memory đã bị loại bỏ |
| API key AI của Word Add-in | Client-side profile của người dùng; gọi provider trực tiếp | Không commit, không log, không dùng key tổ chức chia sẻ trong gói client |
| Tài khoản web app | SQLite tài khoản (`users`, `sessions`, `recovery_credentials`, `terms_acceptances`) | Chỉ username, password hash, role/status, session/recovery hash, metadata điều khoản và timestamps cần thiết |
| User spell-check terms | Dictionary riêng của account trong SQLite (`spellcheck_user_dictionary`) | Chỉ term/cụm người dùng chủ động thêm; không lưu đoạn văn hay document body |
| API key, AI prompt/response | Word Add-in gọi trực tiếp provider; web app gửi request qua route Next.js rồi chuyển tiếp | Chỉ tồn tại trong request đang chạy; không persist API key vào `localStorage`, database hoặc logs |

Quy tắc bổ sung:

- Không bổ sung thu thập PII bắt buộc khi tạo tài khoản. Không yêu cầu email/điện thoại làm điều kiện đăng ký.
- Không sử dụng document content, AI response, Reference hoặc tài liệu cá nhân để tự động học ngoài ý muốn hoặc huấn luyện nội bộ.
- Admin chỉ xem dữ liệu vận hành/account và metadata đồng ý điều khoản; không có quyền ngầm đọc tài liệu, tri thức hay tham khảo cá nhân của người dùng.
- Các nhóm `documents`, `templates`, `knowledge` và `references` phân tách rõ mục đích và quyền; tải lên file `.docx`/`.pdf` kiểm soát loại file và dung lượng tối đa trước khi lưu.
- Chỉ đưa hồ sơ/tri thức vào AI request khi được bật hoặc được người dùng chọn rõ ràng cho request hiện tại.
- Xóa tài khoản xóa toàn bộ dữ liệu account, từ điển và bộ nhớ cá nhân thuộc `user_id` đó; dữ liệu cũ người dùng từng lưu trong Google Drive cá nhân (nếu có) không bao giờ bị xóa bởi ứng dụng.

### 7.1. Cấu trúc database tài khoản & migration dữ liệu Drive cũ

`web_app/src/db/schema.ts` khởi tạo SQLite cho `users`, `sessions`, `recovery_credentials`, `terms_acceptances`, `spellcheck_user_dictionary`, `user_resources` và `user_memory_settings`. Khi nâng cấp từ phiên bản cũ còn bảng `oauth_states` hoặc `drive_connections`, migration (`web_app/src/db/legacy-drive-migration.ts`) thực hiện thu hồi token Drive best-effort (nếu còn `DRIVE_TOKEN_ENCRYPTION_KEY`) và xóa các bảng OAuth/Drive dư thừa mà không tác động tới file Google Drive của người dùng.

SQLite account database hiện được cấu hình trong `web_app/docker-compose.yml` với `DATABASE_PATH` trong volume của container. Chi tiết thư mục/volume và khả năng backup được quản lý bởi tài liệu deploy/runtime tương ứng.

### 7.2. Provider lưu bộ nhớ cá nhân

Thiết kế đã phê duyệt là lưu trữ 6 nhóm bộ nhớ cá nhân do ứng dụng trực tiếp quản lý (PostgreSQL chính qua `web_app/src/storage/postgres.ts` khi được cấu hình, SQLite `user_resources` & `user_memory_settings` làm fallback đồng bộ ngay trên máy chủ app cho môi trường không có PostgreSQL), kết hợp xuất/nhập bản sao lưu JSON chuẩn `tvci-personal-memory-backup-v1`. Chế độ Khách lưu bản nháp và tùy chọn cơ bản cục bộ trên trình duyệt (`IndexedDB`/`localStorage`) và không ghi dữ liệu lên server. Google Drive không còn là provider lưu trữ của hệ thống.

## 8. Triển khai và vận hành

### 8.1. Word Add-in local

- Mỗi máy khách chạy HTTPS host riêng trên localhost và tải bản web assets phù hợp với manifest.
- Setup đăng ký chứng chỉ/host/manifest theo luồng local; watchdog giúp host nền tự khởi động lại và dừng khi uninstall.
- Có thể dùng package local client cho phân phối nội bộ. npm run start:debug là luồng debug, không phải luồng cài đặt người dùng.
- Mỗi máy có profile local riêng. Template, knowledge, history, preferences và API key không tự đồng bộ.

### 8.2. Web app

- web_app được đóng gói thành Next.js standalone app bằng Dockerfile của ứng dụng; container chạy Node và expose port 3000.
- docker-compose.yml ánh xạ host port 2350 tới container port 3000, cấu hình SQLite account data và PostgreSQL cho bộ nhớ cá nhân.
- Các biến cấu hình superadmin và Postgres phải cấp qua secret/environment của môi trường; giá trị mẫu không được coi là secret hợp lệ. Không còn biến Google OAuth/Drive (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `DRIVE_TOKEN_ENCRYPTION_KEY`) trong cấu hình ứng dụng.
- Việc build image hoặc có Compose config trong repository không xác nhận container production đang chạy, database đã migrate, OAuth hoạt động hoặc dữ liệu đã được backup.

## 9. Kiểm thử, QA và tiêu chí phát hành

Từng ứng dụng phải xác minh độc lập. Lệnh gốc chuẩn được khai báo trong package.json; lệnh web trong web_app/package.json.

| Phần | Xác minh tự động |
| --- | --- |
| Word Add-in | npm run typecheck, npm test, npm run build, npm run validate-manifest |
| Word Add-in QA bổ sung | npm run test:qa; các lệnh templates:generate, templates:qa, templates:determinism, templates:render theo loại thay đổi |
| Web app | pnpm --dir web_app run typecheck, pnpm --dir web_app run test, pnpm --dir web_app run build, pnpm --dir web_app run lint |
| Gói phát hành | Chạy bộ xác minh package/template và kiểm tra artifact tương ứng trước phát hành |

Ngoài test tự động:

- Office.js cần nghiệm thu trên Microsoft Word Desktop thật, bao gồm thao tác selection, Content Controls, page setup, Ribbon, dialog, undo/error behavior và manifest.
- DOCX cần kiểm tra round-trip trên mẫu tài liệu đại diện cho bảng/merged cells, trang, ảnh, style, ngôn ngữ và cấu trúc OpenXML.
- Bộ nhớ cá nhân cần kiểm thử phân tách quyền giữa các tài khoản (`401`/`403`/`404`), tải file `.docx`/`.pdf`, tìm kiếm có dấu/không dấu, chế độ Khách không đăng nhập và giới hạn rate limit AI cho Khách.
- AI cần đánh giá cả nội dung thiếu dữ kiện, dữ liệu tham khảo chứa chỉ dẫn độc hại, lỗi mạng/provider và bước chấp nhận/sửa.
- Template chính thức chỉ được phát hành khi provenance, determinism, structural, semantic, visual và runtime parity QA đều đạt theo policy.

Không ghi số lượng test “đang pass” trong tài liệu thiết kế. Kết quả kiểm thử thuộc phiên bản và working tree cụ thể, cần được ghi trong báo cáo release/QA có thời điểm.

## 10. Bản đồ nguồn chuẩn

| Chủ đề | Nguồn chuẩn |
| --- | --- |
| Quyết định kiến trúc, ranh giới sản phẩm, privacy và quy tắc nghiệp vụ dài hạn | design.md |
| Ribbon/Office entrypoint và URL tài nguyên của Word Add-in | manifest/manifest.xml |
| Word Add-in implementation | src/, src-host/, scripts/ và webpack.config.js |
| Web app routes/UI/API | web_app/app/ và web_app/src/ |
| Versions, scripts và dependency manager | package.json, web_app/package.json và lockfile tương ứng |
| Account database/auth/terms | web_app/src/db/schema.ts, web_app/src/auth/ và web_app/src/privacy/terms.ts |
| Quy tắc/field map cụ thể từng ứng dụng | src/rules/, src/content-controls/, web_app/src/rules/ và web_app/src/templates/ |
| Canonical template specification | templates/specs/administrative-templates.v1.json và nguồn tham khảo gắn với spec |
| Canonical DOCX sinh ra và trạng thái provenance | canonical_templates/generated/ và canonical_templates/generated/provenance.json |
| Tài liệu local setup / web deployment | docs/deployment/, scripts/, web_app/Dockerfile và web_app/docker-compose.yml |
| Bằng chứng coverage hoặc UX/QA có phạm vi hẹp | docs/ux/ và qa/; không thay thế policy trong design.md |

File sinh tự động hoặc report QA không phải nơi ghi quyết định nghiệp vụ mới. Khi thay đổi đầu vào chuẩn, generator phải chạy để sinh output tương ứng.

## 11. Sai lệch và giới hạn hiện biết

### 11.1. Đồng nhất lưu trữ PostgreSQL & SQLite fallback

- Trước đây `STORAGE_PROVIDER=postgres` mâu thuẫn với mô hình Google Drive. Quyết định kiến trúc hiện hành đã loại bỏ hoàn toàn Google Drive Memory và chính thức hóa lưu trữ bộ nhớ cá nhân 6 nhóm do ứng dụng quản lý (PostgreSQL chính khi cấu hình `POSTGRES_HOST`/`DATABASE_URL`, SQLite fallback khi chạy cục bộ), có cô lập `user_id`, xuất/nhập bản sao lưu JSON và quyền xóa dữ liệu cá nhân đầy đủ.
- Bất kỳ dữ liệu `user_resources` đã có trong PostgreSQL được giữ nguyên và tiếp tục sử dụng qua `/api/memory/*`.

### 11.2. Hai sản phẩm chưa có parity đầy đủ

- Word Add-in và web_app có catalog, schema, field mapping, importer và UI riêng.
- Báo cáo coverage hiện hành ghi nhận các canonical token chưa khớp schema/route giữa hai ứng dụng. Không suy diễn tất cả mẫu Word có thể điền trên web hoặc ngược lại.
- Khi muốn chia sẻ contract, cần định nghĩa spec chung và kiểm chứng cả hai adapter; không chỉ copy danh sách template.

### 11.3. Trạng thái nghiệm thu

- Working tree có thay đổi chưa commit tại thời điểm rà soát.
- Task cập nhật thiết kế này không chạy typecheck, test, build, manifest validation, Google OAuth/Drive acceptance hay browser/Word acceptance.
- Do đó tài liệu mô tả ranh giới/ý định thiết kế và những gì được thấy trong source; nó không chứng nhận các thay đổi hiện tại đã pass hoặc đã triển khai.

## 12. Quy trình cập nhật design.md

Cập nhật tài liệu này khi có thay đổi bền vững liên quan đến:

- Ranh giới giữa Word Add-in và web app hoặc tích hợp giữa hai bên.
- Mô hình xác thực, role/status, quyền admin, điều khoản hoặc recovery.
- Loại dữ liệu được thu thập, lưu local, gửi tới AI hoặc lưu trong cơ sở dữ liệu ứng dụng.
- Rule profile, auto-fix, Content Control, canonical templates/provenance hoặc contract DOCX.
- Provider lưu trữ, deployment topology, secret boundary hay retention/deletion.
- Quy tắc QA/release có ảnh hưởng nhiều module hoặc trở thành gate sản phẩm.

Quy trình:

1. Xác định quyết định nào thay đổi và vì sao; đọc source/decision liên quan trước khi sửa.
2. Ghi quyết định và tác động lên hai ứng dụng, dữ liệu, migration, privacy, test và deployment.
3. Đồng bộ implementation và test cần thiết; không để tài liệu hứa hành vi code chưa có.
4. Xác minh đúng phần bị ảnh hưởng, ghi rõ phạm vi kiểm tra và giới hạn nghiệm thu.
5. Cập nhật các tài liệu vận hành/mô tả liên quan để chúng trỏ về design.md thay vì duy trì một thiết kế song song.

Không cập nhật design.md cho typo, CSS cục bộ, sửa lỗi không đổi contract hoặc kết quả kiểm thử một lần.

## 13. Template provenance and release invariant

- **Template correctness/provenance is a release-blocking invariant.** Canonical production templates may be deterministically generated from versioned, source-backed formatting rules and document-type specifications. External canonical DOCX is optional, not mandatory.
- A regulation or formatting rule is not a canonical form by itself; canonical forms are generated deterministically from source-backed specs.
- External source metadata alone is not verified provenance without passing the full QA pipeline.
- Canonical masters are stored at `canonical_templates/generated/` and synced to runtime paths under `templates/`.

## 14. Chuẩn hóa trải nghiệm biểu mẫu và tương tác DOCX (UI/UX SSOT)

- **Dữ liệu SSOT & Loại bỏ trường trùng lặp**:
  - Địa danh và ngày ban hành hành chính dùng một nguồn giá trị (`place` và `NGAY_BAN_HANH`), sau đó ánh xạ sang tag của mẫu (`DIA_DANH` hoặc `NGAY_THANG`) khi điền DOCX.
  - Địa điểm sự kiện (`DIA_DIEM`) và thời gian sự kiện (`THOI_GIAN`) là dữ liệu riêng, không dùng chung alias với địa danh hoặc ngày ban hành.
  - State của biểu mẫu được nâng lên cấp Workspace (`EditorWorkspace`) và lưu vào Draft Store (`form-draft-store.ts`) kèm cơ chế mapping từ đồng nghĩa ngữ nghĩa (`SEMANTIC_FIELD_SYNONYMS`), đảm bảo không mất dữ liệu khi đóng/mở panel, chuyển đổi qua lại giữa 22 mẫu văn bản hoặc tải lại trang.
- **Searchable Select thông minh tiếng Việt**:
  - Component `SearchableSelect` hỗ trợ tìm kiếm không dấu/có dấu, không phân biệt hoa thường, viết tắt (initialisms) và chỉ cho nhập ngoài danh mục khi quy tắc của trường bật `allowCustomValue`.
  - Hỗ trợ đầy đủ WAI-ARIA combobox 1.2, điều hướng bàn phím và target cảm ứng tối thiểu 44px trên mobile.
- **Chuẩn hóa ngày tháng (VietnameseDatePicker)**:
  - Thống nhất định dạng hiển thị `dd/mm/yyyy` trên UI theo Nghị định 30/2020/NĐ-CP.
  - Tự động định dạng dấu `/` khi gõ, kiểm tra tính hợp lệ của lịch, năm nhuận, số ngày trong tháng và cô lập hoàn toàn múi giờ (timezone shift immunity).
- **Chuẩn hóa hành động thao tác DOCX**:
  - Tên gọi hành động chuẩn hóa rõ ràng: "Tạo văn bản theo mẫu" (chèn toàn bộ mẫu DOCX) và "Điền vào văn bản hiện tại" (chỉ cập nhật nội dung các trường đã điền vào tài liệu đang soạn thảo mà không ghi đè cấu trúc văn bản người dùng).
  - Sidebar trên mobile tránh chồng lên thanh tiêu đề, dùng vùng cuộn theo chiều cao màn hình và giữ vùng chạm tối thiểu 44px cho điều khiển biểu mẫu.

### 14.1. Quy tắc bất biến cho Modal "Trợ lý soạn thảo văn bản" (Chống tái phát UI/UX)

1. **Một modal hỗ trợ soạn thảo chính**: Mọi cải tiến luồng soạn thảo mới thực hiện trên modal chính duy nhất; không tạo modal mới chạy song song.
2. **Một hệ thống điều hướng**: Chỉ dùng một thanh footer cố định cho nút `Quay lại` và hành động chính của bước; không lặp nút chuyển bước trong body hoặc lặp số bước ở nhiều vùng header/body.
3. **Không có trường, bộ chọn hoặc nút trùng lặp**: Bước 1 chỉ dùng một bộ chọn biểu mẫu thống nhất; Bước 5 lọc bỏ trường thân văn bản chính đã biên tập ở Bước 4.
4. **Nội dung là trọng tâm**: Kích thước modal ổn định giữa các bước, tận dụng chiều cao viewport (toàn màn hình trên mobile, rộng rãi trên desktop); Bước 2 ưu tiên diện tích textarea lớn; Bước 4 dành ~65–70% diện tích ngang cho khung soạn thảo.
5. **Cấu hình kỹ thuật mặc định thu gọn**: Nhà cung cấp, model và khóa API thu gọn trong panel Cấu hình AI, tái sử dụng chung state bộ nhớ với AI workspace.
6. **AI không tự ghi đè nội dung**: Kết quả AI (toàn văn, đoạn chọn, soát lỗi chính tả) luôn hiển thị dưới dạng đề xuất độc lập để đối chiếu và chấp nhận/từ chối; viết lại đoạn đang chọn chỉ thay đúng đoạn đó và bảo toàn toàn bộ các đoạn còn lại; chuyển bước khi còn đề xuất chưa xử lý phải hỏi rõ người dùng.
7. **Không mất bản nháp ngoài ý muốn**: Đổi biểu mẫu giữ nguyên nội dung nguồn, bản đang sửa và các trường tương thích; sửa nội dung nguồn sau khi đã có bản nháp phải cảnh báo trạng thái lỗi thời thay vì dùng âm thầm; lỗi mạng/timeout/API giữ nguyên toàn bộ nội dung đang soạn; phân biệt rõ Đóng (giữ phiên), Bắt đầu lại (xóa nháp) và Xác nhận A4.
8. **Không sửa editor A4 trước xác nhận**: Xem trước ở Bước 5 dùng `renderTemplateToTiptapDoc` trong editor chỉ đọc cô lập; chỉ cập nhật editor A4 thực tế khi người dùng xác nhận ở bước cuối (và xác nhận ghi đè nếu A4 đang có nội dung).
9. **Biểu mẫu DOCX phải đúng quy cách**: Sử dụng duy nhất canonical template catalog (`isOfficialTemplateVerified`), template renderer chính thức và luồng xuất DOCX hiện tại; bảo toàn hai chiều giữa A4 và trường biểu mẫu sau khi áp dụng.

## 15. Kiến trúc Word Add-in v2 (Văn bản và Thể chế)

- **Chế độ vận hành độc lập trên máy cá nhân**: Word Add-in không bắt buộc đăng nhập và không phụ thuộc Google Drive; dữ liệu biểu mẫu, từ điển cá nhân và API key AI (do người dùng tự cấu hình) lưu cục bộ trên máy khách. Hỗ trợ trao đổi hồ sơ và tri thức cá nhân với Web App qua định dạng sao lưu JSON chuẩn `tvci-personal-memory-backup-v1` hoặc đồng bộ tùy chọn tới `web_app` URL (`tvci_webapp_url`) mà không tạo kho lưu trữ riêng biệt hay làm hỏng định dạng văn bản đang mở trong Word.
- **Ribbon (`manifest/manifest.xml`)**: Tab **Văn bản và Thể chế** (`TabTVCI`) tổ chức thành 4 nhóm: **Soạn thảo** (`GroupDrafting`), **Hiệu chỉnh** (`GroupRefine`), **Kiểm tra** (`GroupCheck`), **Quản lý** (`GroupManage`), điều hướng Task Pane qua `localStorage` (`tvci_taskpane_command`) kết hợp `Office.addin.showAsTaskpane()` (fallback `displayDialogAsync`).
- **Task Pane 5 mục (`src/taskpane/components/TaskpaneNav.tsx`)**: **Biểu mẫu**, **Thông tin văn bản** (đồng bộ 2 chiều với Content Controls), **Trợ lý AI** (7 phong cách viết & 11 thao tác ngữ cảnh đoạn bôi đen), **Kiểm tra văn bản** (`CheckPanel.tsx`: Thể thức NĐ 30, Chính tả tiếng Việt `src/spellcheck/` dùng từ điển `vi.dic` + `vi-base.txt` đóng gói vào `dist/spellcheck/`, và Chuyển đổi văn bản có sẵn `src/rules/document-converter.ts`), **Thiết lập**.
- **Giới hạn Office.js đã xác định**:
  - `pageSetup` (khổ giấy, lề, hướng trang) đòi hỏi `WordApiDesktop 1.3`; Word Online hoặc bản Word cũ chỉ kiểm tra và cảnh báo, không tự sửa lề.
  - `Document.insertFileFromBase64(..., "Replace")` chỉ an toàn khi tài liệu trống (`WordApi 1.5`); điền dữ liệu vào tài liệu đang mở sử dụng `applyTemplateFormToWord` / Content Controls để bảo toàn nội dung người dùng.
  - Office.js không can thiệp vào luồng `Save` / `Save As` native của Microsoft Word.
