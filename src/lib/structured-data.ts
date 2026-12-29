// schema.org 结构化数据（JSON-LD）：只输出页面上看得到、且能确认的信息。
// 产品没有公开价格和真实评价，因此不写 offers / review，不能为了富媒体结果编造。
import { SITE_CONFIG } from '../data/site.ts';

export type JsonLd = Record<string, unknown>;

const ORGANIZATION_PATH = '/#organization';
const abs = (path: string, site: URL) => new URL(path, site).toString();

const organizationRef = (site: URL): JsonLd => ({
  '@type': 'Organization',
  '@id': abs(ORGANIZATION_PATH, site),
  name: SITE_CONFIG.brandName,
  url: abs('/', site),
});

export function organizationLd(site: URL): JsonLd {
  const { address } = SITE_CONFIG;
  return {
    '@context': 'https://schema.org',
    ...organizationRef(site),
    legalName: SITE_CONFIG.copyrightOwner,
    description: SITE_CONFIG.description,
    foundingDate: SITE_CONFIG.foundingYear,
    logo: abs('/favicon.svg', site),
    email: SITE_CONFIG.email,
    telephone: SITE_CONFIG.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: address.split(', Humen Town')[0],
      addressLocality: 'Dongguan',
      addressRegion: 'Guangdong',
      postalCode: SITE_CONFIG.postcode,
      addressCountry: 'CN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      email: SITE_CONFIG.email,
      telephone: SITE_CONFIG.phone,
      availableLanguage: ['English', 'Chinese'],
    },
    sameAs: [SITE_CONFIG.alibabaStoreHref],
  };
}

export function websiteLd(site: URL): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.brandName,
    url: abs('/', site),
    inLanguage: 'en',
    publisher: { '@id': abs(ORGANIZATION_PATH, site) },
  };
}

/** 中间没有链接的层级（如内页的栏目名）不输出：规范要求除最后一级外都有网址 */
export function breadcrumbLd(crumbs: { label: string; href?: string }[], site: URL): JsonLd {
  const items = [{ label: 'Home', href: '/' }, ...crumbs].filter((c, i, all) => c.href || i === all.length - 1);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: abs(c.href, site) } : {}),
    })),
  };
}

export interface ProductLdInput {
  slug: string;
  sku: string;
  title: string;
  summary: string;
  categoryName: string;
  color?: string;
  material?: string;
  /** 页面规格表里的其余参数 */
  properties: { label: string; value: string }[];
  images: string[];
}

export function productLd(p: ProductLdInput, site: URL): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.title,
    description: p.summary,
    sku: p.sku,
    url: abs(`/products/${p.slug}/`, site),
    image: p.images.map((src) => abs(src, site)),
    category: p.categoryName,
    brand: { '@type': 'Brand', name: SITE_CONFIG.brandName },
    manufacturer: organizationRef(site),
    countryOfOrigin: { '@type': 'Country', name: 'China' },
    ...(p.color ? { color: p.color } : {}),
    ...(p.material ? { material: p.material } : {}),
    additionalProperty: p.properties.map((s) => ({ '@type': 'PropertyValue', name: s.label, value: s.value })),
  };
}

/** 分类页、专题页：列出本页展示的产品 */
export function collectionLd(
  c: { name: string; description: string; path: string; products: { slug: string; title: string }[] },
  site: URL,
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: c.name,
    description: c.description,
    url: abs(c.path, site),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: c.products.length,
      itemListElement: c.products.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.title,
        url: abs(`/products/${p.slug}/`, site),
      })),
    },
  };
}

export function articleLd(
  a: { title: string; summary: string; path: string; image: string; published: Date; updated?: Date },
  site: URL,
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.title,
    description: a.summary,
    image: abs(a.image, site),
    datePublished: a.published.toISOString(),
    ...(a.updated && { dateModified: a.updated.toISOString() }),
    mainEntityOfPage: abs(a.path, site),
    author: organizationRef(site),
    publisher: organizationRef(site),
  };
}

export function videoLd(
  v: { name: string; description: string; embedUrl: string; thumbnail: string; uploadDate: string; duration: string },
  site: URL,
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.name,
    description: v.description,
    thumbnailUrl: abs(v.thumbnail, site),
    uploadDate: v.uploadDate,
    duration: v.duration,
    embedUrl: v.embedUrl,
    publisher: organizationRef(site),
  };
}

export function faqLd(items: { question: string; answer: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: i.answer },
    })),
  };
}

/** 转义 <，避免内容里出现 </script> 时提前结束标签 */
export const serializeLd = (data: JsonLd) => JSON.stringify(data).replace(/</g, '\\u003c');
