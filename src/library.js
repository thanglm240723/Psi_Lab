// Thư viện thí nghiệm của người dùng, lưu trong trình duyệt.
const KEY = 'ps:lib';
const read = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((d) => d && typeof d.code === 'string') : [];
  } catch {
    return [];
  }
};
const write = (list) => localStorage.setItem(KEY, JSON.stringify(list));

export const library = {
  /** Mới nhất đứng đầu. */
  list: () => read().sort((a, b) => b.at - a.at),
  /** Ném lỗi khi trình duyệt chặn lưu trữ hoặc hết chỗ. */
  add: ({ title, code, n }) => write([...read(), { id: crypto.randomUUID?.() ?? 'e' + Date.now(), title, code, n, at: Date.now() }]),
  remove: (id) => write(read().filter((d) => d.id !== id)),
};
