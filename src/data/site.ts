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
  /** 阿里巴巴国际站店铺：页面上不放链接，只写进结构化数据，供搜索引擎识别同一家公司 */
  alibabaStoreHref: string;
  /** 联系页右栏的联系人卡片 */
  contactPerson: { name: string; role: string; wechat: string };
  address: string;
  postcode: string;
  copyrightOwner: string;
  /** 公司成立年份 */
  foundingYear: string;
  /** 打样周期 */
  sampleTime: string;
  /** 社会责任审核，与 about/certification 页一致；每年复审后更新 */
  audit: string;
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
  copyrightOwner: 'Dongguan Handsome Fashion Garment Co., Ltd',
  foundingYear: '2014',
  sampleTime: '3-7 days',
  audit: 'amfori BSCI social audit by SGS on 6 February 2026, valid until 12 February 2027',
  seo: {
    titleSuffix: ' | Handsome Fashion',
    defaultTitle: 'Handsome Fashion | Custom Streetwear & Private Label Manufacturer',
    defaultDescription:
      'Custom streetwear manufacturer specializing in varsity and bomber jackets, heavyweight hoodies, washed tees, private label trims, and flexible OEM/ODM production.',
  },
};
