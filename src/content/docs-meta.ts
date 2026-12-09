export const docsBase = '/docs/';

const aliases = new Map([
  ['/docs/overview', docsBase],
  ['/docs/chat', '/docs/guide#审批与停止'],
  ['/docs/chat#发起查询', '/docs/guide#配置模型'],
  ['/docs/chat#操作审批', '/docs/guide#操作审批'],
  ['/docs/chat#执行记录与停止', '/docs/guide#查看调用与停止任务'],
  ['/docs/chat#运行记录入口', '/docs/quick-tasks#运行记录'],
  ['/docs#从哪里开始', '/docs/#快速开始'],
  ['/docs/guide#快速开始', '/docs/#快速开始'],
  ['/docs/guide#第-1-步-配置模型', '/docs/guide#配置模型'],
  ['/docs/guide#第-2-步-连接-bettergi', '/docs/connections#连接-bettergi'],
  ['/docs/guide#第-3-步-发起查询', '/docs/guide#配置模型'],
  ['/docs/guide#执行记录与停止', '/docs/guide#查看调用与停止任务'],
  ['/docs/guide#快捷任务', '/docs/quick-tasks'],
  ['/docs/guide#技能与插件', '/docs/connections#技能与插件'],
  ['/docs/guide#更新与备份', '/docs/guide#备份与恢复'],
  ['/docs/guide#问题反馈', '/docs/developer#反馈渠道'],
  ['/docs/plugin-development#编写技能', '/docs/skill-development#创建技能'],
  ['/docs/plugin-development#给插件添加工具', '/docs/plugin-development#新增工具'],
  ['/docs/plugin-development#写一个本机接口', '/docs/plugin-example'],
  ['/docs/plugin-development#实现-mcp-服务', '/docs/plugin-example'],
  ['/docs/plugin-development#登记工具', '/docs/plugin-development#新增工具'],
  ['/docs/plugin-development#接入-mcp-或新版清单', '/docs/plugin-development#连接现有服务'],
  ['/docs/connections#连接三月七小助手zzz一条龙或-maaend', '/docs/connections#其他工具'],
  ['/docs/scheduled-tasks#任务库里找不到目标', '/docs/faq#任务库中没有目标任务'],
  ['/docs/faq#常见问题', '/docs/faq'],
  ['/docs/faq#模型调用会产生费用吗', '/docs/guide#隐私与费用'],
  ['/docs/faq#对话和-api-key-如何处理', '/docs/guide#隐私与费用'],
  ['/docs/faq#连接工具后能使用哪些功能', '/docs/connections'],
  ['/docs/faq#定时任务到点没有运行怎么办', '/docs/faq#定时任务未触发'],
  ['/docs/faq#任务库里找不到某个任务', '/docs/faq#任务库中没有目标任务'],
  ['/docs/faq#暂停和停止有什么区别', '/docs/scheduled-tasks#暂停与停止'],
  ['/docs/faq#每月-31-日和月末会重复执行吗', '/docs/scheduled-tasks#每月'],
  ['/docs/faq#一条定时任务能设两个执行时刻吗', '/docs/scheduled-tasks#执行时刻'],
  ['/docs/faq#快捷任务和定时任务有什么区别', '/docs/scheduled-tasks'],
]);

export function isDocsPath(path: string) {
  return path === '/docs' || path.startsWith(docsBase);
}

/** 目录页使用尾斜杠，其他页面沿用既有的无扩展名地址。 */
export function documentPath(file: string) {
  return docsBase + file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
}

/** 兼容旧的井号路由、文档总览地址和以前的正文锚点。 */
export function legacyDocsDestination(current: URL): URL | null {
  const legacy = current.hash.match(/^#(\/docs(?:\/[\w-]+)?)(#.*)?$/);
  const path = (legacy?.[1] ?? current.pathname)
    .replace(/\/index\.html$/, '')
    .replace(/\.html$/, '')
    .replace(/\/+$/, '');
  if (!isDocsPath(path)) return null;

  const hash = legacy?.[2] ?? (legacy ? '' : current.hash);
  let anchor: string;
  try {
    anchor = decodeURIComponent(hash).toLowerCase();
  } catch {
    anchor = hash;
  }

  const section = hash ? aliases.get(path + anchor) : undefined;
  const page = aliases.get(path);
  if (!legacy && !section && !page && hash.toLowerCase() === hash) return null;

  const target = new URL(section ?? page ?? path, current.origin);
  if (target.pathname === '/docs') target.pathname = docsBase;
  target.search = current.search;
  if (!section && hash) target.hash = anchor;
  return target.href === current.href ? null : target;
}
