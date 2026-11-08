# UX audit: Intelligent UI for TVCI Word Add-ins

- **Ngày rà soát:** 2026-10-16
- **Phạm vi:** ứng dụng web trong `web_app/`
- **Mục tiêu UX đối chiếu:** giao diện gọn, hành động theo ngữ cảnh, ưu tiên trang A4, biểu mẫu hành chính Việt Nam có nguồn rõ, không tự sửa nội dung khi chưa được người dùng xác nhận. Intelligent UI được hiểu là giao diện theo ngữ cảnh; audit không đề xuất chatbot generative.

## Phạm vi và cách đọc bằng chứng

- Đây là rà soát tĩnh trên code và test hiện có của working tree tại ngày ghi trên. Workspace đã có file sửa đổi và untracked trước khi audit; các thay đổi đó được giữ nguyên. Báo cáo không xác nhận các thay đổi ấy đã commit hay là trạng thái production.
- **verified from code** nghĩa là hành vi có thể suy ra trực tiếp từ nhánh code được dẫn. Đây không phải xác nhận thao tác bằng trình duyệt.
- **needs UI/manual verification** nghĩa là cần kiểm tra render thực, trình đọc màn hình, kích thước thiết bị, dữ liệu thật, hoặc DOCX trong Word/LibreOffice.
- Không chạy test, build, browser acceptance hay kiểm tra thiết bị trong tác vụ tài liệu này. Danh sách test bên dưới chỉ ghi nhận file test có sẵn, không phải kết quả đã chạy.
- Không đánh giá tính hợp pháp hoặc kết luận mẫu nào đúng/sai theo quy định. Chữ “đã xác minh” trong ứng dụng chỉ được ghi nhận là trạng thái nguồn trong code; cần chủ sở hữu mẫu xác nhận nguồn và phiên bản trước khi thay đổi biểu mẫu.
- Không chấm điểm UX tổng hợp vì chưa có thử nghiệm người dùng. P0–P3 bên dưới là mức ưu tiên rủi ro và ảnh hưởng, không phải điểm chất lượng.

## Tóm tắt luồng hiện tại

| Luồng | Đường đi trong code | Điểm kiểm soát đã thấy | Chỗ cần chú ý |
|---|---|---|---|
| 1. Chọn biểu mẫu → điền → sửa → chính tả → audit → DOCX | Sidebar lọc/chọn biểu mẫu và điền form (`Sidebar.tsx:197-218`, `593-716`, `722-918`); toolbar và A4 (`EditorToolbar.tsx:147-433`, `A4Canvas.tsx:31-124`); chính tả (`EditorWorkspace.tsx:544-601`, `SpellcheckPanel.tsx:118-165`); export chạy preflight (`EditorWorkspace.tsx:622-633`) | Chèn mẫu hệ thống thường hỏi trước khi thay nội dung khác rỗng; gợi ý chính tả chỉ áp dụng khi bấm; export hỏi người dùng khi preflight phát hiện vấn đề (`Sidebar.tsx:260-295`, `EditorWorkspace.tsx:528-541`) | Form ngày có giá trị hiển thị không đồng nhất với state; trang A4 trên màn hình chưa có ranh giới trang; một số hành động thay toàn tài liệu chưa hỏi. |
| 2. Nhập DOCX → sửa → lưu/phục hồi | Import qua file input (`EditorWorkspace.tsx:504-525`); thay đổi được snapshot vào IndexedDB sau debounce (`EditorWorkspace.tsx:164-170`, `300-307`); lưu server/provider (`EditorWorkspace.tsx:635-690`); khôi phục (`EditorWorkspace.tsx:388-439`) | Có cảnh báo trước khi rời trang khi còn dirty; có local recovery và thao tác restore/discard; lưu Drive và local recovery được phân biệt trong thông báo (`EditorWorkspace.tsx:441-452`, `823-835`) | Import không dùng guard xác nhận thay thế; UI gọi nhiều provider là Drive dù status API có thể trả PostgreSQL; trạng thái loading/empty của danh sách lưu trữ nhập nhằng. |
| 3. AI tạo/sửa dự thảo | Ba chức năng theo form: soạn thảo, soát lỗi, điền mẫu (`AiWorkspacePanel.tsx:582-657`); nguồn chọn hiển thị theo mục (`AiWorkspacePanel.tsx:528-539`); kết quả sửa qua diff và xác nhận (`DiffPreviewModal.tsx:32-37`, `129-139`) | Không có giao diện hội thoại; nguồn tham khảo được người dùng chọn; diff mặc định giữ nguyên thay đổi cho tới khi chấp nhận; prompt đánh dấu nguồn là dữ liệu không tin cậy (`drafting.ts:44-48`) | Nhánh điền mẫu có thể thay cả tài liệu khi không thấy placeholder; draft có thể dùng vùng chọn làm đích dù vùng chọn không được gửi làm ngữ cảnh; kết quả trích xuất thiếu nguồn cho từng trường và hiển thị phần trăm tin cậy không có thang đo giải thích. |

## Quan sát nền: guardrail và phạm vi code

