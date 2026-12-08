/** 三张功能卡嵌入布丁的真实 Web 界面，运行在独立的演示环境中。 */
export const CARD_COUNT = 24;
export const CHAT_CARD = 5;
export const TOOLS_CARD = 14;
export const TIMELINE_CARD = 0;

export type CardKind = 'plain' | 'chat' | 'tools' | 'timeline';
export type DemoCard = Exclude<CardKind, 'plain'>;

export const demoTitle: Record<DemoCard, string> = {
  chat: '布丁对话演示',
  tools: '布丁工具与扩展演示',
  timeline: '布丁定时任务演示',
};

export function demoUrl(kind: DemoCard): string {
  return '/product-demo/?view=' + kind;
}

export function demoFrame(kind: DemoCard): string {
  return '<iframe class="product-demo-frame" title="' + demoTitle[kind] + '" '
    + 'src="' + demoUrl(kind) + '" loading="lazy" '
    + 'sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer"></iframe>';
}

function plainFront(idx: number): string {
  const num = String(idx + 1).padStart(2, '0');
  return `
    <div class="plain">
      <div class="plain__num">${num}</div>
      <div class="plain__lines">
        <i style="width:184px"></i>
        <i style="width:132px"></i>
        <i style="width:92px"></i>
      </div>
      <div class="plain__disc">
        <i></i>
      </div>
    </div>`;
}

export function createCard(index: number, kind: CardKind): HTMLDivElement {
  const element = document.createElement('div');
  const yellow = kind === 'plain' && index % 4 === 1;
  element.className = 'three-card three-card--' + kind + (yellow ? ' is-yellow' : '');
  element.setAttribute('aria-hidden', 'true');

  const plain = plainFront(index);
  element.innerHTML = '<div class="three-card-body">'
    + '<div class="three-card-face">' + plain + '</div>'
    + '<div class="three-card-back">' + plain + '</div>'
    + '<i class="three-card-edge three-card-edge--right"></i>'
    + '<i class="three-card-edge three-card-edge--bottom"></i></div>';

  return element;
}
