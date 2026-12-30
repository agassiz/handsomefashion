// 专题页的产品筛选规则（src/data/style-rules.json）。
// 页面（src/lib/style-pages.ts）和 sitemap 排除逻辑（astro.config.mjs）共用这一份，避免两边判断不一致。

/**
 * @typedef {object} StyleRule
 * @property {string} id
 * @property {string} subcategory 主分类：决定面包屑和“查看全部”链接
 * @property {string[]} [alsoIn] 同时收录产品的其他分类
 * @property {Record<string, string[]>} [attrs] 属性必须是列出的值之一；多个属性要同时满足
 * @property {string[]} [titleWords] 标题至少含其中一个词（按词首匹配，不分大小写）
 * @property {string[]} [textWords] 标题或摘要至少含其中一个词
 */

/** @param {StyleRule} rule */
export const ruleCategories = (rule) => [rule.subcategory, ...(rule.alsoIn ?? [])];

/** @param {string} text @param {string[]} words */
const hasWord = (text, words) => words.some((w) => new RegExp(`\\b${w}`, 'i').test(text));

/**
 * @param {StyleRule} rule
 * @param {{ subcategory: string; title: string; summary: string; attrs: Record<string, string> }} product
 */
export function matchesStyle(rule, product) {
  if (!ruleCategories(rule).includes(product.subcategory)) return false;
  if (rule.attrs && !Object.entries(rule.attrs).every(([key, values]) => values.includes(product.attrs[key]))) return false;
  if (rule.titleWords && !hasWord(product.title, rule.titleWords)) return false;
  if (rule.textWords && !hasWord(`${product.title} ${product.summary}`, rule.textWords)) return false;
  return true;
}