| Khu vực | Bằng chứng từ code | Ghi nhận |
|---|---|---|
| Đăng nhập/đăng ký/consent | Login có nhãn, trạng thái busy và lỗi `role=alert` (`LoginForm.tsx:15-34`, `:94-116`); đăng ký yêu cầu chấp thuận terms và hiển thị recovery code một lần (`RegisterForm.tsx:18-37`, `:44-60`, `:94-101`); protected layout chuyển tài khoản chưa chấp thuận sang consent (`app/(protected)/layout.tsx:7-10`). | Các guard cơ bản có trong code. Consent submit và clipboard feedback được nêu riêng trong P2-15/P3-17. Rà soát không đánh giá tính đầy đủ pháp lý của terms. |
| Side panel 5 tab | `Sidebar.tsx:324-349`, `:366-416` đặt tên Chuẩn hóa, Chính tả, Cá nhân, Biểu mẫu, AI Trợ lý; có tab semantics, roving tabindex và phím mũi tên/Home/End. | Đây là điều hướng theo tác vụ, không phải chat. Tab semantics có trong code; khả năng sử dụng thực tế ở màn hẹp/screen reader vẫn cần manual verification. |
| Toolbar | `EditorToolbar.tsx:152-172`, `:179-234`, `:237-430` có vùng công cụ được đặt tên, nhóm undo/redo, font, cỡ chữ, kiểu/căn lề/spacing; có nút cuộn khi overflow. | Khả năng truy cập tên nút và cuộn đã có điểm tựa trong code. Chưa xác nhận thứ tự focus, thao tác cảm ứng hay mức chật trên thiết bị thật. |
| Chính tả | `SpellcheckPanel.tsx:53-112`, `:118-165` cho phép đi tới lỗi, xem gợi ý, sửa từng gợi ý, bỏ qua, thêm từ điển; loading/error/empty có trạng thái riêng và nhắc người dùng tự xem lại. | Phù hợp nguyên tắc không tự sửa. Test thủ công vẫn cần xác nhận gợi ý đúng ngữ cảnh và vị trí selection sau sửa. |
| Biểu mẫu | `Sidebar.tsx:203-218`, `:673-716` chỉ cho chọn mẫu đã qua guard và hiển thị nguồn/phiên bản canonical. | Audit chỉ xác nhận cơ chế provenance UI/code, không xác nhận tài liệu canonical hoặc quy cách pháp lý của mẫu. Không tự đề xuất đổi cấu trúc trường/mẫu. |
| AI và dữ liệu | `AiWorkspacePanel.tsx:507-539`, `:582-657`; `DiffPreviewModal.tsx:32-37`, `:129-139`; `drafting.ts:44-48`. Provider mock được gắn nhãn, context được người dùng chọn, diff khởi đầu ở trạng thái giữ nguyên, nguồn được đánh dấu dữ liệu không tin cậy. | Không thấy giao diện chatbot generative. API key có giải thích là giữ trong React state và gửi qua server tới provider (`AiWorkspacePanel.tsx:559-572`). Bằng chứng code không thay thế việc xác minh data handling của provider/deployment. |
| Audit score | `StatusBar.tsx:28-38`, `:74-95` gọi số là “Ước tính” và nói rõ không chứng nhận văn bản; `useDocumentAudit.ts:34-48`, `:88-103` để score không xác định nếu thiếu page setup đầy đủ. | Không đưa ra điểm UX người dùng. Editor hiện không truyền `pageSetup` vào hook (`EditorWorkspace.tsx:479-483`), do đó UI cần nói rõ “chưa đủ dữ liệu” thay vì tạo cảm giác đạt chuẩn. Quy tắc chuyên ngành không được xác minh độc lập ở đây. |
| Recovery | `recovery-store.ts:69-77`, `:87-115`, `:205-242`; `EditorWorkspace.tsx:300-307`, `:388-439`. | Có debounce, TTL/giới hạn, kiểm tra dữ liệu và khôi phục có guard khi editor đổi. Các giới hạn và lỗi hiện chưa được diễn đạt trọn vẹn cho người dùng (P2-14). |

## Phát hiện

### P1 — Rủi ro dữ liệu hoặc kỳ vọng lưu trữ cao

#### P1-01. Nhập DOCX thay nội dung đang sửa mà không hỏi

- **Vị trí:** `web_app/src/components/editor/EditorWorkspace.tsx:504-519`; guard hiện có ở `:179-184`.
- **Evidence:** **verified from code**. `handleFileChange` đọc DOCX rồi gọi `setEditorContentWithoutTracking` và đổi tiêu đề; không gọi `confirmDraftReplacement()`. Guard đó được dùng ở mở Drive và mẫu cá nhân, nhưng không ở import. `flushRecoverySnapshot()` trước khi thay chỉ xếp snapshot local; không đợi kết quả ghi xong.
- **Ảnh hưởng:** người dùng có thể mất ngữ cảnh tài liệu đang sửa mà không thấy hộp thoại. Snapshot local có thể giúp khôi phục sau, nhưng cần rời/đổi tài liệu để thấy và có thể thất bại do storage.
- **Tái hiện từ code:** sửa vài dòng để `hasUnsavedChanges` thành true → chọn **Tệp > Nhập DOCX** → import thành công. Nhánh thay editor chạy trực tiếp, không có nhánh hỏi giữ/hủy.
- **Phương án:** dùng cùng guard dirty-document trước khi thay; giữ revision trước lúc đọc file và hủy nếu nội dung tiếp tục đổi trong lúc import. Cho phép hủy import mà không đổi editor/title.
- **Nghiệm thu:** import DOCX khi dirty luôn có lựa chọn hủy/tiếp tục; hủy giữ nguyên nội dung và vị trí lưu; trạng thái local recovery được xác nhận riêng, không thay cho xác nhận thay thế.
- **UI/manual:** cần thử DOCX hợp lệ/lỗi, thao tác hủy, chỉnh tiếp trong lúc file đang đọc và storage IndexedDB bị từ chối.

