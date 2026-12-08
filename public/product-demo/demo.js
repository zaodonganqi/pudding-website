/* 演示数据只保存在这一个布丁页面的内存中。 */
const version = '0.3.1';
const configPath = 'pudding-demo';
const storage = new Map([
  ['pudding-theme', 'light'],
  ['pudding-locale', 'zh'],
  ['pudding-version', version],
  [`pudding-usage-guide:${configPath}`, 'true'],
]);

Object.defineProperty(window, 'localStorage', {
  value: {
    get length() { return storage.size; },
    getItem: key => storage.get(String(key)) ?? null,
    setItem: (key, value) => storage.set(String(key), String(value)),
    removeItem: key => storage.delete(String(key)),
    key: index => Array.from(storage.keys())[index] ?? null,
    clear: () => storage.clear(),
  },
});

const timestamp = new Date().toISOString();
const newConversation = (id, title) => ({
  id, title, createdAt: timestamp, updatedAt: timestamp,
});
const message = (role, content) => ({ role, content, createdAt: timestamp });
let conversations = [
  newConversation('route', '采集路线配置'),
  newConversation('bridge', '检查 BetterGI 连接'),
];
let conversationGroups = { groups: [], membership: {}, order: [] };
const transcripts = new Map([
  ['route', [
    message('user', '把 BetterGI 的「采集路线」设为快捷任务，每天 09:30 运行。'),
    message('assistant', '已保存快捷任务「采集路线」，并创建了每天 09:30 运行的定时任务。\n\n- 运行时使用 BetterGI 中已保存的路线。\n- 可以在「定时任务」里暂停或调整时间。'),
  ]],
  ['bridge', [
    message('user', 'BetterGI 连接上了吗？'),
    message('assistant', '在这个演示里，BetterGI 已连接。你可以打开「工具与扩展」查看适配插件。'),
  ]],
]);

const bridge = { enabled: true, connected: true, baseUrl: '演示连接' };
const models = [{
  id: 'demo', name: '演示模型', model: 'demo', protocol: 'openai-chat', active: true,
  baseUrl: 'https://example.invalid',
}];
const plugins = [
  { manifest: { id: 'bgi', name: 'BetterGI', version: '1.0.0' }, status: 'enabled', configuredEnabled: true, host: true },
  {
    manifest: { id: 'march7th', name: '三月七小助手', version: '1.0.0', description: '查看《崩坏：星穹铁道》的任务目录、运行状态和配置。' },
    status: 'disabled',
    configuredEnabled: false,
  },
  {
    manifest: { id: 'zzz', name: 'ZZZ 一条龙', version: '1.0.0', description: '查看《绝区零》的任务状态和运行配置。' },
    status: 'disabled',
    configuredEnabled: false,
  },
  {
    manifest: { id: 'maaend', name: 'MaaEnd', version: '1.0.0', description: '查看《明日方舟：终末地》的实例、任务目录和选项。' },
    status: 'disabled',
    configuredEnabled: false,
  },
  { manifest: { id: 'windows-scheduler', name: '计划任务', version: '1.0.0', description: '按设定的时间运行已保存的快捷任务。' }, status: 'enabled', configuredEnabled: true, bundled: true },
];
const skills = [
  { name: 'create-schedule', description: '把快捷任务安排在固定时间运行。', source: 'product', tags: [], available: true },
  { name: 'create-shortcut-task', description: '将本次操作保存为可重复运行的快捷任务。', source: 'product', tags: [], available: true },
];
const shortcut = {
  id: 'collection', name: '采集路线', description: '运行 BetterGI 中已保存的采集路线。',
  state: 'readyUnverified', runnable: true, actionLabel: '运行', publishedRevision: 1,
  shortcut: { applicationName: 'BetterGI', targetName: '采集路线', prepare: [], action: { tool: 'demo.run', arguments: {} } },
};
const binding = { kind: 'shortcut', shortcutId: shortcut.id, expectedPublishedRevision: 1 };
const entry = { entryId: 'route', title: shortcut.name, binding };
let schedules = [
  { id: 'daily', revision: 1, name: '每日采集', enabled: true, registration: 'verified', trigger: { kind: 'daily', localTimes: ['09:30'] }, entries: [entry] },
  { id: 'weekend', revision: 1, name: '周末采集', enabled: false, registration: 'verified', trigger: { kind: 'weekly', weekdays: [6, 7], localTimes: ['14:00'] }, entries: [entry] },
];
const scheduleAction = { id: shortcut.id, title: shortcut.name, content: shortcut.description, binding, available: true };
const release = {
  currentVersion: version, currentChannel: 'stable', channel: 'stable', analyticsEnabled: false,
  automaticUpdates: false, downloaded: false, release: null,
  update: { phase: 'idle', received: 0, total: 0, source: null, error: null },
};
const software = {
  connected: true, configured: true, packages: [],
  preferences: { autoConnect: false, launch: false, reconnect: true, closeLaunched: false },
};
let permission = { mode: 'ask', label: '请求审批', levels: [] };
let counter = 0;
const runs = new Map();

