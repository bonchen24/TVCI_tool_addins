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
- Word Add-in và web app không có đồng bộ tài liệu/cấu hình tự động chỉ vì cùng nằm trong repository.
- Tích hợp Google Drive và nhà cung cấp AI cần thông tin cấu hình và thao tác của người dùng; không phải năng lực ngoại tuyến.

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
    AuthDb["SQLite: tài khoản và metadata bảo mật"]
    ResourceStore["Google Drive hoặc provider tài nguyên cấu hình riêng"]
    Browser --> Next
    Next --> Editor
    Next --> AuthDb
    Next --> ResourceStore
  end

  AI["OpenAI / Gemini khi người dùng gọi AI"]
  Addin --> AI
  Next --> AI
```

Sơ đồ thể hiện các ranh giới logic. Tài liệu, cấu hình và xác thực của hai app không được xem là chia sẻ với nhau. Mũi tên đến dịch vụ AI chỉ được dùng trong thao tác AI mà người dùng chủ động gửi; phần lưu trữ tài nguyên hiện có sai lệch được ghi ở mục 11.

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
- web_app/src/editor/ quản lý schema, extension, adapter và recovery local; src/docx/ xử lý nhập/xuất DOCX; src/rules/ đánh giá và safe fixes; src/templates/ catalog/schema/form fill; src/ai/ luồng AI; src/spellcheck/ engine và tích hợp chính tả; src/auth/, src/db/ và src/drive/ phụ trách xác thực, metadata và provider tài nguyên.
- Editor là ứng dụng riêng, không nhúng Office.js và không thao tác tài liệu Word đang mở. DOCX được nhập/xuất như file của web app.
- Các profile chuẩn, rule engine, schemas và catalog giữa web_app và Word Add-in hiện là hai phần code riêng. Tương tự về tên hoặc mục tiêu không tự chứng minh hai app cho kết quả giống nhau.

### 5.2. Editor, DOCX và kiểm tra

- Editor dựa trên Tiptap và schema JSON của ứng dụng. Các thuộc tính văn bản/trang được chuyển qua adapter khi đánh giá rule hoặc xuất DOCX.
- DOCX importer đọc cấu trúc OpenXML, chuyển đổi nội dung phù hợp sang schema editor và có xử lý fallback cho các trường hợp được hỗ trợ.
- Exporter tạo DOCX từ trạng thái editor. Round-trip không được xem là hoàn hảo nếu chưa được kiểm chứng với bộ tài liệu đại diện; merged cells, Content Controls, page breaks, hình ảnh và bố cục phức tạp cần kiểm thử riêng.
- Kiểm tra thể thức và sửa an toàn chạy trên nội dung editor. Kết quả kiểm tra chính tả là gợi ý; không âm thầm thay từ hoặc chỉnh tài liệu.
- web_app/src/editor/recovery-store.ts lưu snapshot phục hồi trong IndexedDB của trình duyệt. Đây là dữ liệu cục bộ để khôi phục, không đồng nghĩa với một bản đã Save vào Drive hoặc một dịch vụ đồng bộ; module không đưa ra cam kết mã hóa dữ liệu local.

### 5.3. Tài khoản và quyền

- Tài khoản TVCI dùng username và password; Google OAuth được dùng cho Drive, không phải để đăng nhập TVCI.
- Password lưu dạng hash; session và recovery credentials không lưu token/code thô trong database.
- Vai trò gồm user và superadmin; trạng thái account có enabled/disabled. Đăng nhập, điều khoản hiện hành và yêu cầu đổi mật khẩu có thể giới hạn quyền truy cập app/API.
- Người dùng chỉ được xem hoặc sửa dữ liệu thuộc tài khoản của mình. Admin quản lý metadata tài khoản và bằng chứng chấp nhận điều khoản, không được đọc nội dung cá nhân trên Drive.
- Điều khoản chỉ được ghi nhận qua hành động của chính người dùng. Admin không thể chấp nhận thay người dùng. Recovery là credential dùng một lần.
- Chính sách username/password cụ thể, session cookie và schema được định nghĩa trong web_app/src/auth/ và web_app/src/db/schema.ts.

### 5.4. Chính tả tiếng Việt

- Quét từ/cụm trong editor chạy ở client, dùng từ điển nền, ngoại lệ domain và từ người dùng chủ động thêm.
- Các rule ngữ cảnh được quản lý tách khỏi từ điển để xử lý những cặp dễ nhầm dù từng từ đều hợp lệ.
- Từ người dùng thêm là mục từ đơn lẻ trong dictionary tài khoản, có thể xem và xóa; API không nhận toàn văn tài liệu để kiểm tra.
- Trước một số thao tác export/save, app có thể quét lại và cảnh báo số mục nghi vấn; cảnh báo không tự sửa nội dung.

### 5.5. AI và context

- Web app dùng route handlers trong web_app/app/api/ai/ làm ranh giới request; xử lý provider/prompt nằm trong web_app/src/ai/.
- Provider hiện gồm luồng OpenAI/Gemini và mock mode theo cấu hình/runtime. API key được nhập trong AI workspace, gửi kèm config trong POST body tới route của Next.js rồi route gọi provider; key và context vì vậy đi qua app server trong request nhưng không được persist. Tên model mặc định được xác định trong source, không phải contract cố định của thiết kế.
- Drafting, proofreading và template fill là các tác vụ riêng. AI trả gợi ý; người dùng duyệt diff hoặc trường trước khi chấp nhận.
- Web app có luồng modal “Soạn thảo AI” năm bước: chọn mẫu chính thức đã kiểm chứng, nhập nguồn, chọn văn phong và tạo nháp, rà soát/sửa nội dung cùng trường, rồi xác nhận áp dụng vào editor A4 hiện tại. Luồng giữ nguồn gốc, bản nháp đang sửa và các phiên bản AI đề xuất riêng; đề xuất chỉ thay bản đang sửa khi người dùng chọn.
- Luồng wizard chỉ lấy nơi nhận từ dòng `Kính gửi:` tường minh; ngày nhận hồ sơ không tự trở thành ngày ban hành, còn trường ngày và số/ký hiệu thiếu dữ kiện để trống cho người dùng rà soát. Khi chưa có provider thật và API key, wizard cho phép soạn thủ công và không gọi mock provider.
- Chỉ thao tác xác nhận cuối mới dựng tài liệu bằng template renderer đã kiểm chứng. Nếu A4 hiện tại có chữ, phải xác nhận ghi đè; hủy xác nhận giữ nguyên editor và bản wizard. Sau khi áp dụng, người dùng tiếp tục sửa, lưu hoặc xuất bằng workspace hiện có.
- Knowledge/Reference chỉ được gửi khi người dùng chọn mục đó cho request hiện tại. Selection và payload đang chờ ở memory của workspace; chỉ mục được chọn mới trở thành context. Sau thành công, reset hoặc chỉnh tài liệu, queue được xóa theo quy ước của editor.
- Prompt và nội dung context là dữ liệu gửi tới provider khi gọi AI. Với web app, request đi qua route của Next.js trước khi chuyển tiếp tới provider; với Word Add-in, client gọi provider trực tiếp. Không ghi prompt, câu trả lời, API key hoặc toàn văn tài liệu vào server log hay database nghiệp vụ.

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
| Nội dung văn bản đang soạn | Tài liệu Word; memory của browser; IndexedDB recovery local; Google Drive sau thao tác lưu rõ ràng; hoặc provider AI trong request do người dùng chủ động gửi | Không ghi bền vững vào database/server TVCI. Local recovery không phải bản lưu Drive và không có cam kết mã hóa từ module recovery |
| DOCX, Knowledge, Reference, Library cá nhân trên web | Google Drive của chính người dùng, theo thao tác Save/Add/Open được yêu cầu | Không crawl Drive, không tự học, không tự chuyển Reference thành Knowledge |
| API key AI của Word Add-in | Client-side profile của người dùng; gọi provider trực tiếp | Không commit, không log, không dùng key tổ chức chia sẻ trong gói client |
| Tài khoản web app | Database tài khoản | Chỉ username, password hash, role/status, session/recovery hash, metadata điều khoản và timestamps cần thiết |
| Google Drive credentials | Mã hóa trong database ứng dụng | OAuth scope tối thiểu drive.file; disconnect xóa local credentials và thử revoke; không xóa hay sửa file Drive |
| User spell-check terms | Dictionary riêng của account | Chỉ term/cụm người dùng chủ động thêm; không lưu đoạn văn hay document body |
| API key, AI prompt/response | Word Add-in gọi trực tiếp provider; web app gửi request qua route Next.js rồi chuyển tiếp | Chỉ tồn tại trong request đang chạy; không persist vào database hoặc logs |

Quy tắc bổ sung:

- Không bổ sung thu thập PII nếu chưa có quyết định và thông báo phù hợp. Không yêu cầu email/điện thoại làm điều kiện tạo tài khoản.
- Không sử dụng document content, AI response, Reference hoặc tài liệu cá nhân để profiling, tự động học hoặc huấn luyện nội bộ.
- Admin chỉ xem dữ liệu vận hành/account và metadata đồng ý điều khoản; không có quyền ngầm đọc tài liệu hay Drive cá nhân.
- Các nhóm Documents, Templates, Knowledge và References khác nhau về mục đích, quyền sử dụng và hành động lưu; không gộp chúng thành một kho ngữ nghĩa không phân biệt.
- Chỉ đưa resource vào AI request sau khi người dùng chọn; hiển thị queue có thể gỡ từng mục và xóa theo vòng đời đã định.
- Xóa tài khoản có thể xóa dữ liệu account trên server và credential Drive cục bộ; không xóa file Drive của người dùng.

### 7.1. Cấu trúc database tài khoản

web_app/src/db/schema.ts khởi tạo SQLite cho user, sessions, recovery_credentials, terms_acceptances, drive_connections, spellcheck_user_dictionary và oauth_states. Schema này không phải kho văn bản; migration của legacy content tables xóa các bảng tài liệu cũ.

SQLite account database hiện được cấu hình trong web_app/docker-compose.yml với DATABASE_PATH trong volume của container. Chi tiết thư mục/volume và khả năng backup được quản lý bởi tài liệu deploy/runtime tương ứng.

### 7.2. Provider lưu resource

Thiết kế được duyệt là: nội dung cá nhân lưu ở browser local hoặc trong Google Drive do người dùng chủ động kết nối; server TVCI không lưu document body, template riêng, Knowledge, Reference, prompt hay AI response.

Code/config hiện có một đường đi khác được mô tả ở mục 11. Sự hiện diện của PostgreSQL code không thay đổi nguyên tắc thiết kế nêu trên khi chưa có quyết định thay đổi rõ ràng.

## 8. Triển khai và vận hành

### 8.1. Word Add-in local

- Mỗi máy khách chạy HTTPS host riêng trên localhost và tải bản web assets phù hợp với manifest.
- Setup đăng ký chứng chỉ/host/manifest theo luồng local; watchdog giúp host nền tự khởi động lại và dừng khi uninstall.
- Có thể dùng package local client cho phân phối nội bộ. npm run start:debug là luồng debug, không phải luồng cài đặt người dùng.
- Mỗi máy có profile local riêng. Template, knowledge, history, preferences và API key không tự đồng bộ.

### 8.2. Web app

- web_app được đóng gói thành Next.js standalone app bằng Dockerfile của ứng dụng; container chạy Node và expose port 3000.
- docker-compose.yml ánh xạ host port 2350 tới container port 3000, cấu hình SQLite account data và mạng/provider ngoài nếu được bật.
- Các biến cấu hình superadmin, Google OAuth, khóa mã hóa Drive và Postgres phải cấp qua secret/environment của môi trường; giá trị mẫu không được coi là secret hợp lệ.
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
- Google Drive cần kiểm tra OAuth, scope, tạo/đọc/sửa/xóa đúng file do app quản lý, disconnect/revoke và bảo đảm không tác động file ngoài phạm vi.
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

### 11.1. PostgreSQL resource persistence mâu thuẫn với privacy design

Trong working tree hiện tại:

- web_app/src/storage/postgres.ts có CRUD cho bảng user_resources, gồm content, title, tags và category.
- web_app/src/drive/resource-api.ts gọi các hàm đó khi Postgres được cấu hình; các category gồm documents, templates, knowledge và references.
- web_app/docker-compose.yml đặt STORAGE_PROVIDER=postgres.

Vì vậy, cấu hình này có thể persist nội dung resource trên PostgreSQL của hệ thống TVCI, trái với nguyên tắc tại mục 7. Đây là sai lệch giữa code/config và thiết kế quyền riêng tư, không được xem là ngoại lệ đã được phê duyệt chỉ vì code tồn tại. Trước khi xem đây là release-ready, cần chọn một hướng: bỏ/disable server resource content storage để giữ policy hiện hành, hoặc ra quyết định thay đổi privacy model rồi cập nhật consent, thông báo người dùng, retention/deletion, access control, backup và test tương ứng. Task tài liệu này không thay đổi runtime hoặc đưa ra quyết định thay đổi privacy policy.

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
- Loại dữ liệu được thu thập, lưu local, gửi tới AI, lưu trên server hoặc Google Drive.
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