#### P1-02. AI điền mẫu có đường thay toàn tài liệu không xác nhận

- **Vị trí:** `web_app/src/components/ai/AiWorkspacePanel.tsx:428-455`, `:457-479`, nút gọi ở `:1004-1024`.
- **Evidence:** **verified from code**. `handleApplyTemplateFill` gọi `applyTemplateFieldsToEditor`; nếu không có placeholder/trường khớp thì fallback `editor.commands.setContent(fullDoc)`. Nút riêng “Chèn mới toàn bộ biểu mẫu” cũng gọi `setContent` mà không kiểm tra editor có nội dung hay xác nhận thay thế. Hai nhánh có thể thay nội dung toàn editor.
- **Ảnh hưởng:** nhãn “Áp dụng vào tài liệu” có thể làm người dùng nghĩ chỉ điền trường, trong khi editor hiện tại bị thay toàn bộ. Cả hai hành động thiếu guard mà thao tác chèn biểu mẫu thường có.
- **Tái hiện từ code:** mở tài liệu có nội dung không chứa trường tương ứng → AI trích xuất trường → bấm “Áp dụng vào tài liệu”; nhánh fallback render biểu mẫu rồi `setContent`. Hoặc bấm “Chèn mới toàn bộ biểu mẫu” trên editor có nội dung.
- **Phương án:** không fallback ngầm từ điền trường sang thay toàn bộ. Giữ kết quả ở bản xem trước; yêu cầu hành động thay thế được đặt tên rõ và xác nhận khi editor đang có nội dung, hoặc chèn thành tài liệu mới.
- **Nghiệm thu:** apply fields không bao giờ thay nguyên editor; hành động full-template chỉ chạy sau xác nhận rõ nội dung nào sẽ bị thay; hủy giữ nguyên document JSON và dirty state.
- **UI/manual:** cần xác nhận trên editor rỗng, editor có nội dung, có placeholder, không có placeholder và khi hủy.

#### P1-03. Nhãn “Drive” không phản ánh provider thực tế

- **Vị trí:** `web_app/src/drive/api.ts:77-83`; `web_app/src/drive/resource-api.ts:67-80`; `web_app/src/components/editor/EditorWorkspace.tsx:129-134`; `web_app/src/components/layout/Header.tsx:132-136`; `web_app/src/components/drive/PersonalStoragePanel.tsx:152-164`.
- **Evidence:** **verified from code**. API status có thể trả `connected: true, provider: 'postgres'`; resource API khi PostgreSQL được cấu hình lưu tài nguyên qua Postgres. `EditorWorkspace` chỉ đọc `result.connected`, bỏ `provider`; Header sau đó hiển thị “Đã lưu vào Drive” và panel tự gọi kho là Google Drive.
- **Ảnh hưởng:** người dùng có thể tin tài liệu đã vào tài khoản Google Drive dù provider đang lưu trên máy chủ TVCI. Đây là khác biệt về nơi lưu dữ liệu, không chỉ là cách gọi.
- **Tái hiện từ code:** chạy cấu hình storage provider PostgreSQL, không kết nối tài khoản Google → `/api/drive/status` vẫn trả connected true/provider postgres → workspace đặt `driveConnected=true` → Header hiển thị trạng thái Drive.
- **Phương án:** giữ provider thành trạng thái phân biệt (`google-drive`, `postgres`, `none`) từ status tới Header và panel. Đặt tên đích lưu theo provider, không dùng “Drive” cho PostgreSQL.
- **Nghiệm thu:** kiểm tra từng provider; status, menu, panel, lời xác nhận sau lưu và thông tin consent cùng chỉ đúng nơi lưu thực tế.
- **UI/manual:** cần đối chiếu cấu hình triển khai thực tế. `TERMS_COPY` mô tả PostgreSQL self-hosted (`web_app/src/privacy/terms.ts:7-10`), trong khi code hỗ trợ nhiều provider; đây không phải kết luận pháp lý. Chủ sở hữu sản phẩm/vận hành phải xác nhận mode thực tế và nội dung thông báo trước khi đổi terms.

### P2 — Ảnh hưởng đáng kể tới độ rõ, khả năng tiếp cận hoặc độ tin cậy

#### P2-04. Tài liệu khởi đầu điền sẵn danh tính đơn vị cụ thể

- **Vị trí:** `web_app/src/components/editor/EditorWorkspace.tsx:186-195`; `web_app/src/editor/schema.ts:45-65`, `:97-116`, `:147-200`; kiểm tra placeholder trong `web_app/tests/unit/default-document.test.ts:72-92`.
- **Evidence:** **verified from code**. Editor mới khởi tạo bằng `defaultDocumentState`, trong đó có tên Tập đoàn Công nghiệp Than – Khoáng sản Việt Nam và Viện Cơ khí Năng lượng và Mỏ – Vinacomin; số/ký hiệu, ngày, nội dung và người ký là placeholder. Test hiện có kiểm tra các placeholder và vài thông tin ban hành mẫu, không kiểm tra người dùng đã chọn đơn vị hay chưa.
- **Ảnh hưởng:** người dùng có thể tiếp tục gõ vào một bản nháp trông như đã chọn sẵn đơn vị phát hành. Audit không kết luận các tên này sai; đây là rủi ro chọn sai ngữ cảnh khi mở ứng dụng.
- **Tái hiện từ code:** mở trang editor lần đầu; `useEditor` luôn nhận `defaultDocumentState` trước khi người dùng chọn mẫu/đơn vị.
- **Phương án:** xác nhận đây là starter document dự định cho mọi người dùng. Nếu đúng, đặt nhãn đơn vị mặc định dễ nhận thấy; nếu không, khởi đầu bằng placeholder/trang trống trung tính và để người dùng chọn mẫu có nguồn.
- **Nghiệm thu:** lần đầu vào editor, người dùng nhận biết được đơn vị và nguồn của nội dung sẵn có trước khi nhập tiếp; không cần suy đoán rằng nội dung là trung tính.
- **UI/manual:** cần chủ sở hữu xác nhận đây là mặc định có chủ ý; không tự đổi nội dung hay mẫu trong phạm vi audit.

