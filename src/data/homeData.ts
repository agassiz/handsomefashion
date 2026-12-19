import type { ImageMetadata } from 'astro';

import heroVarsityJackets from '@/assets/images/hero/home-varsity-jackets.jpg';
import heroHoodieSets from '@/assets/images/hero/home-hoodie-sets.jpg';
import heroTracksuit from '@/assets/images/hero/home-tracksuit.jpg';
import case1 from '@/assets/images/cases/case-1.jpg';
import case2 from '@/assets/images/cases/case-2.jpg';
import case3 from '@/assets/images/cases/case-3.jpg';
import jerseyBanner from '@/assets/images/featured/jersey-banner.jpg';
import missionBackground from '@/assets/images/home/mission-bg.jpg';
import workshopPoster from '@/assets/images/factory/workshop-poster.jpg';
import solutionEnterprise from '@/assets/images/home/solution-enterprise.jpg';
import solutionTrade from '@/assets/images/home/solution-trade.jpg';
import solutionRetail from '@/assets/images/home/solution-retail.jpg';
import solutionCreator from '@/assets/images/home/solution-creator.jpg';
import solutionDesigner from '@/assets/images/home/solution-designer.jpg';
import serviceOem from '@/assets/images/home/service-oem.jpg';
import servicePrivateLabel from '@/assets/images/home/service-private-label.jpg';

export interface HeroSlide {
  eyebrow: string;
  title: string;
  description: string;
  cta: { label: string; href: string };
  image: ImageMetadata;
  imageAlt: string;
}

export type FeatureIcon = 'idea' | 'garment' | 'equipment' | 'supply';

export interface FeatureStripItem {
  icon: FeatureIcon;
  title: string;
  href: string;
}

export interface CaseOverviewItem {
  headline: string;
  lines: string[];
  href: string;
  image: ImageMetadata;
  imageAlt: string;
}

export interface BrandWallItem {
  name: string;
  /** 文字标识的字形样式（虚构品牌，不使用真实品牌 Logo） */
  markClass: string;
}

export interface SolutionStageItem {
  title: string;
  summary: string;
  href: string;
  image: ImageMetadata;
}

export interface ServiceSplitItem {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  cta: { label: string; href: string };
  image: ImageMetadata;
  imageAlt: string;
  imageCaption: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    eyebrow: 'Handsome Fashion',
    title: 'Custom Streetwear, Made In Our Own Factory',
    description: 'Private label production in Dongguan, from 20 pieces per style and color.',
    cta: { label: 'Custom Now', href: '/contact/' },
    image: heroTracksuit,
    imageAlt: 'Front and back views of a model in an orange and black tracksuit with gold piping and an embroidered logo',
  },
  {
    eyebrow: 'Our Craft',
    title: 'Printing, Embroidery And Washing In-House',
    description: "Send a tech pack or a reference photo. We'll make the sample.",
    cta: { label: 'Design It', href: '/design/design-ability/' },
    image: heroVarsityJackets,
    imageAlt: 'Two models in royal blue varsity jackets with chenille patches and cream sleeves on a city street',
  },
  {
    eyebrow: 'Private Label',
    title: 'Your Logo, Your Fit, Your Label',
    description: 'Matching sets with custom prints, zipper pulls and neck labels.',
    cta: { label: 'Custom Now', href: '/service/private-customization/' },
    image: heroHoodieSets,
    imageAlt: 'Front and back views of two models in matching grey zip hoodie and sweatpant sets with logo prints',
  },
];

export const FEATURE_STRIP_ITEMS: FeatureStripItem[] = [
  { icon: 'idea', title: 'Original Design Built Around Demand', href: '/design/design-ability/' },
  { icon: 'garment', title: 'Rapid Sampling With Quality Checks', href: '/service/service-support/' },
  { icon: 'equipment', title: 'Modern Equipment With Strict Control', href: '/about/manufacturing/' },
  { icon: 'supply', title: 'Reliable Supply Chain From Yarn To Delivery', href: '/service/solution/' },
];

export const CASE_OVERVIEW = {
  eyebrow: 'Custom Case Overview',
  title: 'Custom Case Overview',
  items: [
    {
      headline: 'Acid Wash',
      lines: ['Heavyweight', 'T-Shirt Program'],
      href: '/products/category/mens/',
      image: case1,
      imageAlt: 'Models in acid-washed oversized T-shirts over a pile of dyed garments',
    },
    {
      headline: 'Camo Puff',
      lines: ['Quilted', 'Puffer Jacket'],
      href: '/service/private-customization/',
      image: case2,
      imageAlt: 'Model in a camouflage puffer jacket',
    },
    {
      headline: 'Knit Jersey',
      lines: ['Open-Mesh', 'Street Knitwear'],
      href: '/products/category/jersey/',
      image: case3,
      imageAlt: 'Model in a mint green knitted basketball vest',
    },
  ] satisfies CaseOverviewItem[],
};

