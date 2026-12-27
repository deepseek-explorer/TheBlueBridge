import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { Avatar } from '../../../components/ui/Avatar';
import { cn } from '../../../lib/cn';
import { useInView } from '../../../lib/useInView';
import { MEDIA, useMediaQuery } from '../../../lib/useMediaQuery';
import type { MapMember } from '../types';
import { createMapEngine, type MapEngine, type PlacedNode } from './mapEngine';
import { buildMemberMap, type MapNode, type MemberMapLayout, type Size } from './mapLayout';

/** How far an arrow key moves the map. */
const STEP = 110;
const ARROWS: Partial<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

export interface MapSurfaceHandle {
  recentre: () => void;
}

interface MapSurfaceProps {
  ref?: Ref<MapSurfaceHandle>;
  members: readonly MapMember[];
  /** The member whose profile is being opened: her ring pulses until it shows. */
  selectedKey: string | null;
  onSelect: (member: MapMember) => void;
  /** Shown over the map: a loading, empty or error message. */
  children?: ReactNode;
  className?: string;
}

/**
 * The map itself: drag, swipe or use the arrow keys to move over it, endlessly. React renders
 * only the members on or near the screen; mapEngine.ts moves them and draws the rest.
 */
export function MapSurface({
  ref,
  members,
  selectedKey,
  onSelect,
  children,
  className,
}: MapSurfaceProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MapEngine | null>(null);
  const [view, setView] = useState<Size | null>(null);
  const [placed, setPlaced] = useState<{ map: MemberMapLayout; nodes: PlacedNode[] } | null>(null);
  /** The member pointed at, or nearest the middle while the keyboard moves the map. */
  const [active, setActive] = useState<string | null>(null);
  const [byKeyboard, setByKeyboard] = useState(false);
  const reducedMotion = useMediaQuery(MEDIA.reducedMotion);
  const inView = useInView(surfaceRef);

  const byKey = useMemo(() => new Map(members.map((member) => [member.key, member])), [members]);
  const map = useMemo(
    () =>
      view &&
      buildMemberMap(
        members.map(({ key }) => key),
        view,
      ),
    [members, view],
  );
  const activeIndex = map && active !== null ? map.nodes.findIndex((n) => n.key === active) : -1;

  useLayoutEffect(() => {
    const [surface, canvas, plane] = [surfaceRef.current, canvasRef.current, planeRef.current];
    if (!surface || !canvas || !plane) return;
    const engine = createMapEngine({
      surface,
      canvas,
      plane,
      reducedMotion,
      onPlaced: setPlaced,
    });
    engineRef.current = engine;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = surface;
      if (width === 0 || height === 0) return;
      setView((now) => (now?.width === width && now.height === height ? now : { width, height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    return () => {
      observer.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, [reducedMotion]);

  // `reducedMotion` makes a new engine, which needs all of these again.
  useLayoutEffect(() => {
    if (map && view) engineRef.current?.setMap(map, view);
  }, [map, view, reducedMotion]);
  useEffect(() => {
    engineRef.current?.setActive(activeIndex === -1 ? null : activeIndex);
  }, [activeIndex, reducedMotion]);
  useEffect(() => {
    engineRef.current?.setDrifting(inView);
  }, [inView, reducedMotion]);

  useImperativeHandle(ref, () => ({
    recentre: () => {
      setActive(null);
      engineRef.current?.recentre();
    },
  }));

  const point = useCallback((key: string | null) => {
    setByKeyboard(false);
    setActive(key);
  }, []);

  const activateIndex = (index: number | null) => {
    setActive(index === null ? null : (map?.nodes[index]?.key ?? null));
    setByKeyboard(true);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      activateIndex(engineRef.current?.moveBy(...arrow) ?? null);
    } else if (event.key === 'Enter' || event.key === ' ') {
      // On a member's own button the browser turns the key into a click.
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      const member = active === null ? undefined : byKey.get(active);
      if (member) onSelect(member);
    }
  };

  const neighbours = new Set(
    activeIndex === -1 ? [] : map?.neighbours[activeIndex]?.map((i) => map.nodes[i]?.key),
  );

  return (
    <div className={cn('relative', className)}>
      {/* An `application` handles its own keys and pointers, which these rules don't know. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={surfaceRef}
        role="application"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-label="Map of members. The arrow keys move the map. Enter opens the highlighted member."
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          const { target, currentTarget } = event;
          if (target === currentTarget && target.matches(':focus-visible')) {
            activateIndex(engineRef.current?.nearest() ?? null);
          }
        }}
        onBlur={() => {
          setActive(null);
          setByKeyboard(false);
        }}
        className={cn(
          'absolute inset-0 cursor-grab touch-pan-y overflow-hidden select-none focus-visible:-outline-offset-2 data-dragging:cursor-grabbing',
        )}
      >
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
        <div ref={planeRef} className="absolute top-0 left-0 will-change-transform">
          {placed?.nodes.map(({ index, x, y }) => {
            const node = placed.map.nodes[index];
            const member = node && byKey.get(node.key);
            if (!node || !member) return null;
            return (
              <MemberNode
                key={node.key}
                member={member}
                node={node}
                x={x}
                y={y}
                labelWidth={placed.map.labelWidth}
                light={node.key === active ? 'full' : neighbours.has(node.key) ? 'half' : 'none'}
                opening={node.key === selectedKey}
                onPoint={point}
                onOpen={onSelect}
              />
            );
          })}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {byKeyboard && active !== null ? byKey.get(active)?.name : ''}
      </p>
      {children}
    </div>
  );
}

const RINGS = {
  blue: 'border-accent-soft',
  pink: 'border-accent-2-soft',
} as const;

const LIGHTS = {
  none: '',
  half: 'ring-3 ring-text/10',
  full: 'scale-108 ring-4 ring-text/15',
} as const;

interface MemberNodeProps {
  member: MapMember;
  node: MapNode;
  /** Where the photo's centre is on the endless plane. */
  x: number;
  y: number;
  labelWidth: number;
  light: keyof typeof LIGHTS;
  opening: boolean;
  /** The pointer is on this member, or has left her (null). */
  onPoint: (key: string | null) => void;
  onOpen: (member: MapMember) => void;
}

/**
 * One member: her photo in a thin ring, her name below. Not a tab stop, as there may be
 * hundreds: the keyboard reaches everyone through the map (arrow keys, then Enter). `memo`, so
 * when someone comes near the screen only she is rendered, not everybody on it.
 */
const MemberNode = memo(function MemberNode({
  member,
  node,
  x,
  y,
  labelWidth,
  light,
  opening,
  onPoint,
  onOpen,
}: MemberNodeProps) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-haspopup="dialog"
      onClick={() => {
        onOpen(member);
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onPoint(member.key);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') onPoint(null);
      }}
      style={{
        width: labelWidth,
        transform: `translate(${x - labelWidth / 2}px, ${y - node.size / 2}px)`,
      }}
      className="absolute top-0 left-0 flex cursor-[inherit] flex-col items-center"
    >
      <span
        style={{ width: node.size, height: node.size }}
        className={cn(
          'relative z-1 rounded-full border-3 bg-surface transition-[scale,box-shadow] duration-300',
          RINGS[node.tone],
          LIGHTS[light],
          opening && 'animate-twinkle',
        )}
      >
        <Avatar
          user={{ id: member.key, name: member.name, avatarUrl: member.photoUrl }}
          size="xl"
          className="size-full"
        />
      </span>
      {/* On the map's own colour, close around the letters: a line passing behind never runs
          through a name, shows between it and the photo, or looks cut short beside it. */}
      <span className="-mt-1 h-2 w-12 bg-map" />
      <span className="line-clamp-2 max-w-full text-sm wrap-anywhere">
        <span className="bg-map box-decoration-clone px-1 py-0.5 text-text">{member.name}</span>
      </span>
    </button>
  );
});
