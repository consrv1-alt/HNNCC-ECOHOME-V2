# ECOHOME HNNCC V2.0 ADMIN PRO
Bản nâng cấp trên HTML gốc do anh Phạm Văn Còn cung cấp; cổng cư dân kế thừa giao diện, biểu quyết, đánh giá BQL, ứng cử/đề cử, tín nhiệm tham khảo và hỏi đáp. Admin tách riêng tại /admin/. Không sử dụng PIN cũ hay lưu phiếu trong trình duyệt. Đây là bản ứng dụng cần nghiệm thu trước khi sử dụng chính thức.

## 1. Sao lưu và chuẩn bị (Windows)
- Tải bản GitHub hiện tại: Code > Download ZIP, lưu nơi riêng. Nếu PIN cũ hoặc danh sách thật từng công khai, đổi PIN/thông tin xác thực, xử lý lịch sử Git; việc xóa file mới không xóa lịch sử.
- Giải nén ZIP V2.0. Trong thư mục dự án có index.html, admin, assets, api, lib, supabase, scripts, tests, package.json, vercel.json, .env.example, .gitignore.
- Khuyến nghị kho GitHub mới ở chế độ Private, dự án Vercel và Supabase **thử nghiệm riêng**. Không tải .env.local, backup JSON/CSV, danh sách cư dân, mã cấp riêng lên GitHub.
- Bản này giữ 11 tờ trình và 6 tiêu chí năm 2026 từ bản gốc làm mẫu; không có danh sách căn hộ thật hay BQT mẫu. Một database dành cho một kỳ biểu quyết chính thức. Với HNNCC 2027, rà lại tiêu đề (Admin), các tờ trình, nhãn năm trong index.html và kỳ đánh giá trước khi dùng.

## 2. Tạo Supabase
1. Vào https://supabase.com/dashboard > New project. Đặt tên ECOHOME-HNNCC-V2-TEST. Chọn vùng gần Việt Nam. Lưu mật khẩu database ở nơi bí mật.
2. SQL Editor > New query; mở supabase/schema.sql trong VS Code, Ctrl+A, Ctrl+C; dán vào SQL Editor > Run. Không chạy trên database khác đang lưu phiếu.
3. Authentication > Users > Add user > Create new user; nhập email, mật khẩu mạnh riêng, chọn xác nhận email nếu dùng quản trị nội bộ. Tắt đăng ký công khai trong Authentication. Không dùng mật khẩu mẫu hoặc mã PIN cũ.
4. Sao chép UID tài khoản. SQL Editor chạy lệnh dưới đây, thay UID thực (không dùng dấu ngoặc nhọn):
   ```sql
   insert into public.hnn_admins(user_id,role)
   values ('UID-THUC-CUA-ADMIN'::uuid,'super')
   on conflict(user_id) do update set role=excluded.role;
   ```
5. Tương tự thêm tài khoản khác, role: super (cấu hình, cấp lại mã, backup), bqt (cấu hình, căn hộ, duyệt ứng viên, hỏi đáp, báo cáo), count (chỉ xem kết quả/tải CSV), monitor (chỉ xem tổng hợp, không nút tải báo cáo). Cấp quyền và thu hồi qua SQL Editor bằng quản trị viên Supabase. Thu hồi: delete from public.hnn_admins where user_id='UID'::uuid; kiểm tra UID cẩn thận.
6. Project Settings > API Keys: lấy Project URL và **legacy anon key + legacy service_role key** (JWT). Nếu giao diện mới, tìm tab Legacy API keys. Service role chỉ nhập Vercel server; không dán vào HTML/chat/GitHub. API bản này dùng REST và Auth, không dùng publishable/secret key dạng mới.
7. Tại SQL Editor xác minh RLS của 10 bảng hnn_* được bật. Không thêm policy cho anon/authenticated, không cấp quyền gọi hnn_action hay hnn_attempt.

## 3. GitHub (GitHub Desktop dễ nhất)
1. File > New repository, đặt tên HNNCC-ECOHOME-V2; chọn vị trí Windows. Create repository.
2. Copy **nội dung bên trong** thư mục ZIP vào thư mục repo (không copy thư mục cha lồng thêm một cấp); đảm bảo có cả .gitignore và .env.example.
3. GitHub Desktop: kiểm tra danh sách thay đổi, tuyệt đối không có tệp bí mật. Commit với nội dung "HNNCC V2.0 Admin PRO" > Publish repository > Keep this code private.
4. Nếu dùng repo cũ, tạo nhánh v2-admin-pro và kiểm thử preview trước; không ghi đè bản đang chạy. GitHub Pages không hỗ trợ API của ứng dụng.

