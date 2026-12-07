import { legacyDocsDestination } from './content/docs-meta';

export interface PageRoute { path: string; anchor: string }

export const navigationEvent = 'sleepy:navigate';

export function currentRoute(fallback = '/'): PageRoute {
  if (typeof window === 'undefined') return { path: fallback, anchor: '' };
  const path = location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
  return { path, anchor: location.hash.slice(1) };
}

export function redirectLegacyDocs() {
  const destination = legacyDocsDestination(new URL(location.href));
  if (!destination) return false;
  location.replace(destination.href);
  return true;
}

export function resolveAnchorTarget(anchor: string): HTMLElement | null {
  if (typeof document === 'undefined' || !anchor) return null;
  try {
    return document.getElementById(decodeURIComponent(anchor));
  } catch {
    return document.getElementById(anchor);
  }
}

export function saveScrollPosition() {
  if (history.state?.sleepyMenu) return;
  history.replaceState({ ...history.state, sleepyScroll: { x: scrollX, y: scrollY } }, '', location.href);
}

export function navigateTo(href: string) {
  const destination = new URL(href, location.href);
  if (destination.origin !== location.origin) return;

  // 文档由 VitePress 响应，只有首页内导航使用 React 的滚动恢复。
  if (destination.pathname !== '/') {
    location.assign(destination.href);
    return;
  }

  if (destination.href === location.href) {
    requestAnimationFrame(() => {
      const target = resolveAnchorTarget(destination.hash.slice(1));
      if (target) target.scrollIntoView();
      else window.scrollTo({ top: 0 });
    });
  } else {
    saveScrollPosition();
    history.pushState(null, '', destination.pathname + destination.search + destination.hash);
  }
  window.dispatchEvent(new Event(navigationEvent));
}
