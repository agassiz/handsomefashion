// 产品图片只输出一套共用尺寸，避免同一张图生成多份近似文件（Cloudflare Pages 单站文件数有上限）。
// 不要在页面里直接读取 image.src / image.width：Astro 会因此把原始 JPG 也输出到网站。
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

const QUALITY = 70;
const CARD_WIDTHS = [240, 360, 480];
const DETAIL_WIDTHS = [480, 1000];

const CARD_SIZES = '(min-width: 1280px) 235px, (min-width: 1024px) 30vw, 45vw';

/** 列表卡片、心愿单用的缩略图 */
export const cardImage = (src: ImageMetadata, loading: 'eager' | 'lazy' = 'lazy') =>
  getImage({ src, width: 480, widths: CARD_WIDTHS, sizes: CARD_SIZES, quality: QUALITY, loading });

/** 分享到 WhatsApp、LinkedIn 等用的 JPG（部分平台不支持 WebP），每款一张 */
export const shareImage = (src: ImageMetadata) => getImage({ src, width: 800, format: 'jpeg', quality: 75 });

/** 详情页主图、图库缩略图和大图展示；480px 一档与卡片共用同一个文件 */
export const detailImage = (src: ImageMetadata, loading: 'eager' | 'lazy' = 'lazy') =>
  getImage({ src, width: 1000, widths: DETAIL_WIDTHS, quality: QUALITY, loading });
