import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { createServer as createDocsServer } from 'vitepress';

import { docsBase, isDocsPath } from './src/content/docs-meta.ts';

const docsRoot = fileURLToPath(new URL('./src/content/docs/', import.meta.url));
const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const previewOrigin = 'http://127.0.0.1';

/** 开发时把 VitePress 挂到同一站点的文档前缀，生产构建由 Vercel 提供静态文件。 */
function docsMiddleware(): Plugin {
  return {
    name: 'pudding-docs',
    async configureServer(server) {
      const httpServer = server.httpServer;
      if (!httpServer) return;

      const fonts = realpathSync(fileURLToPath(
        new URL('./node_modules/@fontsource-variable/geist/files', import.meta.url),
      ));
      const docs = await createDocsServer(docsRoot, {
        middlewareMode: true,
        hmr: { server: httpServer, path: 'docs-hmr' },
        fs: { allow: [server.config.root, fonts] },
      });

      server.middlewares.use((request, response, next) => {
        const { pathname, search } = new URL(request.url ?? '/', previewOrigin);
        if (pathname === '/docs/overview') {
          response.writeHead(308, { Location: docsBase + search }).end();
          return;
        }
        if (pathname === '/product-demo') {
          response.writeHead(308, { Location: '/product-demo/' + search }).end();
          return;
        }
        if (pathname === '/product-demo/') {
          request.url = '/product-demo/index.html' + search;
          next();
          return;
        }
        if (isDocsPath(pathname)) docs.middlewares(request, response, next);
        else next();
      });
      httpServer.once('close', () => { void docs.close(); });
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const { pathname, search } = new URL(request.url ?? '/', previewOrigin);
        if (pathname === '/product-demo') {
          response.writeHead(308, { Location: '/product-demo/' + search }).end();
          return;
        }
        if (pathname === '/product-demo/') {
          request.url = '/product-demo/index.html' + search;
          return next();
        }
        if (!isDocsPath(pathname)) return next();
        if (pathname === '/docs' || pathname === '/docs/overview') {
          response.writeHead(308, { Location: docsBase + search }).end();
          return;
        }

        const filePath = pathname === docsBase
          ? docsBase + 'index.html'
          : pathname.replace(/\/$/, '').replace(/(?:\.html)?$/, '.html');
        if (pathname.startsWith('/docs/assets/') || pathname === '/docs/hashmap.json'
          || pathname === '/docs/vp-icons.css') {
          return next();
        }
        if (/^\/docs\/(?:[\w-]+\/)*[\w-]+\.html$/.test(filePath)
          && filePath !== '/docs/404.html' && existsSync(join(dist, filePath))) {
          request.url = filePath + search;
          return next();
        }

        const notFound = join(dist, 'docs/404.html');
        response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(readFileSync(existsSync(notFound) ? notFound : join(dist, '404.html'), 'utf8'));
      });
    },
  };
}

export default defineConfig({
  base: '/',
  build: {
    // 预渲染用它将首页中的开发资源地址换成实际产物地址。
    manifest: true,
  },
  plugins: [react(), docsMiddleware()],
  server: {
    proxy: {
      '/api': { target: 'https://sleepy-doll-api.restless-nh3.com', changeOrigin: true },
    },
  },
});
