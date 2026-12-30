import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchesStyle, ruleCategories } from '../src/lib/style-match.mjs';

const product = (over: object = {}) => ({
  subcategory: 'mens-hoodies',
  title: 'Washed Blue Zip Hoodie',
  summary: 'A washed blue hoodie with studded sleeves.',
  attrs: { craft: 'Applique', fit: 'Boxy' },
  ...over,
});

test('专题规则：分类、属性、标题词、摘要词要同时满足', () => {
  const rule = { id: 'x', subcategory: 'mens-hoodies' };
  assert.equal(matchesStyle({ ...rule, attrs: { fit: ['Oversized', 'Boxy'] } }, product()), true);
  assert.equal(matchesStyle({ ...rule, attrs: { fit: ['Boxy'], craft: ['Embroidery'] } }, product()), false);
  assert.equal(matchesStyle({ ...rule, titleWords: ['zip'] }, product()), true);
  assert.equal(matchesStyle({ ...rule, titleWords: ['stud'] }, product()), false);
  assert.equal(matchesStyle({ ...rule, textWords: ['stud'] }, product()), true);
  assert.equal(matchesStyle({ ...rule, titleWords: ['zip'] }, product({ subcategory: 'mens-tees' })), false);
});

test('专题规则：关键词按词首匹配，不误伤单词内部', () => {
  const rule = { id: 'x', subcategory: 'mens-tees', titleWords: ['tee'] };
  assert.equal(matchesStyle(rule, product({ subcategory: 'mens-tees', title: 'Boxy Tee' })), true);
  assert.equal(matchesStyle(rule, product({ subcategory: 'mens-tees', title: 'Canteen Polo' })), false);
});

test('专题规则：可以跨分类收录', () => {
  const rule = { id: 'x', subcategory: 'mens-varsity', alsoIn: ['mens-leather'], titleWords: ['bomber'] };
  assert.deepEqual(ruleCategories(rule), ['mens-varsity', 'mens-leather']);
  assert.equal(matchesStyle(rule, product({ subcategory: 'mens-leather', title: 'Brown Bomber Jacket' })), true);
});

test('每个专题规则都有筛选条件，且编号不重复', () => {
  const { styles } = JSON.parse(readFileSync(new URL('../src/data/style-rules.json', import.meta.url), 'utf8'));
  assert.equal(new Set(styles.map((s: { id: string }) => s.id)).size, styles.length);
  for (const s of styles) assert.ok(s.attrs || s.titleWords || s.textWords, `${s.id} 没有筛选条件`);
});
