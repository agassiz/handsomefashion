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
  /** 联系页右栏的联系人卡片 */
  contactPerson: { name: string; role: string; wechat: string };
  address: string;
  workingHours: string;
  copyrightOwner: string;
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
  email: 'sales@handsomefashion.example.com',
  phone: '+86 769 8000 0000',
  whatsapp: '+86 138 0000 0000',
  whatsappHref: 'https://wa.me/8613800000000',
  contactPerson: { name: 'Alex Chen', role: 'General Manager', wechat: 'handsomefashion-sales' },
  address: 'No. 88 Industrial Avenue, Dongguan, Guangdong, China',
  workingHours: 'Mon - Sat: 09:00 - 18:30 (GMT+8)',
  copyrightOwner: 'Handsome Fashion Apparel Co., Ltd.',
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
      'Custom streetwear manufacturer specializing in heavyweight hoodies, acid-wash tees, sports jerseys, private label trims, and flexible OEM/ODM production.',
  },
};
