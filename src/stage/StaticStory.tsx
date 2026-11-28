import { useEffect, useRef, useState } from 'react';
import { Wordmark } from '../components/brand/Wordmark';
import { hero, phases } from '../site';
import { DownloadButton, useRelease } from '../releases';
import { FloatingVignette } from './StageVignettes';
import { HeroCarousel } from './Headings';
import {
  CONNECTION_CARD,
  CHAT_CARD,
  TOOLS_CARD,
  TIMELINE_CARD,
  frontHTML,
  type CardKind,
} from './cards';

/** 960px 设计稿卡片等比缩放到容器宽。 */
function useDesignScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 960));
    ro.observe(el);
    setScale(el.clientWidth / 960);
    return () => ro.disconnect();
  }, []);
  return { ref, scale };
}

function StaticCard({ kind, idx }: { kind: CardKind; idx: number }) {
  const { ref, scale } = useDesignScale();
  return (
    <div ref={ref} className="static-card">
      <div
        className="static-card__inner three-card-face"
        style={{ transform: `scale(${scale})` }}
        dangerouslySetInnerHTML={{ __html: frontHTML(kind, idx) }}
      />
    </div>
  );
}

/**
 * 自然滚动的顺序阅读章节：无 sticky、无螺旋、无持续动画，
 * 三段叙事纵向排列，卡片为静态 DOM。
 */
export function StaticStory() {
  const { mobileDevice } = useRelease();
  const chapters: { kind: CardKind; idx: number; second?: { kind: CardKind; idx: number } }[] = [
    { kind: 'chat', idx: CHAT_CARD },
    { kind: 'tools', idx: TOOLS_CARD, second: { kind: 'connection', idx: CONNECTION_CARD } },
    { kind: 'timeline', idx: TIMELINE_CARD },
  ];
  return (
    <div id="story" className="static-story">
      <section className="static-hero">
        {/* 与首屏同一 hero 布局与轮播，静态入口保持普通文档流（hero-layout--static） */}
        <div className="hero-layout hero-layout--static">
          <div className="hero-copy">
            <p className="hero-eyebrow">{hero.eyebrow}</p>
            <div className="hero-title">
              <h1 className="hero-title__text">
                <span className="hero-title__bottom">
                  <Wordmark className="hero-title__wordmark" />
                  <span className="sr-only">{hero.title}</span>
                  <i className="hero-title__band" aria-hidden="true" />
                </span>
              </h1>
            </div>
            <div className="hero-rule" />
            <p className="hero-sub">{hero.sub}</p>
            <div className="hero-actions">
              <DownloadButton className="btn btn--solid" label={hero.primary} />
              <a className={mobileDevice ? 'btn btn--solid' : 'btn btn--ghost'} href="/docs/guide">{hero.secondary}</a>
            </div>
          </div>
          <HeroCarousel />
        </div>
      </section>
      {chapters.map((ch, i) => (
        <section key={i} className="static-story__chapter">
          <div className="static-story__text">
            <h2 className="phase-heading__title">{phases[i].lines.join('')}</h2>
            <p className="phase-heading__note">{phases[i].note}</p>
            {i !== 1 && <FloatingVignette kind={i === 0 ? 'query' : 'parcel'} className="static-vignette" />}
          </div>
          <div className="static-story__cards">
            <StaticCard kind={ch.kind} idx={ch.idx} />
            {ch.second && <StaticCard kind={ch.second.kind} idx={ch.second.idx} />}
          </div>
        </section>
      ))}
    </div>
  );
}
