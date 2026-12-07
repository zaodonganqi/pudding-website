export const siteOrigin = 'https://sleepy-doll.restless-nh3.com';
export const siteName = '布丁工坊';
export const englishName = 'Pudding';
export const formerName = 'Sleepy Doll';
export const productDisplayName = `${siteName}（${englishName}）`;
export const websiteId = siteOrigin + '/#website';
export const applicationId = siteOrigin + '/#app';
export const productRepository = 'https://github.com/Pudding-Player/Pudding';
export const homeTitle = `${siteName} ${englishName} | Windows 桌面 AI 助手下载`;
export const homeDescription = `${productDisplayName}是开源的 Windows 桌面 AI 助手，原名 ${formerName}。支持自选模型、快捷任务、定时任务和 BetterGI（更好的原神）接入。提供安装包、使用教程和软件适配状态。`;
export const fallbackSocialImage =
  'https://raw.githubusercontent.com/Pudding-Player/Pudding/main/assets/brand/avatar.png';

export type HeadTag = [tag: string, attrs: Record<string, string>, content?: string];

interface SharePage {
  title: string;
  description: string;
  url: string;
  image: string;
}

/** 首页与文档的分享卡片使用相同的站点名和品牌图片。 */
export function sharingTags({ title, description, url, image }: SharePage): HeadTag[] {
  return [
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: siteName }],
    ['meta', { property: 'og:locale', content: 'zh_CN' }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:image', content: image }],
    ['meta', { property: 'og:image:alt', content: siteName + '图标' }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
    ['meta', { name: 'twitter:title', content: title }],
    ['meta', { name: 'twitter:description', content: description }],
    ['meta', { name: 'twitter:image', content: image }],
    ['meta', { name: 'twitter:image:alt', content: siteName + '图标' }],
  ];
}

export function structuredData(data: object): HeadTag {
  return [
    'script',
    { type: 'application/ld+json' },
    JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c'),
  ];
}
