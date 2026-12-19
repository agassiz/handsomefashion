/**
 * 联系页询盘问卷的选项清单。
 * 前端（InquirySurvey.astro）用它渲染，后端（functions/api/inquiry.ts）用它校验，
 * 选项值即邮件里显示的文字，改动时两边同时生效。
 * 每道题都是单选（可再次点击取消），必填题见后端 inquiry.ts。
 */

/** 与原站一致：身份与风格标签放在同一道必选单选题里 */
export const WHO_ARE_YOU = [
  'Retailer',
  'Brand Owner',
  'Import Buyer',
  'Wholesaler',
  'Trader',
  'E-commerce Seller',
  'Influencer / KOL',
  'Premium Streetwear',
  'Urban Streetwear',
  'Vintage Streetwear',
] as const;

export const DESIGN_NEEDS = [
  'Our Catalog Styles',
  'Custom Your Own Design',
  'Just Add My Logo',
  'Need Design Help',
] as const;

export const GARMENT_STYLES = [
  'T-shirts',
  'Hoodies & Sweatshirts',
  'Tank Tops',
  'Shorts',
  'Shirts & Blouses',
  'Jackets',
  'Coats',
  'Sweatpants & Joggers',
  'Cargo Pants',
  'Denim Pants',
  'Tracksuits & Sets',
  'Skirts & Dresses',
] as const;

export const QUANTITY_TIERS = [
  '20-99 Pieces',
  '100-199 Pieces',
  '200-499 Pieces',
  '500-999 Pieces',
  '1000-1999 Pieces',
  '2000-4999 Pieces',
  '5000+ Pieces',
] as const;

export const BUDGET_TIERS = [
  'Under US$3,000',
  'US$3,000-6,000',
  'US$6,000-10,000',
  'US$10,000-20,000',
  'US$20,000-30,000',
  'US$30,000-100,000',
  'Above US$100,000',
] as const;

export const DELIVERY_WINDOWS = [
  'Urgent (within 1 month)',
  'Standard (1-2 months)',
  'Flexible (2+ months)',
] as const;

export const INQUIRY_PURPOSES = [
  'Switching Supplier',
  'Starting a New Brand',
  'Sourcing New Products',
  'Expand My Market',
  'Sustainable Sourcing',
] as const;

/** PDF 图纸附件：随邮件发给业务邮箱 */
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
