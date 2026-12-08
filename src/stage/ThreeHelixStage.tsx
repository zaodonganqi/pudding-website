import { useEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';
import * as THREE from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { SPIRAL_PHASES, clamp, mix, mixAngle, smoothstep } from './spiralMotion';
import { CARD_COUNT, CHAT_CARD, TOOLS_CARD, TIMELINE_CARD, createCard, demoTitle, demoUrl, type CardKind } from './cards';
import { attachDemoScrollPassThrough } from './demoScrollPassThrough';

/**
 * 24 张 CSS3D 卡片螺旋。滚动进度经指数阻尼（14.5）后驱动：
 * 背景卡随 theta 自由旋转、前景卡逐渐转到可读朝向；
 * 三个阶段把特殊卡从连续旋转的螺旋抽到可操作的目标位，
 * 其余卡降透明度与饱和度；螺旋轴向端点渐隐；zIndex 逐帧按深度排列。
 * rAF 仅在有进度差时运行，静止即停。
 */

type CardRecord = {
  body: HTMLDivElement;
  element: HTMLDivElement;
  face: HTMLElement;
  kind: CardKind;
  object: CSS3DObject;
  index: number;
};

const CARD_SCALE = 0.003525;
const CARD_ANGLE = Math.PI / 6;
const CARD_RISE = 0.72;
const HELIX_RADIUS = 3.25;
const HELIX_DEPTH = 4.8;
const HELIX_TILT = 0.12;
const HELIX_OFFSET_X = 5.8;

type KindAt = (index: number) => CardKind;

const kindOf: KindAt = (index) =>
  index === CHAT_CARD
    ? 'chat'
    : index === TOOLS_CARD
      ? 'tools'
      : index === TIMELINE_CARD
        ? 'timeline'
        : 'plain';

function wrapCentered(value: number, range: number) {
  return (((value + range / 2) % range) + range) % range - range / 2;
}

type BaseTransform = {
  theta: number;
  axis: number;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
};

/** 螺旋基座位姿：径向 x 与轴向 y 一起倾斜 .12rad，前景卡随深度锁向可读朝向。 */
function baseTransform(index: number, progress: number): BaseTransform {
  const orbitDelta = progress * 5;
  const orbit = -1.55 + orbitDelta;
  const theta = index * CARD_ANGLE + orbit;
  const loopLength = CARD_COUNT * CARD_RISE;
  const axial = wrapCentered(
    (index - (CARD_COUNT - 1) / 2) * CARD_RISE + (orbitDelta / CARD_ANGLE) * CARD_RISE,
    loopLength,
  );
  const radialX = -Math.sin(theta) * HELIX_RADIUS;
  const tiltCos = Math.cos(HELIX_TILT);
  const tiltSin = Math.sin(HELIX_TILT);
  const spinDirection = index % 2 === 0 ? 1 : -1;
  const localSpin =
    Math.sin(progress * Math.PI * 2 * (1.18 + (index % 3) * 0.08) + index * 0.47) *
    (0.072 + (index % 3) * 0.01) *
    spinDirection;
  const depth = (Math.cos(theta) + 1) / 2;
  const freeRotation = theta + 0.24 + localSpin;
  const readableAngle = -Math.sin(theta) * 0.24;
  const frontLock = smoothstep(0.64, 0.94, depth);
  return {
    theta,
    axis: axial,
    x: radialX * tiltCos - axial * tiltSin,
    y: radialX * tiltSin + axial * tiltCos,
    z: Math.cos(theta) * HELIX_DEPTH,
    rx: -0.13 + Math.sin(theta * 1.3) * 0.08,
    ry: mixAngle(freeRotation, readableAngle, frontLock),
    rz: 0.105 + Math.sin(theta * 0.7) * 0.035,
  };
}

function extractionAmount(kind: CardKind, progress: number) {
  if (kind === 'plain') return 0;
  const phase = SPIRAL_PHASES[kind];
  const enter = smoothstep(phase.enterStart, phase.enterEnd, progress);
  const leave = smoothstep(phase.demoExitEnd, phase.exitEnd, progress);
  return enter * (1 - leave);
}

type ExtractTarget = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  height?: number;
};

