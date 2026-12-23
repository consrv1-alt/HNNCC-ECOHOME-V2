# ECOHOME V2.9.8 — An Lạc V4.7 (Trời Sáng/Tối Chân Thực Như Ngoài Đời & Đêm Lên Đèn Lung Linh)

Bản nâng cấp tiếp nối V2.9.7 / An Lạc V4.6. Không cần chạy thêm SQL mới.

## 1. Điểm mới trong V4.7
1. **Hiệu ứng trời sáng và tối chân thực theo 24 giờ thực tế (`assets/anlac/lighting.js`):**
   - Dùng hòa trộn ánh sáng **Multiply** (tạo độ tối sâu xanh lam tự nhiên ban đêm, ánh vàng mật lúc bình minh, sắc cam hồng ấm lúc hoàng hôn) kết hợp **Screen** (vầng sáng mặt trời di chuyển từ đông sang tây theo giờ thực Việt Nam).
   - Mây trôi đổi sắc theo từng buổi, tia nắng sớm/chiều, đàn chim bay lúc bình minh & chiều tối, trăng lưỡi liềm và 38 ngôi sao lấp lánh ban đêm.
2. **Buổi tối tự động lên đèn lung linh:**
   - Tự bật mượt theo lịch hoàng hôn thực tế tại Quy Nhơn / Việt Nam (UTC+7):
     - **LED viền chung cư** 3 lớp bloom + mắt LED li ti + tia sáng chạy dọc viền.
     - **25 cột đèn đường** bật theo cụm relay với nón sáng ấm áp và vệt sáng loang trên lối đi.
     - **Dây đèn nháy lung linh (Fairy Lights)** giăng qua quảng trường, cổng Chùa An Lạc và cầu đá.
     - **Đèn lồng chùa**, **phản chiếu mặt hồ cá Koi lấp lánh** và **đom đóm + hạt bokeh** bay nhẹ trong đêm.
3. **Xem thử nhanh 5 chế độ ánh sáng:** Chạm vào nút đồng hồ góc trên phải để chuyển nhanh **Tự động → Bình minh → Ban ngày → Hoàng hôn → Đêm lung linh**.

## 2. Hướng dẫn cài đặt
1. Giải nén `ECOHOME_V2.9.8_AN_LAC_V4.7_PRO.zip` vào thư mục dự án GitHub đang kết nối Vercel (ghi đè file trùng tên).
2. Commit & Push lên GitHub để Vercel deploy xong, sau đó tải lại `/anlac`.