## 4. Vercel
1. Vào https://vercel.com/dashboard > Add New > Project > Import repository mới. Framework Preset Other, Root Directory là nơi có package.json, giữ buildCommand/outputDirectory trong vercel.json (npm run build, public).
2. Environment Variables: nhập các biến:
   - SUPABASE_URL: https://PROJECT_REF.supabase.co
   - SUPABASE_ANON_KEY: legacy anon JWT
   - SUPABASE_SERVICE_ROLE_KEY: legacy service_role JWT
   - SESSION_SECRET: chuỗi ngẫu nhiên ít nhất 32 ký tự. Trong VS Code Terminal chạy `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` rồi copy riêng giá trị.
   - APP_ORIGIN: URL production chính xác, ví dụ https://hnncc-ecohome-v2.vercel.app (không dấu / cuối, không thêm /admin). Dùng đúng domain Vercel chọn sau deploy; nếu chưa biết, cập nhật biến sau lần deploy đầu tiên.
3. Deploy. Sau khi cập nhật biến, vào Deployments > Redeploy. Chỉ dùng domain APP_ORIGIN đã cấu hình. Preview phải có database/secret/domain riêng nếu muốn kiểm thử; không dùng chung DB thật.
4. Cổng cư dân: https://DOMAIN/
   Cổng quản trị: https://DOMAIN/admin/
5. Không cần bật máy anh để website chạy. Dữ liệu nằm Supabase, không nằm trên GitHub/Vercel filesystem; hạn mức và chi phí nhà cung cấp cần kiểm tra theo gói thực tế.

## 5. Sử dụng Admin
- Đăng nhập email/password được cấp quyền. Phiên admin lưu trong bộ nhớ (tải lại trang đăng nhập lại); resident token hết hạn sau 2 giờ.
- Hội nghị & nội dung: sửa tên, hạn đóng, số căn tham dự, câu hỏi/chi tiết/tài liệu (URL HTTPS), tiêu chí, BQT đương nhiệm và menu. ID mỗi mục dùng chữ/số/gạch nối/gạch dưới, không trùng. Dữ liệu nâng cao dùng biểu mẫu JSON có sẵn. Không bỏ dấu ngoặc hoặc dấu phẩy. Thời hạn theo giờ thiết bị, kiểm tra múi giờ Việt Nam.
- Căn hộ: nhập từng căn hoặc JSON tối đa 150 căn/lần. Ví dụ `[{"room":"TEST01","owner":"Căn thử nghiệm","area":70,"weight":1,"active":true}]`. Khai báo trọng số đúng theo phương án được phê duyệt; không mặc định căn nào được quyền. Mã căn được chuẩn hóa (bỏ dấu cách, dấu chấm, gạch nối, viết hoa), kiểm tra tránh đụng mã. Cấp mã 10 số, file CSV xuất một lần; giữ kín và gửi riêng sau khi kiểm tra người nhận. Super Admin có thể cấp lại mã, vô hiệu mã và token cũ nhưng không sửa phiếu.
- Mở cổng chỉ khi chốt xong danh sách, trọng số và nội dung. Lần mở đầu tiên khóa nội dung biểu quyết và danh sách căn hộ. Không thể sửa lại bằng Admin; đóng hoặc mở lại cùng nội dung được. Mỗi căn chỉ có một phiếu (tất cả mục), không mặc định Tán thành. Phiếu lưu nguyên trọng số lúc gửi, mã biên nhận và giờ server.
- Kết quả: số phiếu theo lựa chọn và tổng trọng số. CSV mở bằng Excel; in PDF bằng trình duyệt (Ctrl+P hoặc nút In/PDF). Không tự kết luận nghị quyết thông qua hoặc đủ điều kiện hội nghị; đối chiếu quy chế.
- Ứng cử: duyệt/ẩn hồ sơ, chỉ công bố sau khi kiểm tra và được phép. Tín nhiệm là tham khảo, không phải phiếu bầu BQT. Hỏi đáp: cư dân cần xác thực, BQT trả lời mới công khai ẩn danh. Đánh giá BQL cho phép cập nhật theo căn/kỳ; bảng công khai ẩn danh và không công khai nhận xét/số điện thoại.
- Sao lưu: Super Admin tải JSON chứa cấu hình, danh sách (không chứa mã), phiếu, hồ sơ, đánh giá, hỏi đáp, tín nhiệm, nhật ký. Không công khai, lưu trong kho mã hóa/được phân quyền. JSON không phải file database tự ghi; PostgreSQL là nguồn dữ liệu chính. Chỉ nạp lại **cấu hình** từ JSON qua Admin; không phục hồi hoặc sửa phiếu qua web. Backup đầy đủ để khắc phục thảm họa: dùng cơ chế backup/restore PostgreSQL của Supabase theo gói dự án và kiểm tra trên dự án mới trước, bao gồm user Auth và hash mã (vẫn giữ SESSION_SECRET riêng). Không chạy lệnh xóa hay ghi đè database đang sử dụng.

