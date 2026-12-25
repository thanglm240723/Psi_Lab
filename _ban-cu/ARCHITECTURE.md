# Kiến trúc

| Phần | Thư mục | Trách nhiệm |
|---|---|---|
| Simulation Engine | `src/engine` | Chỉ tính toán. Không import React hay Three.js, chạy được trong Node và Web Worker |
| Clock và lịch sử | `src/core/runner.ts` | Bước thời gian cố định, ghi số liệu, snapshot cho dòng thời gian |
| State | `src/core/store.ts` | Zustand: tham số, lớp hiển thị, chế độ xem, mốc so sánh, ngôn ngữ |
| Experiment Registry | `src/core/registry.ts` | Tự nạp mọi `src/experiments/*/index.tsx` |
| Rendering Engine | `src/render` | Khung cảnh, camera, vector, quỹ đạo, bề mặt sóng, shader, bloom |
| Interaction | `src/render/context.tsx` | `useDrag`: kéo thả vật thể theo mặt phẳng |
| Data Visualization | `src/charts` | Biểu đồ canvas đọc thẳng từ lịch sử hoặc trạng thái engine |
| UI | `src/ui`, `src/home` | Bảng điều khiển, bài học, so sánh, trang chủ |

Luồng dữ liệu: `Runner.advance(delta)` gọi `sim.step()` đủ số lần theo `dt` cố định, không phụ thuộc FPS. Scene, biểu đồ và bảng số liệu cùng đọc một đối tượng `sim`.

## Thêm một thí nghiệm

Tạo `src/experiments/<id>/index.tsx`, export default một object kiểu `Experiment` (`src/core/types.ts`). Không phải sửa tệp nào khác. Engine kế thừa `Sim` với `dt`, `step`, `read`, `save`, `load`.

Tùy chọn, xem mẫu ở `src/experiments/pendulum`:

- `calc`: các bước công thức, thay số, kết quả. Có `calc` thì bảng bên phải tự có thêm thẻ Cách tính.
- `Flat` cùng một mục `views` có `flat: true`: hình vẽ 2D phủ lên khung cảnh 3D, đọc cùng một đối tượng `sim`.

## Phương pháp tính

| Thí nghiệm | Phương pháp |
|---|---|
| Newton | Rapier 3D, 1/240 s; lực tiếp xúc suy ra từ cân bằng động lượng |
| Hấp dẫn, ba vật | Tổng trực tiếp, symplectic Yoshida bậc 4 |
| Con lắc đơn: ma sát điểm treo | Xung lượng hai đầu mỗi bước Runge-Kutta, có trạng thái đứng yên |
| Con lắc đơn, kép, lò xo, quay, ném xiên | Runge-Kutta bậc 4 |
| Va chạm | Giải xung lượng trực tiếp |
| Hai khe | Tổng Huygens-Fresnel, lấy mẫu từng photon |
| Xuyên hầm, gói sóng, Heisenberg | Split-operator FFT 1D, đối chiếu ma trận truyền |
| Schrödinger 2D | Split-operator FFT 128×128 trong Web Worker |
| Giếng thế, chồng chập | Sai phân hữu hạn, trị riêng Sturm, tiến hóa pha chính xác |
| Orbital hydro | Nghiệm giải tích, lấy mẫu CDF ngược, ray marching GLSL |
| Quang điện | Monte Carlo |
| Giao thoa | Tổng giải tích trên GPU và CPU |
| Sóng dừng | Leapfrog, số Courant 1 |

## Quyết định đáng chú ý

- Biểu đồ dùng canvas tự viết thay cho Recharts: vẽ lại 20 lần mỗi giây với hàng nghìn điểm mà không qua React.
- Va chạm dùng bộ giải riêng thay cho Rapier vì cần bảo toàn động lượng tới sai số làm tròn.
- Rapier chỉ tải khi mở thí nghiệm Newton (khoảng 1,7 MB nén).
- Đồ họa tự động hạ mức (bloom, độ phân giải, số điểm) khi FPS xuống thấp.
