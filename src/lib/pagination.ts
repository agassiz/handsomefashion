/** 分页要显示的页码：首尾页、当前页及左右各两页；null 表示省略号。 */
export function pageWindow(current: number, last: number): (number | null)[] {
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === last || Math.abs(n - current) <= 2,
  );
  return pages.flatMap((n, i) => {
    const gap = i === 0 ? 1 : n - pages[i - 1];
    if (gap === 1) return [n];
    return gap === 2 ? [n - 1, n] : [null, n];
  });
}
