// YouTube 链接解析：后台保存校验与详情页展示共用，只认 YouTube 官方域名下的视频链接。

const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);

/** 从 watch / youtu.be / shorts / embed 链接中取出 11 位视频 ID；不是合法 YouTube 视频链接时返回 null */
export function youtubeId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  let id: string | null = null;
  if (parsed.hostname === 'youtu.be') {
    id = parsed.pathname.slice(1).split('/')[0];
  } else if (HOSTS.has(parsed.hostname)) {
    const [first, second] = parsed.pathname.split('/').filter(Boolean);
    if (first === 'watch') id = parsed.searchParams.get('v');
    else if (first === 'shorts' || first === 'embed') id = second ?? null;
  }
  return id && ID.test(id) ? id : null;
}

/** 隐私增强模式的嵌入地址（访客点击播放前不加载 YouTube Cookie） */
export const youtubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
