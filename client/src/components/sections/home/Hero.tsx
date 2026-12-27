import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';

import { SITE_NAME } from '../../../app/site';
import { HERO_BRIDGE } from '../../../assets/images';
import { BLOGS_PATH } from '../../../features/blogs/lib/paths';
import { QUERIES_PATH } from '../../../features/queries/lib/paths';
import { useInView } from '../../../lib/useInView';
import { Container } from '../../layout/Container';
import { Section } from '../../layout/Section';
import { Picture } from '../../ui/Picture';
import { sweepButtonClasses } from '../../ui/sweepButtonClasses';
import { SECTION_IDS } from './sectionIds';

const TAGLINE = 'Connected by Jodhpur. United by ambition.';

/** How wide the picture is drawn: it covers a fixed height on phones, the whole width later. */
const IMAGE_SIZES =
  '(min-width: 95rem) 95rem, (min-width: 56.25rem) 100vw, clamp(49rem, 207vw, 78rem)';

export function Hero({ visitor }: { visitor: boolean }) {
  return (
    <Section
      tone="inverse"
      spacing="none"
      aria-labelledby="hero-title"
      className="pb-15 text-center wide:pb-18 short-wide:pb-11.5"
    >
      <div className="relative mx-auto h-[clamp(11.875rem,50vw,18.75rem)] max-w-hero overflow-hidden wide:aspect-hero wide:h-auto short-wide:aspect-auto short-wide:h-[44vh] short-phone:h-28">
        <Picture
          image={HERO_BRIDGE}
          alt="Two women meeting at the centre of a glowing bridge"
          sizes={IMAGE_SIZES}
          priority
          className="absolute inset-0"
          imgClassName="max-h-full min-h-full object-cover [mask-image:linear-gradient(90deg,transparent,black_7%,black_93%,transparent)]"
        />
        <MovingLights />
      </div>

      <Container>
        <h1
          id="hero-title"
          className="mt-4.5 text-hero uppercase short-wide:mt-2 short-wide:text-[clamp(2.0625rem,9vh,4.625rem)] short-phone:mt-1.5"
        >
          {SITE_NAME}
        </h1>
        <p className="mt-3 font-display text-hero-line text-balance italic short-wide:mt-2 short-phone:mt-1.5">
          {TAGLINE}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.25 min-[23.75rem]:gap-3.5 short-wide:mt-5.5 short-phone:mt-4">
          {visitor ? (
            <>
              <Link to={{ hash: SECTION_IDS.join }} className={sweepButtonClasses('blue')}>
                How to join
              </Link>
              <Link to={{ hash: SECTION_IDS.inside }} className={sweepButtonClasses('pink')}>
                See what’s inside
              </Link>
            </>
          ) : (
            <>
              <Link to={BLOGS_PATH} className={sweepButtonClasses('blue')}>
                Read blogs
              </Link>
              <Link to={QUERIES_PATH} className={sweepButtonClasses('pink')}>
                Ask a query
              </Link>
            </>
          )}
        </div>
      </Container>
    </Section>
  );
}

/** Along the deck, from each end to the women, in the picture's own 1520x368 space. */
const LIGHTS = [
  { fill: 'fill-accent-soft', path: 'M30 354C260 290 520 292 722 289' },
  { fill: 'fill-accent-2-soft', path: 'M1490 354C1260 290 1000 292 800 289' },
] as const;

/**
 * A blue and a pink light that travel the deck to meet in the middle. Drawn over the picture
 * with the same crop (`slice` is `object-cover`), so they keep to the bridge at every width.
 */
function MovingLights() {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref);
  const blurId = useId();

  useEffect(() => {
    if (inView) ref.current?.unpauseAnimations();
    else ref.current?.pauseAnimations();
  }, [inView]);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 1520 368"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full motion-reduce:hidden"
    >
      <filter id={blurId} x="-3" y="-3" width="7" height="7">
        <feGaussianBlur stdDeviation="5" />
      </filter>
      {LIGHTS.map(({ fill, path }) => (
        <g key={path} opacity="0">
          <circle r="9" filter={`url(#${blurId})`} className={fill} />
          <circle r="3" className="fill-text" />
          <animateMotion
            dur="5s"
            repeatCount="indefinite"
            calcMode="spline"
            keyTimes="0;1"
            keySplines=".4 0 .5 1"
            path={path}
          />
          <animate attributeName="opacity" values="0;1;1;0" dur="5s" repeatCount="indefinite" />
        </g>
      ))}
    </svg>
  );
}
