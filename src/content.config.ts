import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { NEWS_CATEGORY_IDS } from './data/categories';

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: ({ image }) => {
    const zigzagBlock = z.object({
      type: z.literal('zigzag'),
      eyebrow: z.string().optional(),
      title: z.string().min(1),
      body: z.string().min(1),
      bullets: z.array(z.string()).default([]),
      image: image().optional(),
      imageAlt: z.string().optional(),
      reverse: z.boolean().default(false),
    });

    const gridBlock = z.object({
      type: z.literal('grid'),
      eyebrow: z.string().optional(),
      title: z.string().min(1),
      subtitle: z.string().optional(),
      columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
      items: z
        .array(
          z.object({
            title: z.string().min(1),
            description: z.string().min(1),
            badge: z.string().optional(),
            image: image().optional(),
          }),
        )
        .min(1),
    });

    const certificatesBlock = z.object({
      type: z.literal('certificates'),
      title: z.string().min(1),
      subtitle: z.string().optional(),
      items: z
        .array(
          z.object({
            name: z.string().min(1),
            issuer: z.string().min(1),
            code: z.string().optional(),
            description: z.string().min(1),
            image: image().optional(),
          }),
        )
        .min(1),
    });

    const faqBlock = z.object({
      type: z.literal('faq'),
      title: z.string().min(1),
      subtitle: z.string().optional(),
      items: z
        .array(
          z.object({
            question: z.string().min(1),
            answer: z.string().min(1),
          }),
        )
        .min(1),
    });

    const downloadBlock = z.object({
      type: z.literal('download'),
      title: z.string().min(1),
      subtitle: z.string().optional(),
      items: z
        .array(
          z.object({
            title: z.string().min(1),
            format: z.string().min(1),
            size: z.string().min(1),
            description: z.string().min(1),
            href: z.string().optional(),
            requiresInquiry: z.boolean().default(true),
          }),
        )
        .min(1),
    });

    const trackingBlock = z.object({
      type: z.literal('tracking'),
      title: z.string().min(1),
      subtitle: z.string().optional(),
    });

    const ctaBlock = z.object({
      type: z.literal('cta'),
      title: z.string().min(1),
      description: z.string().min(1),
      buttonText: z.string().default('Start Custom Inquiry'),
      buttonHref: z.string().default('/contact/'),
    });

    const richTextBlock = z.object({
      type: z.literal('richText'),
      title: z.string().optional(),
      paragraphs: z.array(z.string().min(1)).min(1),
    });

    return z.object({
      title: z.string().min(1),
      subtitle: z.string().min(1),
      section: z.enum(['design', 'service', 'about']),
      heroImage: image().optional(),
      seoDescription: z.string().min(1),
      /** 没有搜索价值的功能页设为 true；astro.config.mjs 会同时把它移出 sitemap */
      noIndex: z.boolean().default(false),
      blocks: z
        .array(
          z.discriminatedUnion('type', [
            zigzagBlock,
            gridBlock,
            certificatesBlock,
            faqBlock,
            downloadBlock,
            trackingBlock,
            ctaBlock,
            richTextBlock,
          ]),
        )
        .default([]),
    });
  },
});

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      category: z.enum(NEWS_CATEGORY_IDS),
      publishDate: z.coerce.date(),
      /** 只在事实内容（起订量、交期、数据等）有改动时填写；改错字、加链接不算 */
      updatedDate: z.coerce.date().optional(),
      coverImage: image(),
      summary: z.string().min(1),
      author: z.string().default('Handsome Fashion Team'),
      draft: z.boolean().default(false),
    }).refine((d) => !d.updatedDate || d.updatedDate >= d.publishDate, 'updatedDate 不能早于 publishDate'),
});

export const collections = {
  pages,
  news,
};
