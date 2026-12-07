import type { Release } from './releasePolicy';
import { productVersion } from './site';

const sessionId = Math.floor(Date.now() / 1000);

/** 首页与文档沿用同一匿名访问标识和统计接口。 */
export function recordSiteEvent(
  event: 'page_view' | 'download_click',
  pagePath: string,
  release: Release | null,
) {
  try {
    const clientId = localStorage.getItem('sleepy-analytics-id') || crypto.randomUUID();
    localStorage.setItem('sleepy-analytics-id', clientId);
    void fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        event,
        clientId,
        version: release?.version ?? productVersion,
        channel: release?.channel ?? 'stable',
        platform: 'web',
        sessionId,
        pagePath,
      }),
    }).catch(() => {});
  } catch {
    // 浏览器禁用存储时，照常显示页面与下载入口。
  }
}
