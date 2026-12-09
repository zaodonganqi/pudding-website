import { readFileSync, existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slug } from 'github-slugger';
import { defineConfig, type HeadConfig } from 'vitepress';
import { docsBase, documentPath } from '../../docs-meta.ts';
import {
  applicationId,
  fallbackSocialImage,
  productDisplayName,
  sharingTags,
  siteName,
  siteOrigin,
  structuredData,
  websiteId,
} from '../../../site-metadata.ts';

const project = fileURLToPath(new URL('../../../..', import.meta.url));
const docsTitle = `${siteName}文档`;
const buildManifest = resolve(project, 'dist/.vite/manifest.json');
const manifest = existsSync(buildManifest)
  ? JSON.parse(readFileSync(buildManifest, 'utf8')) as Record<string, { file?: string }>
  : {};
const avatar = manifest['src/components/brand/avatar.webp']?.file;
const socialImage = avatar ? new URL('/' + avatar, siteOrigin).href : fallbackSocialImage;

export default defineConfig({
  lang: 'zh-CN',
  title: docsTitle,
  description: `${productDisplayName}桌面 AI 助手的下载安装、模型配置、软件适配、快捷任务、定时任务和插件开发文档。`,
  base: docsBase,
  cleanUrls: true,
  outDir: resolve(project, 'dist/docs'),
  cacheDir: resolve(project, 'target/tmp/vitepress-docs/cache'),
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['script', { id: 'pudding-docs-appearance' },
      'try{const old=localStorage.getItem("sleepy-docs-theme");if(old==="light"||old==="dark"){if(!localStorage.getItem("vitepress-theme-appearance"))localStorage.setItem("vitepress-theme-appearance",old);localStorage.removeItem("sleepy-docs-theme")}}catch{}'],
  ],
  markdown: {
    anchor: { slugify: slug },
    headers: { level: [2, 3] },
  },
  vite: { configFile: false, publicDir: false },
  themeConfig: {
    sidebar: [
      {
        text: '开始使用',
        items: [
          { text: '文档总览', link: '/' },
          { text: '快速上手', link: '/guide' },
          { text: '连接工具', link: '/connections' },
        ],
      },
      {
        text: '功能说明',
        items: [
          { text: '快捷任务', link: '/quick-tasks' },
          { text: '定时任务', link: '/scheduled-tasks' },
        ],
      },
      {
        text: '扩展开发',
        items: [
          { text: '插件开发', link: '/plugin-development' },
          { text: '插件参数', link: '/plugin-manifest' },
          { text: '工具契约', link: '/plugin-tools' },
          { text: '技能开发', link: '/skill-development' },
        ],
      },
      {
        text: '帮助',
        items: [
          { text: '故障排查', link: '/faq' },
          { text: '更新日志', link: '/changelog' },
          { text: '项目与反馈', link: '/developer' },
        ],
      },
    ],
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: {
            storeFields: ['title', 'titles', 'text'],
            tokenize(text) {
              const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
              return Array.from(segmenter.segment(text))
                .filter(word => word.isWordLike)
                .map(word => word.segment);
            },
          },
        },
      },
    },
    editLink: {
      pattern: 'https://github.com/zaodonganqi/pudding-website/edit/main/src/content/docs/:path',
      text: '在 GitHub 上编辑此页',
    },
  },
  transformPageData(page) {
    const head: HeadConfig[] = page.frontmatter.head ?? [];
    page.frontmatter.head = head;
    if (page.isNotFound || page.relativePath === '404.md') return;

    const path = documentPath(page.relativePath);
    const url = new URL(path, siteOrigin).href;
    const title = path === docsBase ? page.title : page.title + ' | ' + docsTitle;
    const crumbs = [
      { name: 'Pudding', item: siteOrigin + '/' },
      { name: '文档', item: siteOrigin + docsBase },
    ];
    if (path !== docsBase) crumbs.push({ name: page.title, item: url });

    head.push(
      ['link', { rel: 'canonical', href: url }],
      ['meta', { name: 'robots', content: 'index,follow,max-image-preview:large' }],
      ...sharingTags({ title, description: page.description, url, image: socialImage }),
      structuredData({
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': url + '#webpage',
            url,
            name: page.title,
            description: page.description,
            inLanguage: 'zh-CN',
            isPartOf: { '@id': websiteId },
            about: { '@id': applicationId },
            breadcrumb: { '@id': url + '#breadcrumbs' },
          },
          {
            '@type': 'BreadcrumbList',
            '@id': url + '#breadcrumbs',
            itemListElement: crumbs.map((item, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              ...item,
            })),
          },
        ],
      }),
    );
  },
  transformHead({ page }) {
    return page === '404.md' ? [['meta', { name: 'robots', content: 'noindex,follow' }]] : [];
  },
  async buildEnd(site) {
    // 从实际生成的页面取得 URL，和逐页 canonical 共用同一规则。
    const paths = [
      '/',
      ...site.pages.filter(page => page !== '404.md').map(documentPath),
    ];
    const urls = paths.map(path => '  <url><loc>' + new URL(path, siteOrigin).href + '</loc></url>').join('\n');
    const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + urls + '\n</urlset>\n';
    await writeFile(resolve(site.outDir, '../sitemap.xml'), sitemap, 'utf8');
  },
});