export const BRAND_WALL = {
  /** 首页是否显示该栏目：暂时隐藏，换成真实合作品牌后改为 true */
  visible: false,
  eyebrow: 'Cooperation',
  title: 'Cooperation Brand',
  items: [
    { name: 'Northblock', markClass: 'font-black tracking-tighter uppercase' },
    { name: 'Kinetic', markClass: 'font-light tracking-[0.3em] lowercase' },
    { name: 'Monogrid', markClass: 'font-extrabold italic uppercase' },
    { name: 'Solar Club', markClass: 'font-serif font-bold italic' },
    { name: 'Rawform', markClass: 'font-mono font-bold tracking-tight uppercase' },
    { name: 'Foundry', markClass: 'font-black tracking-widest uppercase' },
    { name: 'Apex Div.', markClass: 'font-bold italic tracking-tighter uppercase' },
    { name: 'District 7', markClass: 'font-serif tracking-wide uppercase' },
  ] satisfies BrandWallItem[],
};

export const FEATURED_COLLECTION = {
  eyebrow: ['Handsome Fashion', 'Trends'],
  title: 'Jersey & Street Sports',
  paragraphs: [
    'Our jersey line takes cues from football, basketball, motorsport and baseball uniforms and reworks them as everyday streetwear, from boxy mesh tops to long-sleeve racing shirts.',
    'Breathable micro-mesh, rib collars, full-bleed sublimation and tackle-twill numbering can be mixed on one garment, so each drop carries its own identity.',
    'Every style can be adapted with your colors, numbers, woven patches and trims, for streetwear labels and club merchandise alike.',
  ],
  cta: { label: 'View More Jersey Design', href: '/products/category/jersey/' },
  image: jerseyBanner,
  imageAlt: 'Collage of sports-inspired jerseys in front of a floodlit stadium',
  bannerTitle: 'Jersey & Street Sports',
  bannerCaption: 'Custom football, basketball and racing-inspired streetwear.',
};

export const MISSION = {
  eyebrow: 'Mission',
  title: 'Studio-Grade Streetwear At Every Scale!',
  body: 'We connect creative vision with industrial execution. Transparent costing, responsible workshop standards and hands-on fabric development let independent labels ship with the same polish as established names, and give every community a way to wear its own story.',
  cta: { label: 'Designing Ability', href: '/design/design-ability/' },
  image: missionBackground,
};

export const ABOUT_VIDEO_DATA = {
  eyebrow: ['About', 'Handsome'],
  title: 'Step Inside The Workshop Behind Your Next Drop!',
  description:
    'Our Dongguan production floor brings pattern engineering, fabric inspection, cutting, printing, wash testing and final packing under one roof. Visit us in person or by video call, see how your garments are made, and talk through your project with the people who will build it.',
  posterImage: workshopPoster,
  posterAlt: 'Handsome Fashion workshop team packing finished hoodies',
  youtubeEmbedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0',
  cta: { label: 'Learn More', href: '/about/manufacturing/' },
};

/** 顺序对应首页拼贴位：上排窄、宽，下排宽、窄，右侧通高 */
export const SOLUTIONS = {
  title: 'Solutions For Every Brand Stage',
  items: [
    {
      title: 'For Established Brands',
      summary: 'A dedicated team and scalable capacity for full collections.',
      href: '/service/solution/',
      image: solutionEnterprise,
    },
    {
      title: 'For Trade Companies',
      summary: 'Dependable delivery and clear reporting for your clients.',
      href: '/service/service-support/',
      image: solutionTrade,
    },
    {
      title: 'For Retailers',
      summary: 'Private-label styles with quick replenishment for your stores.',
      href: '/service/solution/',
      image: solutionRetail,
    },
    {
      title: 'For KOLs & Creators',
      summary: 'Low starting quantities and guided merch development.',
      href: '/service/private-customization/',
      image: solutionCreator,
    },
    {
      title: 'For Designers',
      summary: 'Precise prototypes and close collaboration on your concepts.',
      href: '/design/design-ability/',
      image: solutionDesigner,
    },
  ] satisfies SolutionStageItem[],
};

export const SERVICE_SPLIT: ServiceSplitItem[] = [
  {
    eyebrow: 'OEM Service',
    title: 'Cut & Sew Streetwear Manufacturing',
    paragraphs: [
      'Bring your tech packs, measurements and artwork. Our engineers handle fabric sourcing, pattern grading, craft sampling and bulk production to your specification, with custom dye lots and fabric weights from 240 to 600GSM.',
      'Acid wash, puff print, chenille and distressing can be combined on one garment, and every order is inspected to AQL 2.5 before shipment.',
    ],
    cta: { label: 'Start OEM', href: '/service/solution/' },
    image: serviceOem,
    imageAlt: 'Model wearing a green and black varsity jacket with chenille patches',
    imageCaption: 'Made For Street Culture',
  },
  {
    eyebrow: 'Private Labels',
    title: 'Build Your Own Brand Look And Identity',
    paragraphs: [
      'Start from our tested streetwear blocks and make them yours with logo placement, custom dyed colors, woven neck labels, hangtags and branded packaging.',
      'It is the quickest route to market for a new label: low quantities per colorway let you validate a drop before you commit to a full run.',
    ],
    cta: { label: 'Start Private Labels', href: '/service/private-customization/' },
    image: servicePrivateLabel,
    imageAlt: 'Model wearing a black bomber jacket with dense embroidery',
    imageCaption: 'Made For Street Culture',
  },
];

export const BOTTOM_CTA = {
  title: "Haven't found the right style yet?",
  description:
    'Unusual fabrics, special fits, one-off finishes: send us the idea and we will work out how to make it.',
  cta: { label: "Tell us, we'll make it.", href: '/contact/' },
};
