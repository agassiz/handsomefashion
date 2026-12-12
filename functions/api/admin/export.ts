// 导出全部数据（含草稿与下架），用于备份
import type { AdminContext } from '../../lib/admin-http.ts';
import { loadCatalogState, loadImages } from '../../lib/catalog-store.ts';

export const onRequestGet = async ({ env }: AdminContext) => {
  const body = {
    exportedAt: new Date().toISOString(),
    ...(await loadCatalogState(env.DB)),
    images: await loadImages(env.DB),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="catalog-backup-${body.exportedAt.slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
};
