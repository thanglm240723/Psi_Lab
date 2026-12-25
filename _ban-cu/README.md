# PsiLab: phòng thí nghiệm vật lý ảo

20 thí nghiệm 3D tương tác về cơ học cổ điển, cơ học lượng tử và hàm sóng. Tiếng Việt mặc định, có tiếng Anh.

## Chạy

    npm install
    npm run dev       # môi trường phát triển
    npm test          # test vật lý (Vitest)
    npm run build     # kiểm tra kiểu và đóng gói vào dist/
    npm run preview   # xem bản đóng gói ở cổng 4173

`npm run build:single` tạo `dist-single/` chỉ gồm index.html và rapier.js.

`dist/` là site tĩnh với đường dẫn tương đối, đặt được lên bất kỳ host nào.

Kiểm tra giao diện: chạy `npm run preview`, rồi `CHROME=/đường/dẫn/chrome npm run test:ui`. Script này bấm mọi kịch bản, thao tác, lớp hiển thị, thanh trượt và dòng thời gian của từng thí nghiệm.

Kiến trúc, phương pháp số và cách thêm thí nghiệm: xem [ARCHITECTURE.md](ARCHITECTURE.md).
