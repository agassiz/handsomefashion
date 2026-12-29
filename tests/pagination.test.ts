import test from 'node:test';
import assert from 'node:assert/strict';
import { pageWindow } from '../src/lib/pagination.ts';

test('分页页码：页数少时全部显示，多时保留首尾、当前页附近和固定间隔', () => {
  assert.deepEqual(pageWindow(1, 1), [1]);
  assert.deepEqual(pageWindow(1, 4), [1, 2, 3, 4]);
  assert.deepEqual(pageWindow(1, 94), [1, 2, 3, null, 10, 20, 30, 40, 50, 60, 70, 80, 90, null, 94]);
  assert.deepEqual(pageWindow(5, 94), [1, 2, 3, 4, 5, 6, 7, null, 10, 20, 30, 40, 50, 60, 70, 80, 90, null, 94]);
  assert.deepEqual(pageWindow(50, 94), [1, null, 10, 20, 30, 40, null, 48, 49, 50, 51, 52, null, 60, 70, 80, 90, null, 94]);
  assert.deepEqual(pageWindow(94, 94), [1, null, 10, 20, 30, 40, 50, 60, 70, 80, 90, 91, 92, 93, 94]);
});

test('分页页码：任意一页都能在第一页之后两次点击内到达（25 页以内）', () => {
  for (let last = 1; last <= 25; last++) {
    const reached = new Set(pageWindow(1, last).flatMap((n) => (n === null ? [] : pageWindow(n, last))));
    for (let n = 1; n <= last; n++) assert.ok(reached.has(n), `${last} 页中的第 ${n} 页`);
  }
});
