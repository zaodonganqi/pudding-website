const SCROLL_PASS_CLASS = 'is-demo-scroll-pass';
const SCROLL_IDLE_MS = 180;

let scrollTimer = 0;
let windowListenerBound = false;

function markPageScrolling() {
  document.documentElement.classList.add(SCROLL_PASS_CLASS);
  window.clearTimeout(scrollTimer);
  scrollTimer = window.setTimeout(() => {
    document.documentElement.classList.remove(SCROLL_PASS_CLASS);
    scrollTimer = 0;
  }, SCROLL_IDLE_MS);
}

function ensureWindowScrollListener() {
  if (windowListenerBound) return;
  windowListenerBound = true;
  window.addEventListener('scroll', markPageScrolling, { passive: true });
}

function normalizeWheelDelta(delta: number, mode: number): number {
  if (mode === 1) return delta * 16;
  if (mode === 2) return delta * window.innerHeight;
  return delta;
}

/**
 * 为同源演示 iframe 绑定滚动穿透：
 * 1. 主页正在滚动时暂时关闭 iframe 指针事件，避免滑入卡片后卡住滚轮或触控板惯性；
 * 2. 指针静止在 iframe 内开始滚轮滚动时，把滚轮增量直接转发给外层 window。
 */
export function attachDemoScrollPassThrough(iframe: HTMLIFrameElement): () => void {
  ensureWindowScrollListener();

  let frameWindow: Window | null = null;
  let lastTouchY: number | null = null;
  let lastTouchX: number | null = null;

  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey) return;
    event.preventDefault();
    markPageScrolling();
    const dx = normalizeWheelDelta(event.deltaX, event.deltaMode);
    const dy = normalizeWheelDelta(event.deltaY, event.deltaMode);
    window.scrollBy({ left: dx, top: dy, behavior: 'auto' });
  };

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1) {
      lastTouchX = null;
      lastTouchY = null;
      return;
    }
    lastTouchX = event.touches[0]!.clientX;
    lastTouchY = event.touches[0]!.clientY;
  };

  const onTouchMove = (event: TouchEvent) => {
    if (event.touches.length !== 1 || lastTouchX === null || lastTouchY === null) return;
    const touch = event.touches[0]!;
    const dx = lastTouchX - touch.clientX;
    const dy = lastTouchY - touch.clientY;
    lastTouchX = touch.clientX;
    lastTouchY = touch.clientY;

    // 纵向滑动优先滚动主页面，避免移动端手指划过演示卡时被内部区域截断。
    if (Math.abs(dy) >= Math.abs(dx) && Math.abs(dy) > 1) {
      if (event.cancelable) event.preventDefault();
      window.scrollBy({ left: 0, top: dy, behavior: 'auto' });
    }
  };

  const onTouchEnd = () => {
    lastTouchX = null;
    lastTouchY = null;
  };

  const detachFrame = () => {
    if (!frameWindow) return;
    try {
      frameWindow.removeEventListener('wheel', onWheel, true);
      frameWindow.removeEventListener('touchstart', onTouchStart, true);
      frameWindow.removeEventListener('touchmove', onTouchMove, true);
      frameWindow.removeEventListener('touchend', onTouchEnd, true);
      frameWindow.removeEventListener('touchcancel', onTouchEnd, true);
    } catch { /* iframe 已卸载或切离时忽略 */ }
    frameWindow = null;
  };

  const bindFrame = () => {
    detachFrame();
    try {
      const win = iframe.contentWindow;
      if (!win) return;
      win.addEventListener('wheel', onWheel, { passive: false, capture: true });
      win.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
      win.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
      win.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });
      win.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true });
      frameWindow = win;
    } catch { /* 忽略尚未就绪的跨文档状态 */ }
  };

  iframe.addEventListener('load', bindFrame);
  if (iframe.contentDocument?.readyState === 'complete') bindFrame();

  return () => {
    iframe.removeEventListener('load', bindFrame);
    detachFrame();
  };
}
