import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { productVersion } from './site';
import { siteOrigin } from './seo';
import { currentRoute, navigationEvent } from './routing';
import { channelReleases, type Release } from './releasePolicy';
export type { Release } from './releasePolicy';

type ReleaseState = { release: Release | null; testRelease: Release | null; loading: boolean; mobileDevice: boolean };
/** Chromium 系浏览器才有 userAgentData，Safari/Firefox 没有该字段。 */
type NavigatorWithUAData = Navigator & { userAgentData?: { mobile?: boolean } };
const emptyRelease = { release: null, testRelease: null };
const ReleaseContext = createContext<ReleaseState>({ ...emptyRelease, loading: true, mobileDevice: false });
const handoffUrl = `${siteOrigin}/#download`;
const sessionId = Math.floor(Date.now() / 1000);

export function ReleaseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ReleaseState>({ ...emptyRelease, loading: true, mobileDevice: false });
  // 只在挂载时按 UA 判定一次，不随窗口尺寸或指针类型变化。
  useEffect(() => {
    const nav = navigator as NavigatorWithUAData;
    // iPadOS 请求桌面网站时可能使用 Mac UA。
    const iPad = nav.platform === 'MacIntel' && nav.maxTouchPoints > 1;
    setState(prev => ({ ...prev, mobileDevice: nav.userAgentData?.mobile === true || iPad
      || /Android|iPhone|iPad|iPod|Windows Phone|HarmonyOS|Mobile/i.test(nav.userAgent) }));
  }, []);
  // 窗口尺寸变化时保留已取得的版本信息。
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    let active = true;
    void (async () => {
      const results = await Promise.allSettled((['stable', 'test'] as const).map(async channel => {
        const response = await fetch(`/api/releases/${channel}`, { signal: controller.signal });
        if (response.status === 404) return null;
        if (!response.ok) throw Error('版本信息暂不可用');
        return response.json() as Promise<unknown>;
      }));
      const values = results.map(result => result.status === 'fulfilled' ? result.value : null);
      if (active) setState(prev => ({ ...channelReleases(values[0], values[1]), loading: false, mobileDevice: prev.mobileDevice }));
    })().catch(() => { if (active) setState(prev => ({ ...emptyRelease, loading: false, mobileDevice: prev.mobileDevice })); })
      .finally(() => window.clearTimeout(timer));
    return () => { active = false; controller.abort(); window.clearTimeout(timer); };
  }, []);
  return <ReleaseContext.Provider value={state}>{children}</ReleaseContext.Provider>;
}
export function useRelease() { return useContext(ReleaseContext); }

export function downloadHref(release: Release) {
  return release.url.replace(/\/([^/]+)$/, `/${release.sha256.toLowerCase()}/$1`);
}

export function recordEvent(event: 'page_view' | 'download_click', release: Release | null) {
  try {
    const clientId = localStorage.getItem('sleepy-analytics-id') || crypto.randomUUID();
    localStorage.setItem('sleepy-analytics-id', clientId);
    const route = currentRoute().path;
    void fetch('/api/events', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ event, clientId, version: release?.version ?? productVersion, channel: release?.channel ?? 'stable',
        platform: 'web', sessionId, pagePath: route }),
    }).catch(() => {});
  } catch { /* 浏览器禁用存储时，不影响页面和下载。 */ }
}

export function DownloadButton({ className, label }: { className?: string; label?: string }) {
  const { release, loading, mobileDevice } = useRelease();
  if (mobileDevice) return <MobileDownloadButton className={className} />;
  if (!release) return <button className={className} type="button" disabled
    title={loading ? undefined : '暂未获取到可用安装包信息'}>
    {loading ? '获取下载信息…' : '下载暂不可用'}
  </button>;
  return <a className={className} href={downloadHref(release)} onClick={() => recordEvent('download_click', release)}>
    下载 Windows 版{label?.includes('↗') ? ' ↗' : ''}
  </a>;
}

/** 手机与平板访问时主按钮改为复制官网地址，方便回到 Windows 电脑上继续下载。 */
function MobileDownloadButton({ className }: { className?: string }) {
  const [status, setStatus] = useState<'idle' | 'pending' | 'copied' | 'error'>('idle');
  // 异步复制返回前组件可能已卸载，此时不再写入状态。
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const text = { idle: '复制官网地址', pending: '正在复制…', copied: '已复制官网地址', error: '重新复制官网地址' }[status];
  const fade = {
    initial: { opacity: 0, y: 5 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -5 },
    transition: { duration: 0.18 },
  };
  async function copy() {
    if (status === 'pending') return;
    setStatus('pending');
    try {
      await navigator.clipboard.writeText(handoffUrl);
      if (mounted.current) setStatus('copied');
    } catch {
      if (mounted.current) setStatus('error');
    }
  }
  return (
    <div className="download-handoff">
      <button type="button" className={`${className ?? ''} download-handoff__button`} onClick={copy}
        disabled={status === 'pending'} aria-busy={status === 'pending'}>
        <span className="download-handoff__label" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={status} {...fade}>{text}</motion.span>
          </AnimatePresence>
        </span>
      </button>
      <AnimatePresence>
        {status === 'error' && (
          <motion.div key="fields" className="download-handoff__fields" {...fade}>
            <p>无法自动复制，请长按下方地址复制。</p>
            <input type="text" readOnly value={handoffUrl} aria-label="官网地址"
              onFocus={event => event.currentTarget.select()} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** 官网匿名访问统计，无页面设置入口。 */
export function WebsiteAnalytics() {
  const { release, loading } = useRelease();
  useEffect(() => {
    if (loading) return;
    let lastPath = '';
    const onRoute = () => {
      const path = currentRoute().path;
      if (path === lastPath) return;
      lastPath = path;
      recordEvent('page_view', release);
    };
    onRoute();
    window.addEventListener('hashchange', onRoute);
    window.addEventListener('popstate', onRoute);
    window.addEventListener(navigationEvent, onRoute);
    return () => {
      window.removeEventListener('hashchange', onRoute);
      window.removeEventListener('popstate', onRoute);
      window.removeEventListener(navigationEvent, onRoute);
    };
  }, [loading, release]);
  return null;
}
