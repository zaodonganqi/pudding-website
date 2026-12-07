import mascotUrl from './components/brand/avatar.png';
import {
  applicationId,
  englishName,
  formerName,
  homeDescription,
  homeTitle,
  productRepository,
  sharingTags,
  siteName,
  siteOrigin,
  structuredData,
  type HeadTag,
  websiteId,
} from './site-metadata';

const htmlEntities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => htmlEntities[char]!);

function renderHeadTag([tag, attrs, content]: HeadTag) {
  const attributes = Object.entries(attrs).map(([name, value]) => ' ' + name + '="' + escapeHtml(value) + '"').join('');
  const open = '<' + tag + ' data-site-seo' + attributes + '>';
  if (content === undefined) return open;
  return open + (tag === 'title' ? escapeHtml(content) : content) + '</' + tag + '>';
}

/** React 入口只为首页与 404 生成头部，文档的元数据由 VitePress 提供。 */
export function seoHead(path: string, image: string) {
  const home = path === '/';
  const title = home ? homeTitle : `页面未找到 | ${siteName}`;
  const description = home
    ? homeDescription
    : '访问的页面已经移动或不存在。可以从首页或使用文档继续查找。';
  const head: HeadTag[] = [
    ['title', {}, title],
    ['meta', { name: 'description', content: description }],
    ['meta', { name: 'robots', content: home ? 'index,follow,max-image-preview:large' : 'noindex,follow' }],
  ];

  if (home) {
    const url = siteOrigin + '/';
    const alternateName = [englishName, formerName];
    head.push(
      ['link', { rel: 'canonical', href: url }],
      ...sharingTags({ title, description, url, image }),
      structuredData({
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': websiteId,
            name: siteName,
            alternateName,
            url,
            inLanguage: 'zh-CN',
          },
          {
            '@type': 'WebPage',
            '@id': url + '#webpage',
            name: title,
            url,
            description,
            isPartOf: { '@id': websiteId },
            mainEntity: { '@id': applicationId },
          },
          {
            '@type': 'SoftwareApplication',
            '@id': applicationId,
            name: siteName,
            alternateName,
            url,
            description,
            operatingSystem: 'Windows',
            applicationCategory: 'UtilitiesApplication',
            isAccessibleForFree: true,
            image,
            sameAs: [productRepository],
            license: 'https://spdx.org/licenses/GPL-3.0-only.html',
            downloadUrl: url + '#download',
            softwareHelp: { '@id': siteOrigin + '/docs/#webpage' },
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
          },
        ],
      }),
    );
  }

  return head.map(renderHeadTag).join('\n');
}

export function updateSeo(path: string) {
  const template = document.createElement('template');
  template.innerHTML = seoHead(path, new URL(mascotUrl, siteOrigin).href);
  document.head.querySelectorAll('[data-site-seo]').forEach(node => node.remove());
  document.head.append(template.content);
}