#### P2-05. Trường ngày hiển thị ngày cứng nhưng state không được điền

- **Vị trí:** `web_app/src/components/layout/Sidebar.tsx:779-815`; default form ở `web_app/src/templates/form-schema.ts:843-856`; state chỉ đổi qua `Sidebar.tsx:220-225`.
- **Evidence:** **verified from code**. Schema trả chuỗi rỗng cho trường không có `defaultValue`; form ngày lại render `value={... ? val : '2026-09-29'}`. Giá trị hiển thị này không được ghi vào `formValues` trừ khi người dùng thay đổi input; khi chèn mẫu, handler truyền `formValues` chứ không đọc giá trị DOM. Preview ngày sử dụng đường tính khác.
- **Ảnh hưởng:** người dùng thấy một ngày cụ thể có thể tưởng đó là dữ liệu đã nhập hoặc sẽ được chèn, trong khi state/preview có thể khác. Không kết luận ngày nào hợp lệ theo quy định.
- **Tái hiện từ code:** chọn mẫu có trường date chưa điền → input hiển thị `2026-09-29` → không chạm input → bấm chèn và quan sát handler truyền state rỗng/default, không phải fallback hiển thị.
- **Phương án:** không dùng ngày cứng làm giá trị fallback. Hiển thị rỗng/placeholder, đồng bộ preview với giá trị state duy nhất; chỉ có ngày trong tài liệu khi người dùng tự chọn hoặc xác nhận rõ.
- **Nghiệm thu:** input, preview và dữ liệu render luôn cùng một giá trị; trường chưa nhập không hiển thị ngày có vẻ thật và không tạo ngày ban hành.
- **UI/manual:** cần thử chọn/ngày rỗng, hủy, nhập ngày và xem nội dung sau chèn.

#### P2-06. AI draft dùng vùng chọn làm đích nhưng không gửi vùng chọn làm nguồn

- **Vị trí:** `web_app/src/components/ai/AiWorkspacePanel.tsx:263-312`.
- **Evidence:** **verified from code**. Request draft gửi `userPrompt`, form detail và context chọn (`:281-290`), không gửi text selection. Sau khi response về, code mới đọc selection hiện tại và tạo diff với output (`:300-312`). Vì vậy selection lúc nhận response có thể khác selection lúc người dùng bắt đầu yêu cầu.
- **Ảnh hưởng:** người dùng có thể yêu cầu sửa đoạn đang chọn nhưng AI không nhận đoạn đó; nếu đổi vùng chọn trong lúc chờ, diff có thể nhắm đoạn khác. Việc bấm xác nhận diff vẫn là consent cho nội dung đang hiển thị, nhưng không giải quyết sai lệch ngữ cảnh/đích.
- **Tái hiện từ code:** chọn đoạn A → chạy soạn thảo với yêu cầu chỉnh đoạn đó → trong lúc request chờ chọn đoạn B → response về. Code lấy B làm bản gốc/đích; request không chứa A.
- **Phương án:** chụp text, range và revision trước request; nếu thao tác có nghĩa là sửa vùng chọn, đưa vùng chọn vào request với chỉ báo/consent rõ; nếu document/range đổi khi chờ, bỏ kết quả cũ hoặc yêu cầu tạo lại.
- **Nghiệm thu:** diff luôn so với đúng vùng đã dùng để tạo yêu cầu; thay đổi document trong lúc chờ không thể khiến kết quả được áp dụng vào vùng khác; vẫn có bước xem diff và xác nhận.
- **UI/manual:** cần thử vùng chọn, không chọn, đổi con trỏ, sửa document khi request đang chờ và response lỗi.

#### P2-07. Kết quả điền mẫu AI thiếu provenance theo trường và dùng phần trăm khó diễn giải

- **Vị trí:** `web_app/src/components/ai/AiWorkspacePanel.tsx:979-995`; `web_app/src/ai/template-fill.ts:163-194`.
- **Evidence:** **verified from code**. UI liệt kê `tag → value` và một phần trăm “Độ tin cậy”; backend lấy `confidence` từ output model hoặc đặt mặc định `.9/.92`, không có bước hiệu chuẩn/đối chiếu nguồn trong đường này. Kết quả API không mang trích dẫn/source span theo từng field. Nguồn Drive đã chọn được liệt kê riêng, nhưng không nối với từng giá trị.
- **Ảnh hưởng:** phần trăm có thể bị hiểu như xác suất đúng; người dùng khó nhận ra trường nào trích trực tiếp từ ghi chú/tài liệu, trường nào là suy diễn hoặc chưa có nguồn.
- **Tái hiện từ code:** chạy AI điền mẫu → xem từng trường kết quả. UI không chỉ nguồn cho từng trường; phần trăm lấy từ `templateFillResult.confidence`.
- **Phương án:** bỏ phần trăm nếu không có thang đo đã kiểm định; hiển thị nguồn/trích đoạn theo trường hoặc nhãn “không thấy trong nguồn — cần nhập”. Giữ nút áp dụng tách biệt và yêu cầu người dùng duyệt.
- **Nghiệm thu:** không có con số độ tin cậy gây hiểu nhầm; mỗi trường cho biết nguồn hoặc trạng thái cần xác minh; không ghi dữ liệu vào editor trước khi người dùng bấm xác nhận.
- **UI/manual:** cần kiểm tra ghi chú có/không có dữ kiện, context Drive đã chọn và kết quả mock/real provider.