const reads = {
  'bridge.status': bridge,
  'bridge.catalog': { total: 0, items: [] },
  'bridge.recoveryList': { records: [], runningTargets: [] },
  'memory.list': { entries: [] },
  'memory.state': { enabled: false, revision: 1 },
  'release.state': release,
  'release.check': release,
  'softwareSupport.status': software,
  'softwareSupport.refresh': software,
  'scheduler.history': { items: [] },
  'model.list': { models: [] },
  'extensions.reload': {},
  'tray.state': { enabled: false },
  'lan.status': { enabled: false },
  'window.setTheme': {},
  'window.motionState': {},
  'window.ready': {},
};

const actions = {
  bootstrap: () => ({
    configPath, onboarding: { aiSetupCompleted: true }, models, conversations, workflows: [shortcut],
    conversationGroups,
    tasks: [...runs.values()], strategies: [], operations: [], resources: [], diagnostics: [],
    notifications: [], tools: [], skills, plugins, bridge, permission,
  }),
  'conversation.list': () => conversations,
  'conversation.groups.save': ({ groups, membership }) => {
    conversationGroups = { ...conversationGroups, groups, membership };
  },
  'conversation.get': ({ id }) => ({ id, messages: transcripts.get(id) ?? [], runs: [...runs.values()].filter(run => run.conversationId === id) }),
  'permission.get': () => permission,
  'permission.set': ({ mode }) => (permission = { ...permission, mode }),
  'task.list': () => [...runs.values()],
  'task.get': ({ id }) => runs.get(id),
  'events.read': () => ({ events: [] }),
  'task.submit': ({ prompt, conversationId }) => {
    const id = conversationId ?? `conversation-${++counter}`;
    if (!transcripts.has(id)) {
      conversations = [newConversation(id, prompt.slice(0, 24)), ...conversations];
      transcripts.set(id, []);
    }
    const run = {
      id: `run-${++counter}`, conversationId: id, prompt, state: 'answered',
      createdAt: timestamp, updatedAt: timestamp,
    };
    runs.set(run.id, run);
    transcripts.get(id).push(
      { ...message('user', prompt), runId: run.id },
      { ...message('assistant', '这是布丁官网的交互演示。你可以继续试用对话，也可以在左侧打开工具与扩展或定时任务。'), runId: run.id },
    );
    return run;
  },
  'workflow.list': () => [shortcut],
  'skill.setEnabled': ({ name, enabled }) => {
    const skill = skills.find(item => item.name === name);
    if (skill) skill.enabled = enabled;
    return { enabled };
  },
  'plugin.setEnabled': ({ id, enabled }) => {
    const plugin = plugins.find(item => item.manifest.id === id);
    if (plugin) {
      plugin.configuredEnabled = enabled;
      plugin.status = enabled ? 'enabled' : 'disabled';
    }
    return { restartRequired: false };
  },
  'plugin.remove': ({ id }) => {
    const index = plugins.findIndex(item => item.manifest.id === id && !item.host && !item.bundled);
    if (index !== -1) plugins.splice(index, 1);
  },
  'scheduler.list': () => ({ items: schedules }),
  'scheduler.actions.list': ({ query = '' }) => {
    const items = scheduleAction.title.includes(query) ? [scheduleAction] : [];
    return { items, total: items.length, nextOffset: null };
  },
  'scheduler.preview': () => ({ nextRuns: [new Date(Date.now() + 86400000).toISOString()] }),
  'scheduler.set_enabled': ({ id, enabled }) => {
    const schedule = schedules.find(item => item.id === id);
    if (!schedule) throw Error('演示任务已不存在');
    schedule.enabled = enabled;
    schedule.revision += 1;
    return schedule;
  },
  'scheduler.create': ({ name, trigger, entries }) => {
    const schedule = { id: `schedule-${++counter}`, name, trigger, entries: demoEntries(entries), revision: 1, enabled: true, registration: 'verified' };
    schedules = [schedule, ...schedules];
    return schedule;
  },
  'scheduler.update': ({ id, schedule: input }) => {
    const schedule = schedules.find(item => item.id === id);
    if (!schedule) throw Error('演示任务已不存在');
    Object.assign(schedule, input, { entries: demoEntries(input.entries), revision: schedule.revision + 1 });
    return schedule;
  },
  'scheduler.delete': ({ id }) => { schedules = schedules.filter(item => item.id !== id); },
};

