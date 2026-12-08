/** 舞台节奏以视口高度计，滚动距离与卡片停留区间共用同一份定义。 */
export const STAGE_SCROLL_SCREENS = 8.3;
const FADE_SCREENS = .2;
const at = (screens: number) => screens / STAGE_SCROLL_SCREENS;

function chapter(enter: number, dock: number, leave: number, exit: number) {
  return {
    enterStart: at(enter),
    enterEnd: at(dock),
    demoEnterEnd: at(dock + FADE_SCREENS),
    exitStart: at(leave),
    demoExitEnd: at(leave + FADE_SCREENS),
    exitEnd: at(exit),
    titleEnterStart: at(enter),
    titleEnterEnd: at(dock),
    titleExitStart: at(leave),
    titleExitEnd: at(leave + FADE_SCREENS),
  };
}

export const SPIRAL_PHASES = {
  hero: { exitStart: at(.3), exitEnd: at(.57), hiddenAt: at(.59) },
  chat: { ...chapter(.42, .75, 2.81, 3.27), titleEnterStart: at(.59) },
  tools: chapter(3.06, 3.60, 5.33, 5.79),
  timeline: chapter(5.58, 6.12, 7.84, 8.3),
} as const;

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

export function mix(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

/** 角度插值，经 atan2 处理 ±π 环绕。 */
export function mixAngle(from: number, to: number, amount: number) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * amount;
}
