// 产品详情页的全站通用内容（侧栏卖点卡片、供应商检验清单）。所有产品共用一份，改这里即可全站生效。

export interface PromoCard {
  title: string;
  intro: string;
  points: string[];
  cta: string;
}

export interface ChecklistItem {
  title: string;
  text: string;
}

export const SUPPLIER_PROMOS: PromoCard[] = [
  {
    title: 'Looking for a reliable, stable supplier?',
    intro: 'Handsome Fashion works as your long-term production partner:',
    points: [
      'A. Design support: our pattern makers and designers turn sketches or tech packs into production-ready samples.',
      'B. Fabric & craft range: heavyweight cottons, washes, prints and embroidery handled under one roof.',
      'C. Quality control: inline checks and a final inspection on every order before it ships.',
      'D. Transparent pricing: quotes built around your quantity and specification, direct from the factory.',
      'E. On-time delivery: bulk production usually completes in 18–25 days with weekly updates.',
    ],
    cta: 'Contact Us For OEM',
  },
  {
    title: 'Want to reduce inventory risk?',
    intro: 'Launch new styles without overstocking:',
    points: [
      'A. Low MOQ per style, so you can test a new drop with limited stock.',
      'B. Proto samples ready in 7–10 working days.',
      'C. Mix colors and sizes within one order.',
      'D. Approved patterns are kept on file, so repeat orders move faster.',
    ],
    cta: 'Request A Sample',
  },
];

export const SUPPLIER_CHECKLIST: { title: string; items: ChecklistItem[] } = {
  title: 'How To Choose A Reliable Supplier',
  items: [
    {
      title: 'A. Fast Sampling',
      text: 'Proto samples are ready in 7–10 working days, so you can check fit, fabric and craft before committing to bulk.',
    },
    {
      title: 'B. In-house Development',
      text: 'Our pattern room and design team adapt fits, fabrics and trims to your brand, from tech pack to first sample.',
    },
    {
      title: 'C. Strict Quality Control',
      text: 'Fabric, cutting, sewing and finishing are checked at every stage, with a final inspection before packing.',
    },
    {
      title: 'D. Cost-effective Pricing',
      text: 'Factory-direct pricing scaled to your order quantity, without a trading-company markup.',
    },
    {
      title: 'E. On-Time Delivery',
      text: 'Bulk production typically takes 18–25 days. You get weekly progress updates and early notice of any delay.',
    },
  ],
};
