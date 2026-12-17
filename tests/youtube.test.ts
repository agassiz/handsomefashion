import test from 'node:test';
import assert from 'node:assert/strict';
import { youtubeId } from '../src/lib/youtube.ts';

test('从各种 YouTube 链接中取出视频 ID，非 YouTube 或格式错误的链接返回 null', () => {
  const id = 'dQw4w9WgXcQ';
  for (const url of [
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`,
  ]) {
    assert.equal(youtubeId(url), id, url);
  }

  for (const url of [
    'not a url',
    `javascript:alert(1)//youtube.com/watch?v=${id}`,
    `https://evil-youtube.com/watch?v=${id}`,
    `https://youtube.com.evil.com/watch?v=${id}`,
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/channel/UC1234567890',
    `https://vimeo.com/${id}`,
  ]) {
    assert.equal(youtubeId(url), null, url);
  }
});
