// 分类页的搜索标题、描述和介绍文案。内容依据目录里的真实面料、工艺和起订量编写；
// 没有列在这里的分类使用后台填写的名称和描述。
export interface CategorySeo {
  heading: string;
  title: string;
  description: string;
  intro: string[];
  /** 相关采购指南（src/content/news 的文件名） */
  guide?: string;
}

export const CATEGORY_SEO: Record<string, CategorySeo> = {
  mens: {
    heading: "Custom Men's Streetwear",
    title: "Custom Men's Streetwear Manufacturer",
    description:
      'Custom menswear made in Dongguan, China: varsity jackets, hoodies, tracksuits, tees and pants. MOQ 50 pcs per style, bulk production in 18-25 days.',
    intro: [
      'Browse men\'s styles our team can adapt for your brand, from varsity jackets and heavyweight hoodies to tracksuits, tees and pants. Each style can be changed in fabric, color, artwork, labels and packaging.',
      'The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-varsity': {
    heading: 'Custom Varsity & Bomber Jackets',
    title: 'Custom Varsity Jackets Manufacturer - MOQ 50',
    description:
      'Custom varsity, letterman and bomber jackets in wool blend, faux leather or nylon, with chenille patches and embroidery. MOQ 50 pcs per style.',
    guide: 'custom-varsity-jacket-moq-cost-timeline',
    intro: [
      'Build a varsity, letterman or bomber jacket around your own artwork. Choose a wool-blend, faux leather, nylon, corduroy or canvas body, then set the sleeve color, striped ribbing and snaps or zipper.',
      'Chenille patches, embroidery and applique are the most common decorations in this range. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-hoodies': {
    heading: "Custom Men's Hoodies",
    title: 'Custom Hoodies Manufacturer - Heavyweight & Zip-Up',
    description:
      'Custom pullover and zip-up hoodies in cotton fleece and French terry, with screen print, applique, embroidery or acid wash. MOQ 50 pcs per style.',
    guide: 'hoodie-fabric-weight-gsm-guide',
    intro: [
      'Pullover and zip-up hoodies in cotton fleece, cotton-blend fleece and French terry. Most styles use an oversized or relaxed fit, and fabric weight can be set to suit your brand.',
      'Finish them with screen print, applique, embroidery, chenille patches or an acid wash. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-sweatshirts': {
    heading: "Custom Men's Sweatshirts",
    title: 'Custom Sweatshirts Manufacturer - Crewneck & Half-Zip',
    description:
      'Custom crewneck, quarter-zip and polo-collar sweatshirts in fleece, waffle knit and French terry. Your print, embroidery and labels. MOQ 50 pcs.',
    guide: 'hoodie-fabric-weight-gsm-guide',
    intro: [
      'Crewneck, quarter-zip, half-zip and polo-collar sweatshirts in cotton-blend fleece, waffle knit and French terry. Fits run from regular to oversized, with a few cropped options.',
      'Add your graphics with screen print, embroidery, applique or an all-over print. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-tees': {
    heading: "Custom Men's T-Shirts & Polos",
    title: 'Custom T-Shirts Manufacturer - Oversized Tees & Polos',
    description:
      'Custom oversized tees, long sleeves, polos and mesh jerseys in cotton jersey, waffle knit and polyester mesh. Print or embroidery. MOQ 50 pcs.',
    guide: 'acid-wash-garment-wash-pigment-dye',
    intro: [
      'Oversized tees, long sleeves, rugby and polo shirts, and mesh jerseys. Most are made in cotton jersey, with waffle knit and polyester mesh for texture or sportswear styling.',
      'Choose screen print, embroidery, garment wash, acid wash or full sublimation. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-pants': {
    heading: "Custom Men's Pants & Sweatpants",
    title: 'Custom Sweatpants & Track Pants Manufacturer',
    description:
      'Custom wide-leg sweatpants, flared joggers and nylon track pants with print, applique or embroidery. Drawstring waist, your labels. MOQ 50 pcs.',
    guide: 'what-to-include-in-a-tech-pack',
    intro: [
      'Wide-leg and flared sweatpants, joggers and track pants, mostly in a relaxed fit. Fabrics include cotton and cotton-blend fleece, French terry and nylon.',
      'Decorate the leg with screen print, applique, embroidery or contrast panels. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-leather': {
    heading: 'Custom Faux Leather & Suede-Look Jackets',
    title: 'Custom Faux Leather Jackets Manufacturer - MOQ 50',
    description:
      'Custom biker, racer and bomber jackets in faux leather and suede-look fabric, with distressed finishes, embroidery or embossing. MOQ 50 pcs.',
    guide: 'faux-leather-jacket-material-guide',
    intro: [
      'Biker, racer, bomber and collared jackets in PU faux leather, leather-look and suede-look fabrics. Choose a smooth surface or a distressed finish.',
      'Add embroidery, an embossed logo, a print or contrast panels, plus your own hardware and lining. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-outerwear': {
    heading: 'Custom Outerwear, Work & Denim Jackets',
    title: 'Custom Jackets Manufacturer - Work, Denim & Nylon',
    description:
      'Custom work jackets, denim jackets, windbreakers and sherpa fleece in twill, canvas, corduroy and nylon. Your logo and trims. MOQ 50 pcs.',
    guide: 'how-to-read-a-clothing-factory-quote',
    intro: [
      'Work jackets, denim jackets, windbreakers, track jackets and sherpa fleece. Fabrics include nylon, cotton twill, washed denim, canvas, corduroy and sherpa.',
      'Change the collar, pockets, lining and hardware, then add embroidery, print, patchwork or a garment wash. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-sets': {
    heading: 'Custom Tracksuits & Sweat Sets',
    title: 'Custom Tracksuits Manufacturer - Sweat & Track Sets',
    description:
      'Custom hoodie-and-pants sets, nylon tracksuits and velour sets with print, embroidery or applique on both pieces. MOQ 50 pcs per style.',
    guide: 'hoodie-fabric-weight-gsm-guide',
    intro: [
      'Matching hoodie-and-pants sets, crewneck sweat sets and zip-up tracksuits. Choose cotton or cotton-blend fleece for a heavier set, or nylon for a lighter track style.',
      'Artwork can run across both the top and the pants in screen print, embroidery, applique or chenille. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
  'mens-shorts': {
    heading: 'Custom Shorts & Short Sets',
    title: 'Custom Shorts Manufacturer - Sweat, Mesh & Short Sets',
    description:
      'Custom sweat shorts, mesh shorts and matching tee-and-short sets in cotton jersey, fleece, nylon and mesh. Print, patchwork or wash. MOQ 50 pcs.',
    guide: 'clothing-sample-process',
    intro: [
      'Sweat shorts, mesh shorts and matching sets with a tee, jersey or hoodie. Fabrics include cotton jersey, fleece, French terry, nylon and polyester mesh.',
      'Popular finishes include acid wash, screen print and patchwork panels. The minimum order is 50 pieces per style, with bulk production in 18-25 days.',
    ],
  },
};
