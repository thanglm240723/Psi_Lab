# Physics Sandbox

Phòng thí nghiệm vật lí 3D cho cấp THPT, chạy trên trình duyệt. 61 thí nghiệm lớp 10, 11, 12 theo Chương trình 2018, có phần cách tính, cùng một bàn lab để tự dựng thí nghiệm cơ học.

## Chạy

    npm install
    npm run dev       # máy chủ phát triển
    npm test          # so lõi vật lý với nghiệm giải tích
    npm run build     # xuất ra dist/

`dist/` cần một máy chủ web, mở thẳng tệp `index.html` bằng trình duyệt sẽ không chạy.

## Mã nguồn

| Tệp | Việc |
|---|---|
| `src/index.js` | Điểm vào: font, CSS, ứng dụng |
| `src/main.js` | Giao diện, phát và tua, bảng thông số, lưu và chia sẻ |
| `src/physics.js` | Lõi mô phỏng: leapfrog bước 1/2400 giây, ràng buộc dây và thanh, va chạm, ma sát, lực cản. Không phụ thuộc DOM hay three.js |
| `src/scene.js` | Dựng hình 3D bằng three.js |
| `src/lab.js` | Định dạng thí nghiệm, danh sách thông số, số đo, mã chia sẻ `PS1.` |
| `src/edit.js` | Đặt, kéo, sửa thuộc tính vật |
| `src/samples.js` | Mười thí nghiệm mẫu |
| `src/flat.js` | Con lắc 2D và phần cách tính |
| `src/forces.js`, `src/board.js` | Bảng tám tình huống ΣF = ma |
| `src/library.js` | Thư viện lưu trong trình duyệt |
| `src/sound.js` | Âm thanh va chạm |
| `src/verify.js` | Mười bài kiểm chứng, dùng chung cho giao diện và test |

## Bài theo chủ đề

| Tệp | Việc |
|---|---|
| `src/topics/index.js` | Mục lục: lớp, chương, bài |
| `src/topics/g10.js`, `g11.js`, `g12.js` | Các bài của từng lớp |
| `src/topics/kit.js` | Đồ nghề dựng cảnh: vật, mũi tên, đường, hạt, mặt sóng, đồ thị, viết công thức |
| `src/topics/player.js` | Bảng thông số, phát và dừng, kéo thả, canh máy quay |
| `src/working.js` | Cách tính cho các mẫu trên bàn lab |
| `src/studio.js` | Ánh sáng, phông nền, mặt bàn phản chiếu, vệt sáng, hậu kỳ |

Thêm một bài: viết một `export const` trong tệp của lớp đó rồi thêm tên vào `COURSE` ở `index.js`. Mỗi bài gồm:

- `t` tên, `f` công thức, `hint` gợi ý, `box` khung nhìn
- `p` thông số: `[khóa, nhãn, đơn vị, nhỏ nhất, lớn nhất, bước, mặc định, dựng lại?]`, hoặc danh sách chọn `[khóa, nhãn, [[giá trị, tên]], mặc định]`
- `run(K, p)` dựng cảnh và trả về `{ step, draw, out, calc }`

Công thức viết gọn: `{a|b}` là phân số, `√[x]` là căn, `_x` và `^x` là chỉ số.

## Khám phá sâu

| Tệp | Việc |
|---|---|
| `src/extra/index.js` | Điều phối các chế độ, tiến độ học, ô tìm và ra lệnh, trình chiếu, mã một bài `PS2.` |
| `src/extra/sky.js` | Bầu trời Vật lí: mỗi bài là một ngôi sao |
| `src/extra/quiz.js` | Ra đề số và chấm bằng chính mô phỏng |
| `src/extra/film.js` | Quay phim và áp phích |
| `src/extra/hear.js` | Âm thanh lấy từ số liệu của bài |
| `src/look.js` | Phông nền, ánh sáng, chất lượng hình |

Phím tắt: `G` giải bài, `C` so sánh, `F` ngưng đọng, `P` trình chiếu, `N` nghe, `Ctrl+K` tìm và ra lệnh.

Thêm phông nền: thêm một dòng vào `LOOKS` trong `src/look.js`. Thêm bài vào phần giải bài: thêm tên thông số và thứ tự kết quả vào `QUIZ` trong `src/extra/quiz.js`.

Thêm một thí nghiệm mẫu: thêm một hàm trả về tài liệu thí nghiệm vào `src/samples.js`.

Đơn vị trong mã là SI. Trục x sang phải, y lên trên, mặt bàn ở y = 0.
