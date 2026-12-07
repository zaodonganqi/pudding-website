import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme-without-fonts';
import '@fontsource-variable/geist';
import '../../../../styles/global.css';
import '../../../../styles/docs.css';
import { legacyDocsDestination } from '../../../docs-meta.ts';
import { acceptedRelease } from '../../../../releasePolicy.ts';
import { recordSiteEvent } from '../../../../site-events.ts';
import Layout from './Layout.vue';
import './style.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ router }) {
    if (typeof window === 'undefined') return;

    let lastPath = '';
    let stableRelease: ReturnType<typeof loadStableRelease> | undefined;
    const onNavigate = (href: string) => {
      const url = new URL(href, location.href);
      const legacy = legacyDocsDestination(url);
      if (legacy && url.href === location.href) {
        location.replace(legacy.href);
        return;
      }

      const path = url.pathname.replace(/\/+$/, '');
      if (!path || path === lastPath) return;
      lastPath = path;
      stableRelease ??= loadStableRelease();
      void stableRelease.then(release => recordSiteEvent('page_view', path, release));
    };

    router.onAfterRouteChange = onNavigate;
    window.addEventListener('hashchange', () => onNavigate(location.href));
    onNavigate(location.href);
  },
} satisfies Theme;

async function loadStableRelease() {
  try {
    const response = await fetch('/api/releases/stable', { signal: AbortSignal.timeout(5000) });
    return response.ok ? acceptedRelease(await response.json(), 'stable') : null;
  } catch {
    return null;
  }
}
