/**
 * 分页要显示的页码：首尾页、当前页及左右各两页，再加固定间隔的页码；null 表示省略号。
 * 固定间隔的页码让爬虫和访客几次点击就能到任意一页，不用逐页翻。
 */
export function pageWindow(current: number, last: number): (number | null)[] {
  const step = last <= 25 ? 5 : 10;
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === last || n % step === 0 || Math.abs(n - current) <= 2,
  );
  return pages.flatMap((n, i) => {
    const gap = i === 0 ? 1 : n - pages[i - 1];
    // 相邻的间隔页码（如 10、20）之间不放省略号，避免一排都是“…”
    if (gap === 1 || gap === step) return [n];
    return gap === 2 ? [n - 1, n] : [null, n];
  });
}