const CARD_HEIGHT = 540;
const DEMO_GAP = 24;

type StageProps = {
  progress: MotionValue<number>;
  /** 阻尼后的进度回写，标题层与它保持逐帧同步。 */
  damped: MotionValue<number>;
};

export function ThreeHelixStage({ progress, damped }: StageProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 18);
    camera.lookAt(0, 0, 0);

    const renderer = new CSS3DRenderer();
    renderer.domElement.className = 'three-helix-renderer';
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.zIndex = '0';
    host.appendChild(renderer.domElement);

    const world = new THREE.Group();
    scene.add(world);

    const cards: CardRecord[] = Array.from({ length: CARD_COUNT }, (_, index) => {
      const kind = kindOf(index);
      const element = createCard(index, kind);
      const body = element.querySelector<HTMLDivElement>('.three-card-body');
      const face = element.querySelector<HTMLElement>('.three-card-face');
      if (!body || !face) throw new Error('card face is missing');
      const object = new CSS3DObject(element);
      object.scale.setScalar(CARD_SCALE);
      world.add(object);
      return { body, element, face, kind, object, index };
    });

    // 3D 卡负责入场。定稳后把页面放在同一张卡的屏幕矩形中，让 iframe 保持原生点击坐标。
    const demo = document.createElement('iframe');
    demo.className = 'product-demo-frame three-card-demo';
    demo.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    demo.referrerPolicy = 'no-referrer';
    demo.hidden = true;
    demo.inert = true;
    demo.tabIndex = -1;
    demo.dataset.ready = 'false';
    demo.addEventListener('load', () => {
      if (demo.hasAttribute('src') && demo.contentDocument?.location.search === new URL(demo.src).search) {
        demo.dataset.ready = 'true';
      }
    });
    let shownDemo: CardRecord | null = null;
    document.body.append(demo);
    const detachDemoScroll = attachDemoScrollPassThrough(demo);

    const placeDemo = (card: CardRecord | null, opacity: number, outsideStage: boolean) => {
      if (card && card.kind !== 'plain') {
        const source = demoUrl(card.kind);
        if (demo.getAttribute('src') !== source) {
          demo.title = demoTitle[card.kind];
          demo.dataset.ready = 'false';
          demo.setAttribute('src', source);
        }
      } else if (outsideStage && demo.hasAttribute('src')) {
        demo.removeAttribute('src');
        demo.dataset.ready = 'false';
      }

      if (!card || opacity <= 0) {
        shownDemo?.element.classList.remove('is-demo-aligned');
        shownDemo = null;
        demo.hidden = true;
        demo.inert = true;
        demo.tabIndex = -1;
        return;
      }
      if (shownDemo !== card) {
        shownDemo?.element.classList.remove('is-demo-aligned');
        shownDemo = card;
        card.element.classList.add('is-demo-aligned');
      }
      const bounds = card.face.getBoundingClientRect();
      demo.style.left = `${bounds.left}px`;
      demo.style.top = `${bounds.top}px`;
      demo.style.width = `${bounds.width}px`;
      demo.style.height = `${bounds.height}px`;
      const cardRadius = Number.parseFloat(getComputedStyle(card.face).borderTopLeftRadius);
      demo.style.borderRadius = `${cardRadius * bounds.width / card.face.offsetWidth}px`;
      demo.style.opacity = opacity.toFixed(3);
      demo.inert = opacity < .65;
      demo.tabIndex = demo.inert ? -1 : 0;
      demo.hidden = false;
    };

    let compact = false;
    let viewportWidth = 1;
    let viewportHeight = 1;
    let sideProofStart = 0;
    let toolsProofTop = 0;
    const sideCopy = host.parentElement!.querySelectorAll<HTMLElement>(
      '.phase-heading--side .phase-heading__body, .phase-heading--top .phase-heading__body',
    );
    const toolsHeading = host.parentElement!.querySelector<HTMLElement>('.phase-heading--center');
    let targetProgress = progress.get();
    let renderedProgress = targetProgress;
    let animationFrame = 0;
    let previousFrameTime = 0;
    let pointerFrame = 0;
    let pointerActive = false;
    let pointerX = -10000;
    let pointerY = -10000;

    const updatePointerTilt = () => {
      pointerFrame = 0;
      const canTilt = pointerActive && !compact;

      cards.forEach((card) => {
        const rect = card.element.getBoundingClientRect();
        const nearestX = clamp(pointerX, rect.left, rect.right);
        const nearestY = clamp(pointerY, rect.top, rect.bottom);
        const distance = Math.hypot(pointerX - nearestX, pointerY - nearestY);
        const proximity =
          canTilt && rect.width > 40 && rect.height > 24 ? 1 - clamp(distance / 56) : 0;
        const normalizedX = clamp(
          (pointerX - (rect.left + rect.width / 2)) / Math.max(rect.width / 2, 1),
          -1,
          1,
        );
        const normalizedY = clamp(
          (pointerY - (rect.top + rect.height / 2)) / Math.max(rect.height / 2, 1),
          -1,
          1,
        );

        card.body.style.setProperty('--pointer-tilt-x', `${(-normalizedY * 3.1 * proximity).toFixed(3)}deg`);
        card.body.style.setProperty('--pointer-tilt-y', `${(normalizedX * 4 * proximity).toFixed(3)}deg`);
        card.body.style.setProperty('--pointer-tilt-z', `${(-normalizedX * 0.35 * proximity).toFixed(3)}deg`);
        card.body.style.setProperty('--pointer-lift', `${(proximity * 3).toFixed(2)}px`);
        card.element.classList.toggle('is-pointer-near', proximity > 0.02);
      });
    };

    const schedulePointerTilt = () => {
      if (!pointerFrame) pointerFrame = requestAnimationFrame(updatePointerTilt);
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerActive = true;
      pointerX = event.clientX;
      pointerY = event.clientY;
      schedulePointerTilt();
    };

    const clearPointerTilt = () => {
      pointerActive = false;
      pointerX = -10000;
      pointerY = -10000;
      schedulePointerTilt();
    };

    const renderAt = (rawProgress: number) => {
      const position = clamp(rawProgress);

      world.position.x = compact ? 0 : HELIX_OFFSET_X;
      world.rotation.set(0, 0, 0);

      const chatFocus = extractionAmount('chat', position);
      const toolsFocus = extractionAmount('tools', position);
      const rosterFocus = extractionAmount('timeline', position);
      const sceneFocus = Math.max(chatFocus, toolsFocus, rosterFocus);
      let currentDemo: CardRecord | null = null;
      let demoOpacity = 0;
      const pixelsAt = (z: number) =>
        viewportHeight / (2 * (camera.position.z - z) * Math.tan(camera.fov * Math.PI / 360));
      const fitDemo = (x: number, y: number, z: number, scale: number, top: number): ExtractTarget => {
        const pixelsPerUnit = pixelsAt(z);
        const bottom = viewportHeight * .94;
        const minimumTop = Math.min(top, bottom - 1);
        const height = Math.min(620, Math.max(560, viewportHeight * .62), bottom - minimumTop);
        const center = clamp(viewportHeight / 2 - y * pixelsPerUnit, minimumTop + height / 2, bottom - height / 2);
        // 独立增加卡面的纵向尺寸。iframe 仍直接使用最终卡面尺寸，不缩放产品 UI。
        return { x, y: (viewportHeight / 2 - center) / pixelsPerUnit, z, rx: 0, ry: 0, rz: 0, scale, height: height / (scale * pixelsPerUnit) };
      };
      const sideTarget = (z: number, y: number, preferredScale: number): ExtractTarget => {
        const pixelsPerUnit = pixelsAt(z);
        const right = viewportWidth * .94;
        const width = Math.max(1, right - sideProofStart);
        const center = sideProofStart + width / 2;
        const x = (center - viewportWidth / 2) / pixelsPerUnit - HELIX_OFFSET_X;
        const scale = Math.min(preferredScale, width / (960 * pixelsPerUnit));
        return fitDemo(x, y, z, scale, viewportHeight * .09);
      };

      cards.forEach((card) => {
        const base = baseTransform(card.index, position);
        const phase = card.kind === 'plain' ? null : SPIRAL_PHASES[card.kind];
        const pull = extractionAmount(card.kind, position);
        // 入场时预载。演示完全淡出后，3D 卡才开始返回螺旋。
        if (phase && position >= phase.enterStart && position < phase.demoExitEnd) {
          currentDemo = card;
          demoOpacity = smoothstep(phase.enterEnd, phase.demoEnterEnd, position)
            * (1 - smoothstep(phase.exitStart, phase.demoExitEnd, position));
        }

        const compactWidth = viewportWidth * .84;
        const headingBottom = Math.max(viewportHeight * .33, Math.min(248, viewportHeight * .46));
        const queryHeight = Math.min(viewportWidth * .89, 640) * 235 / 640;
        const parcelHeight = Math.min(viewportWidth * .89, 640) * 365 / 640;
        const compactScale = (z: number, pixelWidth: number) =>
          (2 * (27 - z) * Math.tan(46 * Math.PI / 360) * viewportWidth / viewportHeight) * pixelWidth / viewportWidth / 960;
        const compactY = (z: number, pixelCenter: number) =>
          (.5 - pixelCenter / viewportHeight) * 2 * (27 - z) * Math.tan(46 * Math.PI / 360);
        const chatBottom = viewportHeight - queryHeight - viewportHeight * .02 - 24;
        const chatWidth = Math.min(compactWidth, Math.max(100, chatBottom - headingBottom) * 960 / 540);
        const toolsHeight = Math.min(compactWidth * 540 / 960, Math.max(100, viewportHeight * .92 - headingBottom));
        const toolsCenter = headingBottom + toolsHeight / 2;
        const parcelBottom = viewportHeight - parcelHeight - viewportHeight * .005 - 24;
        const timelineWidth = Math.min(compactWidth, Math.max(100, parcelBottom - headingBottom) * 960 / 540);
        const chatTarget: ExtractTarget = compact
          ? { x: 0, y: compactY(20.4, (headingBottom + chatBottom) / 2), z: 20.4, rx: 0, ry: 0, rz: 0, scale: compactScale(20.4, chatWidth) }
          : sideTarget(10.15, -0.12, 0.0045);
        const toolsTarget: ExtractTarget = compact
          ? { x: 0, y: compactY(20.2, toolsCenter), z: 20.2, rx: 0, ry: 0, rz: 0, scale: compactScale(20.2, toolsHeight * 960 / 540) }
          : fitDemo(-HELIX_OFFSET_X, -1.05, 10.35, .0045, toolsProofTop);
        const timelineTarget: ExtractTarget = compact
          ? { x: 0, y: compactY(20.25, (headingBottom + parcelBottom) / 2), z: 20.25, rx: 0, ry: 0, rz: 0, scale: compactScale(20.25, timelineWidth) }
          : sideTarget(10.2, 0.2, 0.0042);
        const target =
          card.kind === 'chat'
            ? chatTarget
            : card.kind === 'timeline'
              ? timelineTarget
              : toolsTarget;

        card.object.position.set(
          mix(base.x, target.x, pull),
          mix(base.y, target.y, pull),
          mix(base.z, target.z, pull),
        );
        card.object.rotation.set(
          mix(base.rx, target.rx, pull),
          mixAngle(base.ry, target.ry, pull),
          mix(base.rz, target.rz, pull),
        );
        card.object.scale.setScalar(mix(CARD_SCALE, target.scale, pull));
        if (phase) card.element.style.height = `${mix(CARD_HEIGHT, target.height ?? CARD_HEIGHT, pull)}px`;

        const depth = (Math.cos(base.theta) + 1) / 2;
        const focusStrength = smoothstep(0, 0.22, pull);
        // 螺旋轴向端点渐隐。
        const edgeFade =
          1 -
          smoothstep(
            CARD_COUNT * CARD_RISE * 0.36,
            CARD_COUNT * CARD_RISE * 0.49,
            Math.abs(base.axis),
          );
        const baseOpacity = (0.26 + depth * 0.72) * edgeFade;
        const isActiveCard = pull > 0.001;
        const queueSuppression = isActiveCard ? 0 : smoothstep(0.08, 0.72, sceneFocus);
        const heroReveal = mix(0.52, 1, smoothstep(0.015, 0.095, position));
        const queueOpacity = baseOpacity * heroReveal * mix(1, 0.72, queueSuppression);
        const opacity = mix(queueOpacity, 1, focusStrength);
        card.element.style.opacity = String(opacity);
        // 饱和度接近 1 时不设 filter：滤镜会把卡变成合成层纹理，文本发糊。
        const saturation = mix(0.55 + depth * 0.45, 1, focusStrength);
        card.element.style.filter = saturation < 0.995 ? `saturate(${saturation.toFixed(3)})` : '';
        card.element.style.zIndex = String(Math.round((card.object.position.z + 20) * 100));
        card.element.classList.toggle('is-extracting', isActiveCard);
      });

      renderer.render(scene, camera);
      placeDemo(currentDemo, demoOpacity, position <= SPIRAL_PHASES.hero.exitStart || position >= 1);
      damped.set(position);
      if (pointerActive) schedulePointerTilt();
    };

    const settleFrame = (timestamp: number) => {
      const elapsed = previousFrameTime
        ? Math.min((timestamp - previousFrameTime) / 1000, 0.05)
        : 1 / 60;
      previousFrameTime = timestamp;
      const delta = targetProgress - renderedProgress;
      renderedProgress += delta * (1 - Math.exp(-elapsed * 14.5));
      if (Math.abs(delta) < 0.00005) renderedProgress = targetProgress;
      renderAt(renderedProgress);
      if (renderedProgress !== targetProgress) {
        animationFrame = requestAnimationFrame(settleFrame);
      } else {
        animationFrame = 0;
        previousFrameTime = 0;
      }
    };

    const scheduleRender = (nextProgress: number) => {
      targetProgress = nextProgress;
      if (!animationFrame) {
        previousFrameTime = 0;
        animationFrame = requestAnimationFrame(settleFrame);
      }
    };

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      viewportWidth = width;
      viewportHeight = height;
      compact = width < 760 || (width <= 1080 && height >= width);
      const stageLeft = host.getBoundingClientRect().left;
      sideProofStart = Math.max(width * .39, ...Array.from(sideCopy, copy => copy.getBoundingClientRect().right - stageLeft + DEMO_GAP));
      toolsProofTop = toolsHeading ? toolsHeading.offsetTop + toolsHeading.offsetHeight + DEMO_GAP : height * .36;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.fov = compact ? 46 : 38;
      camera.position.z = compact ? 27 : 18;
      camera.updateProjectionMatrix();
      targetProgress = progress.get();
      renderedProgress = targetProgress;
      renderAt(renderedProgress);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    sideCopy.forEach(copy => resizeObserver.observe(copy));
    if (toolsHeading) resizeObserver.observe(toolsHeading);
    const unsubscribe = progress.on('change', scheduleRender);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('blur', clearPointerTilt);
    document.documentElement.addEventListener('mouseleave', clearPointerTilt);
    resize();

    return () => {
      unsubscribe();
      cancelAnimationFrame(animationFrame);
      cancelAnimationFrame(pointerFrame);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('blur', clearPointerTilt);
      document.documentElement.removeEventListener('mouseleave', clearPointerTilt);
      cards.forEach(({ object, element }) => {
        object.removeFromParent();
        element.remove();
      });
      renderer.domElement.remove();
      detachDemoScroll();
      demo.remove();
    };
  }, [progress, damped]);

  return <div className="three-helix-stage" ref={hostRef} />;
}