#### P2-08. Màn hình editor chỉ vẽ một tờ A4, không mô phỏng ranh giới trang

- **Vị trí:** `web_app/src/components/editor/A4Canvas.tsx:80-120`; `web_app/src/styles/a4-canvas.css:158-213`.
- **Evidence:** **verified from code**. Editor có một `.a4-sheet` rộng 210mm và `minHeight: 297mm`; code không chia nội dung thành từng trang. CSS `@page`/`@media print` phục vụ print, còn UI có ghi vị trí ngắt trang có thể khác khi xuất (`A4Canvas.tsx:72-77`).
- **Ảnh hưởng:** người dùng không thấy số trang, phần cuối trang hay khoảng trắng/trang trống tương lai khi sửa văn bản dài. Có thể phải phát hiện khác biệt sau khi xuất DOCX.
- **Tái hiện từ code:** nhập hoặc soạn nội dung dài hơn 297mm; React vẫn render một sheet tăng chiều cao, không tạo page boundary.
- **Phương án:** chọn một hợp đồng rõ: phân trang trong editor hoặc giữ canvas liên tục nhưng thêm page guides/ước lượng và preview export. Không tuyên bố DOCX khớp pixel nếu chưa kiểm tra Word.
- **Nghiệm thu:** tài liệu nhiều trang cho biết ranh giới/ước lượng trang; nội dung không bị che hoặc tạo khoảng trắng khó hiểu; kiểm thử DOCX thực trong Word/LibreOffice với tài liệu dài, bảng và lề lớn.
- **UI/manual:** blank page hoặc lệch trang thực tế chưa được xác nhận trong code; cần thử nhiều DOCX và ứng dụng đích.

#### P2-09. A4 mặc định rộng hơn viewport điện thoại và zoom tối thiểu vẫn phải cuộn ngang

- **Vị trí:** `web_app/src/components/editor/A4Canvas.tsx:6-8`, `:21`, `:80-99`; `web_app/src/styles/a4-canvas.css:60-79`.
- **Evidence:** **verified from code**. Canvas cố định 210mm ở zoom 100%, mức thấp nhất 75%; vùng ngoài có `overflow:auto`. 75% của khổ A4 vẫn rộng hơn viewport điện thoại phổ biến.
- **Ảnh hưởng:** trên điện thoại, người dùng phải pan ngang để xem lề và nội dung; toolbar/sidebar/status cùng cạnh tranh chiều cao. Điều này có thể làm việc sửa văn bản kém thuận tiện dù canvas vẫn truy cập được.
- **Tái hiện từ code:** mở editor ở viewport 320–390 CSS px; canvas giữ khổ 210mm và zoom 100%, sau đó giảm đến 75%; phần giấy vẫn cần cuộn ngang.
- **Phương án:** có chế độ “vừa chiều rộng” cho màn nhỏ, giữ hệ quy chiếu A4 khi xuất; cung cấp nút quay lại tỷ lệ 100%.
- **Nghiệm thu:** lần đầu trên mobile hiển thị chiều rộng giấy hữu ích mà không phải dò tìm; zoom và cuộn không làm mất vị trí con trỏ; DOCX vẫn giữ khổ A4.
- **UI/manual:** cần thử 320/360/390/768/1280px và cả hướng ngang/dọc.

#### P2-10. Danh sách Drive hiển thị empty state trong lúc tải và bỏ sót network exception

- **Vị trí:** `web_app/src/components/drive/PersonalStoragePanel.tsx:40-54`, `:56-76`, `:174-191`.
- **Evidence:** **verified from code**. Khi đổi tab, panel đặt `resources=[]` rồi gọi `refreshList`; không có loading state. Empty message render theo `!resources.length`, không theo trạng thái request. Fetch/JSON parse không được bọc `try/catch`; lỗi HTTP có state, nhưng lỗi mạng có thể thành rejection không có message.
- **Ảnh hưởng:** danh mục có thể thoáng hiện “Chưa có mục” khi chưa tải xong; mạng lỗi khác với danh mục rỗng nhưng UI không phân biệt, người dùng có thể thử lưu lại hoặc nghĩ dữ liệu mất.
- **Tái hiện từ code:** mở panel, bật throttling hoặc ngắt mạng khi chuyển tab; `resources` rỗng trong lúc request pending và empty state vẫn render.
- **Phương án:** thêm `loading/error/loaded` riêng; chỉ render empty sau response thành công; catch network/JSON failure và giữ hành động retry rõ.
- **Nghiệm thu:** trạng thái tải, rỗng, lỗi HTTP và lỗi mạng khác nhau; không hiện “Chưa có mục” trước khi tải xong; retry không tạo bản sao.
- **UI/manual:** thử danh sách 0/nhiều mục, mạng chậm, 401/503 và JSON lỗi.

#### P2-11. Audit không đưa pending/error vào giao diện

