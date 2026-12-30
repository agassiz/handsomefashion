// 上线后运行 npm run indexnow：把线上 sitemap 里的网址提交给支持 IndexNow 的搜索引擎（Bing、Yandex 等，不含 Google）。
// 校验文件 public/<key>.txt 按协议要求公开，不是密钥。
import { readFileSync, readdirSync } from 'node:fs';

const HOST = 'www.handsomefashionfactory.com';
const publicDir = new URL('../public/', import.meta.url);
const keyFile = readdirSync(publicDir).find((name) => /^[0-9a-f]{32}\.txt$/.test(name));
if (!keyFile) throw new Error('public 目录缺少 IndexNow 校验文件');
const key = readFileSync(new URL(keyFile, publicDir), 'utf8').trim();

async function getText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} 返回 ${res.status}`);
  return res.text();
}
const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

if ((await getText(`https://${HOST}/${keyFile}`)).trim() !== key) throw new Error('线上校验文件与本地不一致，请先发布网站');

const sitemaps = locs(await getText(`https://${HOST}/sitemap-index.xml`));
const urlList = (await Promise.all(sitemaps.map(getText))).flatMap(locs);
if (urlList.length === 0) throw new Error('sitemap 里没有网址');

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList }),
});
if (!res.ok) throw new Error(`IndexNow 返回 ${res.status}：${await res.text()}`);
console.log(`已提交 ${urlList.length} 个网址（HTTP ${res.status}）`);
