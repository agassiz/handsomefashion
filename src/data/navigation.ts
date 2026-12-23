import { PRODUCT_CATEGORIES } from './categories';

export interface NavLinkItem {
  label: string;
  href: string;
  description?: string;
}

export interface NavGroupItem {
  label: string;
  href: string;
  children?: NavLinkItem[];
}

export interface FooterColumn {
  title: string;
  links: NavLinkItem[];
}

const DESIGN_LINKS: NavLinkItem[] = [
  {
    label: 'Design Ability',
    href: '/design/design-ability/',
    description: 'Tech packs, pattern grading, and 3D sampling support',
  },
  {
    label: 'Fabric',
    href: '/design/fabric/',
    description: '400-600gsm French terry, heavyweight jersey, and technical weaves',
  },
  {
    label: 'Craft',
    href: '/design/craft/',
    description: 'Acid wash, puff print, distress, chenille & heavy embroidery',
  },
  {
    label: 'Garment Accessories',
    href: '/design/garment-accessories/',
    description: 'Custom woven labels, YKK hardware, hangtags & packaging',
  },
];

const SERVICE_LINKS: NavLinkItem[] = [
  {
    label: 'Solution',
    href: '/service/solution/',
    description: 'Tailored OEM & ODM workflows for every brand stage',
  },
  {
    label: 'Service Support',
    href: '/service/service-support/',
    description: 'Dedicated merchandising, sampling, and QC inspection',
  },
  {
    label: 'Private Customization',
    href: '/service/private-customization/',
    description: 'Exclusive capsule development for creators and studios',
  },
  {
    label: 'Catalog Download',
    href: '/service/catalog-download/',
    description: 'Seasonal lookbooks, fabric cards, and measurement charts',
  },
  {
    label: 'Order Tracking',
    href: '/service/order-tracking/',
    description: 'Submit your PO reference to check live production status',
  },
  {
    label: 'Price Explanation',
    href: '/service/price-explanation/',
    description: 'Transparent unit costing breakdown by MOQ and craft',
  },
  {
    label: 'FAQ',
    href: '/service/faq/',
    description: 'Answers on MOQs, sampling lead times, and global shipping',
  },
];

const ABOUT_LINKS: NavLinkItem[] = [
  {
    label: 'About Us',
    href: '/about/about-us/',
    description: 'Our story, mission, and global streetwear manufacturing vision',
  },
  {
    label: 'Manufacturing',
    href: '/about/manufacturing/',
    description: 'Cutting, sewing, wash house, and 5-stage QC lines',
  },
  {
    label: 'Audit & Inspection',
    href: '/about/certification/',
    description: 'amfori BSCI social audit and AQL 2.5 inspection',
  },
];

const PRODUCT_NAV_LINKS: NavLinkItem[] = [
  {
    label: 'All Products',
    href: '/products/',
    description: 'Browse our complete custom streetwear silhouette catalog',
  },
  ...PRODUCT_CATEGORIES.map((category) => ({
    label: category.name,
    href: category.href,
    description: category.description,
  })),
];

/** 内页侧栏目录：按内容 section 取同组链接 */
export const SECTION_LINKS: Record<'design' | 'service' | 'about', NavLinkItem[]> = {
  design: DESIGN_LINKS,
  service: SERVICE_LINKS,
  about: ABOUT_LINKS,
};

function pickLinks(links: NavLinkItem[], hrefs: string[]): NavLinkItem[] {
  return links.filter((link) => hrefs.includes(link.href));
}

export const HEADER_NAV: NavGroupItem[] = [
  { label: 'Design', href: '/design/design-ability/', children: DESIGN_LINKS },
  {
    label: 'Manufacturing',
    href: '/about/manufacturing/',
    children: pickLinks(ABOUT_LINKS, ['/about/manufacturing/', '/about/certification/']),
  },
  {
    label: 'Custom Service',
    href: '/service/private-customization/',
    children: pickLinks(SERVICE_LINKS, [
      '/service/private-customization/',
      '/service/price-explanation/',
    ]),
  },
  {
    label: 'Solution',
    href: '/service/solution/',
    children: pickLinks(SERVICE_LINKS, ['/service/solution/', '/service/service-support/']),
  },
  { label: 'Products', href: '/products/', children: PRODUCT_NAV_LINKS },
  {
    label: 'About Us',
    href: '/about/about-us/',
    children: [
      ...pickLinks(ABOUT_LINKS, ['/about/about-us/']),
      { label: 'News & Blog', href: '/blog/' },
    ],
  },
  {
    label: 'Support',
    href: '/service/faq/',
    children: pickLinks(SERVICE_LINKS, [
      '/service/catalog-download/',
      '/service/order-tracking/',
      '/service/faq/',
    ]),
  },
  { label: 'Contact', href: '/contact/' },
];

export const FOOTER_COLUMNS: FooterColumn[] = [
  { title: 'Design', links: DESIGN_LINKS },
  { title: 'Service', links: [...SERVICE_LINKS, { label: 'Blog', href: '/blog/' }] },
  { title: 'About Us', links: ABOUT_LINKS },
  { title: 'Product', links: PRODUCT_NAV_LINKS },
];