- **Vị trí:** `web_app/src/hooks/useDocumentAudit.ts:77-110`, `:131-169`; `web_app/src/components/editor/EditorWorkspace.tsx:479-483`; `web_app/src/components/layout/Sidebar.tsx:447-460`.
- **Evidence:** **verified from code**. Hook có `isAuditing` nhưng workspace không destructure/truyền nó cho Sidebar. Lỗi evaluation chỉ `console.error`; panel tiếp tục hiển thị kết quả trước hoặc trạng thái “chưa đánh giá”, không có thông báo lỗi/retry gắn với lần audit lỗi.
- **Ảnh hưởng:** người dùng không biết audit đang chạy hay thất bại, có thể xem kết quả cũ như kết quả cho nội dung mới.
- **Tái hiện từ code:** làm `evaluateDocumentRules` ném lỗi hoặc tạo editor document thay đổi nhanh; hook log lỗi và không cập nhật summary/time.
- **Phương án:** hiển thị trạng thái đang kiểm tra, thời điểm/kết quả gắn với revision hiện tại, và lỗi có thể thử lại; không để score cũ trông như đã tính cho nội dung mới.
- **Nghiệm thu:** pending/error/success có trạng thái riêng; lỗi không giữ nhãn thành công; có thao tác chạy lại hoặc cập nhật tự động dễ hiểu.
- **UI/manual:** kiểm tra với tài liệu trống, đang gõ, đổi profile và lỗi evaluate giả lập.

#### P2-12. Một số trường form chỉ có label nhìn thấy, chưa liên kết với input

- **Vị trí:** `web_app/src/components/layout/Sidebar.tsx:782-805`, `:823-832`, `:880-891`; `web_app/src/components/ai/AiWorkspacePanel.tsx:780-836`, `:923-950`.
- **Evidence:** **verified from code**. Các `<label>` ở những đoạn này là sibling của `input`/`textarea`, không bọc control và không đặt `htmlFor`/`id`. Trường ngày/địa danh dùng `span` nhưng input không có accessible name. Một số nút xóa dòng chỉ có `title`.
- **Ảnh hưởng:** người dùng bàn phím/trình đọc màn hình có thể nghe control không có tên hoặc không biết trường/nhãn nào đi cùng nhau; yêu cầu bắt buộc cũng khó nhận ra.
- **Tái hiện từ code:** duyệt bằng accessibility tree hoặc Tab tới form template/AI; inspect accessible name của input ngày, địa danh, field thường và textarea.
- **Phương án:** gắn `id`/`htmlFor` hoặc đặt input bên trong label; thêm tên truy cập cho nút icon; truyền trạng thái required và lỗi bằng `aria-describedby`.
- **Nghiệm thu:** mỗi control có tên duy nhất, trạng thái required/error được đọc; nút lặp dòng đọc được hành động và hàng tương ứng.
- **UI/manual:** cần NVDA/VoiceOver hoặc accessibility tree browser; code review không xác nhận trải nghiệm đọc thực tế.

#### P2-13. Drawer sidebar trên màn hẹp không quản lý focus như modal

- **Vị trí:** `web_app/src/components/layout/Sidebar.tsx:160-180`, `:353-365`; focus hồi về nút toggle khi đóng ở `web_app/src/components/editor/EditorWorkspace.tsx:125-127`.
- **Evidence:** **verified from code**. Sidebar cố định trên nền có backdrop, nhưng phần `<aside>` không có `role=dialog`/`aria-modal`, nền phía sau không inert, không có focus trap và không đưa focus vào drawer khi mở. Code có Escape và trả focus về toggle khi đóng.
- **Ảnh hưởng:** người dùng keyboard/screen reader có thể tab vào header/editor phía sau lớp phủ; focus khi mở chưa báo đang ở panel nào.
- **Tái hiện từ code:** ở viewport dưới `xl`, mở bảng công cụ rồi dùng Tab/Shift+Tab; focus không bị giới hạn trong drawer.
- **Phương án:** trên breakpoint drawer, áp dụng modal/drawer semantics và focus lifecycle; desktop pane vẫn là landmark không modal.
- **Nghiệm thu:** mở drawer đưa focus vào; Tab ở trong; Escape/backdrop đóng; focus trở về toggle; screen reader không đi vào nền khi modal mở.
- **UI/manual:** cần thử keyboard-only và NVDA/VoiceOver ở mobile/tablet; test hiện có kiểm tra Escape/backdrop nhưng không chứng minh focus trap.

#### P2-14. Recovery local chưa diễn đạt nhất quán bằng tiếng Việt và thiếu thông tin retention

- **Vị trí:** `web_app/src/components/editor/EditorWorkspace.tsx:823-835`, `:875-881`; `web_app/src/editor/recovery-store.ts:3-6`, `:69-72`, `:205-242`.
- **Evidence:** **verified from code**. Snapshot lưu nội dung vào IndexedDB của browser; code nêu rõ không gửi lên server, không tương đương Drive save và không đưa ra cam kết mã hóa ở cấp ứng dụng. UI hiện dùng tiếng Anh (“Local recovery”, “Restore”, “Discard”) và chỉ nói bản sao nằm trên thiết bị/không lưu Drive; chưa nói TTL mặc định 30 ngày, giới hạn 20 snapshot/người dùng hoặc cách xóa dữ liệu khi dùng chung profile.
- **Ảnh hưởng:** user có thể nhầm bản recovery là bản đã lưu, khó hiểu cảnh báo lỗi, hoặc không biết thời gian dữ liệu còn trong browser. Không kết luận rủi ro xâm nhập; đây là khoảng trống thông tin/lifecycle.
- **Tái hiện từ code:** chỉnh sửa → snapshot được ghi sau debounce → reload → banner recovery xuất hiện bằng tiếng Anh; TTL/giới hạn chỉ nằm trong module.
- **Phương án:** Việt hóa banner và hành động; nêu rõ local browser storage, không phải Drive/server, retention và giới hạn; không tuyên bố mã hóa. Cân nhắc xóa từng bản/tất cả theo chính sách được chủ sở hữu duyệt.
- **Nghiệm thu:** người dùng phân biệt được “đang sửa”, “local recovery”, “đã lưu server/Drive”; biết dữ liệu local được giữ trong bao lâu và có thể bỏ; lỗi quota/unavailable có hướng xử lý tiếng Việt.
- **UI/manual:** cần thử profile browser riêng/chung, storage bị chặn/đầy, hết hạn và recovery sau reload.

