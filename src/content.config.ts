import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { NEWS_CATEGORY_IDS, PRODUCT_CATEGORY_IDS } from './data/categories';

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      sku: z.string().min(1),
      category: z.enum(PRODUCT_CATEGORY_IDS),
      images: z.array(image()).min(1),
      moq: z.string().min(1),
      fabric: z.string().min(1),
      craft: z.string().min(1),
      leadTime: z.string().min(1),
      summary: z.string().min(1),
      specs: z
        .array(
          z.object({
            label: z.string().min(1),
            value: z.string().min(1),
          }),
        )
        .default([]),
      featured: z.boolean().default(false),
      order: z.number().int().default(100),
      draft: z.boolean().default(false),
    }),
});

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
      coverImage: image(),
      summary: z.string().min(1),
      author: z.string().default('Handsome Fashion Team'),
      draft: z.boolean().default(false),
    }),
});

export const collections = {
  products,
  pages,
  news,
};
