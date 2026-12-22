import test from 'node:test';
import assert from 'node:assert/strict';
import { pageWindow } from '../src/lib/pagination.ts';

test('分页页码：页数少时全部显示，多时保留首尾和当前页附近', () => {
  assert.deepEqual(pageWindow(1, 1), [1]);
  assert.deepEqual(pageWindow(1, 4), [1, 2, 3, 4]);
  assert.deepEqual(pageWindow(1, 94), [1, 2, 3, null, 94]);
  assert.deepEqual(pageWindow(5, 94), [1, 2, 3, 4, 5, 6, 7, null, 94]);
  assert.deepEqual(pageWindow(50, 94), [1, null, 48, 49, 50, 51, 52, null, 94]);
  assert.deepEqual(pageWindow(94, 94), [1, null, 92, 93, 94]);
});