#### P2-15. Consent không xử lý lỗi mạng hoặc trạng thái đang gửi

- **Vị trí:** `web_app/src/components/auth/ConsentForm.tsx:7-18`, `:20-29`.
- **Evidence:** **verified from code**. `submit` chỉ xử lý `response.ok=false`; không `try/catch` khi fetch/JSON/network reject, không có trạng thái busy; nút vẫn bấm được trong lúc request.
- **Ảnh hưởng:** lỗi mạng có thể không hiện thông báo có thể hành động; thao tác lặp có thể gửi nhiều request và người dùng không biết đã ghi nhận consent chưa.
- **Tái hiện từ code:** đến trang consent, đánh dấu checkbox, ngắt mạng rồi bấm “Chấp nhận và tiếp tục”; nhánh reject không được chuyển thành `error` state.
- **Phương án:** thêm busy state, catch lỗi mạng và hướng dẫn retry; khóa nút trong request; không chuyển trang khi kết quả chưa xác nhận.
- **Nghiệm thu:** timeout, HTTP lỗi và thành công có thông báo/status riêng; chỉ điều hướng sau xác nhận server; không ghi nhận consent khi request thất bại.
- **UI/manual:** cần thử latency, offline, HTTP 5xx, nhấn đúp và phiên hết hạn.

#### P2-16. Lưu tài liệu không có trạng thái “đang lưu”

- **Vị trí:** `web_app/src/components/editor/EditorWorkspace.tsx:635-691`; `web_app/src/components/layout/Header.tsx:132-136`, `:291-304`.
- **Evidence:** **verified from code**. Handler dùng ref để bỏ qua lần gọi lặp trong khi request đang chạy, nhưng không có state `isSaving` truyền cho Header. Header chỉ thể hiện “Chỉ trong phiên”, “Chưa lưu” hoặc “Đã lưu vào Drive”; nút lưu vẫn có vẻ khả dụng khi request pending.
- **Ảnh hưởng:** người dùng không biết request đang chạy, có thể bấm lại mà không thấy phản hồi, hoặc rời trang trước khi biết kết quả.
- **Tái hiện từ code:** làm chậm POST/PUT lưu → bấm lưu → nút/status không đổi cho tới khi fetch hoàn tất.
- **Phương án:** thêm state saving, khóa nút trong request và thông báo tiến độ qua `role=status`/live region; giữ status “chưa lưu” cho tới khi revision hiện tại được xác nhận đã lưu.
- **Nghiệm thu:** thao tác lưu chậm có feedback rõ; click lặp không tạo cảm giác mất tác dụng; lỗi và thành công nói rõ provider/đích lưu thực tế.
- **UI/manual:** thử mạng chậm, 5xx, mất mạng, chỉnh sửa trong khi save và save-as.

### P3 — Cải thiện nhỏ, ít rủi ro

#### P3-16. “Văn bản mới” hỏi xác nhận cả khi editor không dirty

- **Vị trí:** `web_app/src/components/editor/EditorWorkspace.tsx:487-501`; guard chỉ dirty hiện có ở `:179-184`.
- **Evidence:** **verified from code**. `handleNewDocument` luôn gọi `window.confirm`, dù `hasUnsavedChangesRef` false; thông báo nói thay đổi chưa lưu sẽ bị xóa.
- **Ảnh hưởng:** thêm một bước không cần thiết và cảnh báo gây hiểu nhầm khi vừa mở editor.
- **Tái hiện từ code:** không chỉnh sửa gì → chọn **Văn bản mới** → confirm vẫn hiện.
- **Phương án:** chỉ hỏi khi dirty; khi sạch có thể tạo mới trực tiếp hoặc dùng thông báo trung tính.
- **Nghiệm thu:** clean state không bị cảnh báo mất dữ liệu; dirty state vẫn có hủy/tiếp tục.
- **UI/manual:** xác nhận bằng clean/dirty document.

#### P3-17. Đăng ký có thể báo “Đã sao chép” dù clipboard không ghi được

- **Vị trí:** `web_app/src/components/auth/RegisterForm.tsx:39-42`, nút ở `:54-56`.
- **Evidence:** **verified from code**. `navigator.clipboard?.writeText` là optional nhưng `setCopied(true)` luôn chạy sau đó; nếu API không tồn tại, UI vẫn đổi thành “Đã sao chép”. Rejection cũng không được xử lý.
- **Ảnh hưởng:** người dùng rời trang vì nghĩ recovery code đã được lưu nhưng thao tác clipboard có thể thất bại.
- **Tái hiện từ code:** browser không cấp clipboard API hoặc `writeText` reject → bấm sao chép → state copied vẫn true.
- **Phương án:** chỉ báo thành công sau khi writeText resolve; nếu không hỗ trợ/thất bại thì hiện hướng dẫn chọn và sao chép thủ công.
- **Nghiệm thu:** trạng thái thành công chỉ xuất hiện khi clipboard resolve; thất bại có thông báo và code vẫn nhìn thấy.
- **UI/manual:** thử quyền clipboard bị từ chối, HTTP không secure context và browser không hỗ trợ API.

