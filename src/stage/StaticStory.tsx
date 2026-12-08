import { useEffect, useRef } from 'react';
import { Wordmark } from '../components/brand/Wordmark';
import { hero, phases } from '../site';
import { DownloadButton, useRelease } from '../releases';
import { FloatingVignette } from './StageVignettes';
import { HeroCarousel } from './Headings';
import { demoTitle, demoUrl, type DemoCard } from './cards';
import { attachDemoScrollPassThrough } from './demoScrollPassThrough';

function StaticCard({ kind }: { kind: DemoCard }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    return attachDemoScrollPassThrough(frame);
  }, [kind]);

  return (
    <div className="static-card static-card--demo">
      <iframe
        ref={frameRef}
        className="product-demo-frame"
        title={demoTitle[kind]}
        src={demoUrl(kind)}
        loading="lazy"
        sandbox="allow-scripts allow-same-origin"
        referrerPolicy="no-referrer"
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
  const chapters: DemoCard[] = ['chat', 'tools', 'timeline'];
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
      {chapters.map((kind, i) => (
        <section key={kind} className="static-story__chapter">
          <div className="static-story__text">
            <h2 className="phase-heading__title">{phases[i].lines.join('')}</h2>
            <p className="phase-heading__note">{phases[i].note}</p>
            {i !== 1 && <FloatingVignette kind={i === 0 ? 'query' : 'parcel'} className="static-vignette" />}
          </div>
          <div className="static-story__cards">
            <StaticCard kind={kind} />
          </div>
        </section>
      ))}
    </div>
  );
}