function demoEntries(entries) {
  return entries.map((item, index) => ({
    entryId: item.entryId ?? `entry-${index}`,
    title: item.binding.kind === 'shortcut' ? shortcut.name : '关闭游戏',
    binding: item.binding,
  }));
}

window.ipc = {
  postMessage(raw) {
    const { id, method, params = {} } = JSON.parse(raw);
    if (!id) return;
    const reply = () => {
      try {
        const action = Object.hasOwn(actions, method) ? actions[method] : undefined;
        if (!action && !Object.hasOwn(reads, method)) throw Error('这项操作在本机布丁中使用。');
        const result = action ? action(params) : reads[method];
        window.__puddingReceive?.({ kind: 'response', id, ok: true, result: result ?? {} });
      } catch (error) {
        window.__puddingReceive?.({ kind: 'response', id, ok: false, error: error.message });
      }
    };
    // 产品会在长轮询返回后立即接续。空闲演示也按异步长轮询交还渲染线程。
    if (method === 'events.read') window.setTimeout(reply, 250);
    else queueMicrotask(reply);
  },
};

const scene = new URLSearchParams(location.search).get('view');
const startControl = new Map([
  ['chat', '[data-sd-id="route"] > button'],
  ['tools', '.app-nav [data-usage-guide="extensions"]'],
  ['timeline', '.app-nav [data-usage-guide="schedules"]'],
]).get(scene);
if (startControl) {
  const ready = new MutationObserver(() => {
    const control = document.querySelector(startControl);
    if (!control) return;
    ready.disconnect();
    control.click();
  });
  ready.observe(document.documentElement, { childList: true, subtree: true });

  // 每页在实际露出后只演示一步，访客开始操作即交还控制。
  let timer = 0;
  let visible = false;
  let started = false;
  let interrupted = false;

  function typeExample() {
    const input = document.querySelector('textarea.sd-composer-field');
    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
    if (!input || input.value || !setValue) return;
    const text = Array.from('帮我看看采集路线的运行时间');
    let length = 0;
    const typeNext = () => {
      if (!visible || interrupted || document.hidden) return;
      setValue.call(input, text.slice(0, ++length).join(''));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (length < text.length) timer = window.setTimeout(typeNext, 46);
    };
    typeNext();
  }

  function playExample() {
    if (!visible || started || interrupted || document.hidden) return;
    started = true;
    if (scene === 'chat') typeExample();
    if (scene === 'tools') {
      [...document.querySelectorAll('button')]
        .find(button => /^插件\s*\d*$/.test(button.textContent.trim()))?.click();
    }
    if (scene === 'timeline') {
      document.querySelector('[data-sd-id="weekend"] [role="switch"][aria-checked="false"]')?.click();
    }
  }

  const onVisibility = () => {
    window.clearTimeout(timer);
    if (visible && !started && !interrupted && !document.hidden) {
      timer = window.setTimeout(playExample, 620);
    }
  };
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .45;
    onVisibility();
  }, { threshold: .45 });
  visibility.observe(document.documentElement);
  document.addEventListener('visibilitychange', onVisibility);

  function takeControl(event) {
    if (!event.isTrusted) return;
    interrupted = true;
    window.clearTimeout(timer);
    visibility.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
  }
  window.addEventListener('pointerdown', takeControl, { capture: true, once: true });
  window.addEventListener('keydown', takeControl, { capture: true, once: true });
}
