// Mục lục theo Chương trình giáo dục phổ thông 2018 môn Vật lí.
// Mỗi bài: 'tên' là bài theo chủ đề, '@khóa' mở mẫu dựng trên bàn lab, '#board' mở bảng tám tình huống.
import * as g10 from './g10.js';
import * as g11 from './g11.js';
import * as g12 from './g12.js';

export const TOPICS = { ...g10, ...g11, ...g12 };
export const COURSE = [
  [
    'Lớp 10',
    [
      ['Mở đầu', ['measure']],
      ['Động học', ['motion', 'boat', '@projectile', '@air']],
      ['Động lực học', ['#board', 'resultant', '@incline', '@atwood', 'moment', 'buoy']],
      ['Công, năng lượng, công suất', ['coaster', 'power', '@domino']],
      ['Động lượng', ['@collision', '@cradle']],
      ['Chuyển động tròn', ['circular']],
      ['Biến dạng của vật rắn', ['hooke']],
      ['Chuyên đề: Trái Đất, bầu trời và môi trường', ['eclipse', 'wind']],
    ],
  ],
  [
    'Lớp 11',
    [
      ['Dao động', ['shm', '@pendulum', '@spring', 'resonance', '@chaos']],
      ['Sóng', ['wave', 'emwave', 'interference', 'young', 'standing', 'sound']],
      ['Trường điện', ['efield', 'plates', 'capacitor']],
      ['Dòng điện, mạch điện', ['current', 'circuit']],
      ['Chuyên đề: Trường hấp dẫn', ['kepler']],
      ['Chuyên đề: Truyền thông tin bằng sóng vô tuyến', ['radio']],
      ['Chuyên đề: Mở đầu về điện tử học', ['sensor']],
    ],
  ],
  [
    'Lớp 12',
    [
      ['Vật lí nhiệt', ['phases', 'thermo']],
      ['Khí lí tưởng', ['gas', 'gaslaw']],
      ['Trường từ', ['bfield', 'force', 'induction', 'generator', 'transformer']],
      ['Vật lí hạt nhân', ['rutherford', 'binding', 'fission', 'fusion', 'decay', 'rays']],
      ['Chuyên đề: Dòng điện xoay chiều', ['rlc', 'rectifier']],
      ['Chuyên đề: Vật lí với y học', ['xray']],
      ['Chuyên đề: Vật lí lượng tử', ['photo', 'spectrum', 'electron', 'bands']],
    ],
  ],
];
/** Danh sách phẳng để đi bài trước, bài sau. */
export const FLAT = COURSE.flatMap(([g, C]) => C.flatMap(([c, L]) => L.map((id) => ({ id, g, c }))));