## Ma trận ưu tiên

| Ưu tiên | IDs | Hướng xử lý |
|---|---|---|
| P0 | — | Không tìm thấy bằng chứng code cho lỗi ở mức khẩn cấp rộng/không thể phục hồi. |
| P1 | P1-01, P1-02, P1-03 | Chặn thay nội dung không xác nhận; sửa nhãn đích lưu để khớp provider. |
| P2 | P2-04–P2-16 | Làm rõ nội dung/form state, AI provenance, A4/pagination, loading/error, keyboard/a11y, recovery privacy và save feedback. |
| P3 | P3-16, P3-17 | Giảm xác nhận dư và bảo đảm feedback clipboard đúng. |

Không có điểm UX tổng hợp vì chưa quan sát người dùng. Việc sắp xếp trên dựa vào nguy cơ thay nội dung, nhầm nơi lưu, dữ liệu không rõ nguồn và khả năng tiếp cận; không phải số liệu đo lường.

## Danh sách task triển khai độc lập (mỗi task 1–2 file)

1. **P1 — Bảo vệ draft khi nhập DOCX:** `EditorWorkspace.tsx`.
2. **P1 — Không cho AI thay toàn editor qua fallback:** `AiWorkspacePanel.tsx`.
3. **P1 — Truyền provider thật tới nhãn lưu:** `EditorWorkspace.tsx`, `Header.tsx`.
4. **P1 — Sửa nhãn provider trong bảng lưu trữ cá nhân:** `PersonalStoragePanel.tsx`.
5. **P2 — Bỏ ngày hiển thị cứng, đồng bộ preview/form state:** `Sidebar.tsx`.
6. **P2 — Chụp đúng selection/revision cho AI draft:** `AiWorkspacePanel.tsx`.
7. **P2 — Thể hiện nguồn từng trường và bỏ confidence không có thang đo:** `AiWorkspacePanel.tsx`, `template-fill.ts`.
8. **P2 — Hiển thị ranh giới trang A4:** `A4Canvas.tsx`, `a4-canvas.css`.
9. **P2 — Thêm fit-to-width cho màn hẹp:** `A4Canvas.tsx`, `a4-canvas.css`.
10. **P2 — Phân biệt loading/empty/error và bắt lỗi mạng kho cá nhân:** `PersonalStoragePanel.tsx`.
11. **P2 — Hiện trạng thái audit đang chạy:** `EditorWorkspace.tsx`, `Sidebar.tsx`.
12. **P2 — Đưa lỗi audit ra khỏi console:** `useDocumentAudit.ts`, `EditorWorkspace.tsx`.
13. **P2 — Liên kết label, required/error và accessible name cho field:** `Sidebar.tsx`, `AiWorkspacePanel.tsx`.
14. **P2 — Quản lý modal focus cho drawer mobile:** `Sidebar.tsx` (đối chiếu lại hành vi focus về toggle trong `EditorWorkspace.tsx`).
15. **P2 — Việt hóa recovery và công khai lifecycle local:** `EditorWorkspace.tsx`.
16. **P2 — Thêm busy/error handling cho consent submit:** `ConsentForm.tsx`.
17. **P2 — Thêm trạng thái đang lưu/disable lặp:** `EditorWorkspace.tsx`, `Header.tsx`.
18. **P3 — Chỉ cảnh báo tạo mới khi dirty:** `EditorWorkspace.tsx`.
19. **P3 — Chỉ báo copy recovery code khi clipboard thành công:** `RegisterForm.tsx`.

## Những kiểm tra UI/manual còn cần làm

- Đọc và nhập liệu bằng bàn phím trên login/register/consent; kiểm tra focus-visible, checkbox, báo lỗi và trạng thái request.
- Thử editor ở desktop, tablet, mobile 320/360/390px; sidebar drawer, năm tab, toolbar cuộn ngang, A4 zoom và thao tác con trỏ.
- Dùng screen reader kiểm tra tên field, tabs, status, modal AI và drawer; test Tab/Shift+Tab/Escape và focus trả về.
- Mở DOCX nhiều trang, bảng dài, chuỗi không ngắt, lề lớn; xuất và xem trong Word/LibreOffice để kiểm tra page breaks/trang trắng. Audit này không kết luận đang có blank-page defect.
- Mô phỏng Drive/Postgres/none, request chậm/offline/401/503, IndexedDB bị chặn/quota đầy, recovery hết hạn và reload.
- Chủ sở hữu/vận hành xác nhận provider triển khai và nội dung thông báo consent; chủ sở hữu mẫu xác nhận nguồn canonical/phiên bản. Audit không thay thế xác minh pháp lý.

## Test hiện có được nhận diện, không chạy

Có test source liên quan ở `web_app/tests/unit/workspace-layout.test.tsx`, `responsive-ui.test.tsx`, `template-ui.test.tsx`, `ai-workspace-ui.test.tsx`, `editor-storage.test.tsx`, `docx-import.test.ts`, `docx-export.test.ts`, `form-schema.test.ts` và `EditorWorkspace.spellcheck.test.tsx`, cùng các journey trong `web_app/e2e-tests/tier3-pairwise/`. Test file hiện có không được chạy trong tác vụ doc-only này và không thay thế xác nhận giao diện thật/Word/screen reader.
