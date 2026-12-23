export interface SocialLink {
  name: string;
  href: string;
}

export interface SiteConfig {
  brandName: string;
  brandShort: string;
  tagline: string;
  headerSlogan: string;
  description: string;
  email: string;
  phone: string;
  whatsapp: string;
  whatsappHref: string;
  /** 阿里巴巴国际站店铺 */
  alibabaStoreHref: string;
  /** 联系页右栏的联系人卡片 */
  contactPerson: { name: string; role: string; wechat: string };
  address: string;
  postcode: string;
  copyrightOwner: string;
  /** 公司成立年份 */
  foundingYear: string;
  socialLinks: SocialLink[];
  seo: {
    titleSuffix: string;
    defaultTitle: string;
    defaultDescription: string;
  };
}

export const SITE_CONFIG: SiteConfig = {
  brandName: 'Handsome Fashion',
  brandShort: 'HF',
  tagline: 'Custom Streetwear & Private Label Apparel Manufacturer',
  headerSlogan: 'Custom Streetwear Manufacturer For Independent Brands',
  description:
    'Independent streetwear OEM/ODM manufacturing partner delivering heavyweight fabrics, specialized wash and print crafts, and low-MOQ private label production.',
  email: 'viya@handsomefashion.cn',
  phone: '+86 15307695276',
  whatsapp: '8615307695276',
  whatsappHref: 'https://wa.me/8615307695276',
  alibabaStoreHref: 'https://dghandsomefashion.en.alibaba.com/',
  contactPerson: { name: 'Viya Chen', role: 'General Manager', wechat: '15307695276' },
  address: "4F, No. 277 Tai'an Road (Humen Section), Humen Town, Dongguan City, Guangdong Province, China",
  postcode: '523900',
  copyrightOwner: 'Dongguan Handsome Garment Co., Ltd.',
  foundingYear: '2014',
  socialLinks: [
    { name: 'Instagram', href: 'https://instagram.com/' },
    { name: 'YouTube', href: 'https://youtube.com/' },
    { name: 'LinkedIn', href: 'https://linkedin.com/' },
    { name: 'TikTok', href: 'https://tiktok.com/' },
  ],
  seo: {
    titleSuffix: ' | Handsome Fashion',
    defaultTitle: 'Handsome Fashion | Custom Streetwear & Private Label Manufacturer',
    defaultDescription:
      'Custom streetwear manufacturer specializing in varsity and bomber jackets, heavyweight hoodies, washed tees, private label trims, and flexible OEM/ODM production.',
  },
};