## 6. Kiểm tra bắt buộc trước hội nghị
- Cài Node.js 24, mở terminal tại dự án: npm test; npm run build.
- Bản thử: tạo 3 căn giả với trọng số khác nhau, cấp mã riêng; kiểm tra mã sai, căn lạ, mã đã cấp lại. Dùng hai trình duyệt/điện thoại gửi cùng một căn đồng thời: chỉ đúng một phiếu; lần sau nhận cùng mã biên nhận.
- Gửi hai căn khác nhau cùng lúc; kiểm tra tổng phiếu và trọng số. Thử thiếu lựa chọn, đóng cửa, quá hạn, mở lại, thay câu hỏi sau mở (phải bị từ chối). Dùng SQL Editor đối chiếu hnn_ballots.
- Kiểm tra account count/monitor gọi API config phải bị từ chối; anonymous không đọc được bảng private hoặc gọi RPC. Đăng nhập sai nhiều lần bị giới hạn (8 lần/15 phút theo tài khoản/căn, kể cả thành công; giám sát tránh khóa nhầm).
- Thử hồ sơ, duyệt, đánh giá, tín nhiệm, câu hỏi, JSON backup, xuất CSV và PDF; kiểm tra PC, Android và iPhone. Kiểm tra tải nhiều căn cùng thời điểm với dữ liệu giả; theo dõi timeout, log, giới hạn request và tốc độ DB. API V2.0 sử dụng khóa hàng cấu hình để bảo đảm giao dịch, không phải thiết kế tải lớn đã được benchmark. Các payload báo cáo tổng có thể chạm giới hạn Vercel khi nhiều ảnh đính kèm.
- Tạo dự án production **mới**, SQL mới, mã riêng mới; không mang phiếu test vào production. Nghiệm thu với BQT, ban kiểm phiếu, phương án xử lý sự cố và dự phòng phiếu theo phương thức được hội nghị thống nhất.

## 7. Phạm vi và giới hạn
- Bản này không phải hệ thống bỏ phiếu kín: database và file backup có liên kết mã căn với lựa chọn. Không dùng cho bỏ phiếu kín/bầu cử chính thức nếu chưa thiết kế cơ chế ẩn danh kiểm chứng được và quy trình hội nghị phê duyệt.
- Không có OTP tự gửi SMS, MFA tích hợp, chữ ký số hoặc kiểm toán bảo mật độc lập. Mã riêng không xác nhận được người cầm mã là chủ sở hữu nếu phát sai; cần quy trình phát mã và kiểm soát ủy quyền thực tế.
- Chưa chạy SQL trên Supabase thật, chưa deploy Vercel, chưa kiểm thử giao dịch đồng thời thực tế. Đã kiểm tra cú pháp JavaScript, build và test đơn vị/API mock. Trình duyệt headless trong môi trường xây dựng không chạy được nên UI chưa kiểm tra trực quan.
- Không tự di chuyển dữ liệu localStorage/IndexedDB cũ; dữ liệu cũ cần xuất từ ứng dụng cũ và đối chiếu riêng. Bản V2 chỉ nhập danh sách căn hộ mới từ JSON; các báo cáo cũ giữ riêng tránh nhầm phiếu chính thức. Không có nhập XLSX trực tiếp hoặc phục hồi phiếu tự động.
- Giao diện cư dân giữ Tailwind CDN và Font Awesome / Google Fonts từ bản cũ. Cần tự lưu trữ/khóa phiên bản các tài nguyên này, CSP và rà soát bảo mật trước khi dùng chính thức. Admin không dùng thư viện CDN. Tệp ảnh hồ sơ giới hạn theo API; tài liệu tờ trình dùng link HTTPS công khai đã kiểm tra.
- Kiến trúc: static HTML + JS → Vercel /api/hnncc → Supabase Auth & PostgreSQL. Tất cả bảng bật RLS, browser không có quyền trực tiếp. Chỉ API giữ legacy service_role. Audit ghi thao tác quản trị thay đổi và backup, chưa có lưu trữ nhật ký chống sửa đổi bởi chủ DB.
- Tham khảo chính thức: https://vercel.com/docs/functions/runtimes/node-js ; https://vercel.com/docs/environment-variables/managing-environment-variables ; https://supabase.com/docs/guides/auth/architecture .

## 8. Cấu hình khác
Không thay SESSION_SECRET tùy tiện: thay secret làm mã căn hiện có không xác thực được; cần cấp lại sau khi xác định kế hoạch. Xóa token khi đăng xuất hoặc đóng trang, không lưu vào localStorage. Với sự cố lộ key, thu hồi/rotate keys theo Supabase, cập nhật Vercel và redeploy.
