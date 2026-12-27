import {
  LABEL_HEIGHT,
  nearestCopy,
  type MemberMapLayout,
  type Point,
  type Size,
  type Tone,
} from './mapLayout';

/**
 * Moves the member map and draws its lines, outside React so a frame costs almost
 * nothing: the photos and names are real elements in one plane that slides, and React only hears
 * about it when someone comes near the screen or leaves it.
 *
 * `camera` is the point of the endless plane at the middle of the view. Everyone is shown at
 * the copy of her place nearest to it, one copy each; as the map repeats only beyond the
 * screen (mapLayout.ts), that swap always happens out of sight.
 */

/** A member near the screen: her index in the layout and where on the endless plane she is. */
export interface PlacedNode extends Point {
  index: number;
}

export interface MapEngine {
  setMap(map: MemberMapLayout, view: Size): void;
  /** Brightens this member's lines. */
  setActive(index: number | null): void;
  /** Whether the map may drift by itself: on screen, and motion is welcome. */
  setDrifting(allowed: boolean): void;
  /** Glides by this much and returns who will be nearest the middle. */
  moveBy(dx: number, dy: number): number | null;
  recentre(): void;
  nearest(): number | null;
  destroy(): void;
}

interface EngineOptions {
  surface: HTMLElement;
  canvas: HTMLCanvasElement;
  plane: HTMLElement;
  reducedMotion: boolean;
  onPlaced: (placed: { map: MemberMapLayout; nodes: PlacedNode[] }) => void;
}

/** How far a press moves before it is a drag and no longer a click. */
const DRAG_FROM = { mouse: 4, touch: 9 };
/** Members this far outside the view are ready before they arrive. */
const MARGIN = 140;
const DRIFT = { x: 7, y: 3 };
/** Time constants of the glide after a drag, and of a move to a chosen place. */
const GLIDE_MS = 380;
const MOVE_MS = 130;
const MAX_SPEED = 2.6;

export function createMapEngine(options: EngineOptions): MapEngine {
  const { surface, canvas, plane, reducedMotion } = options;
  const context = canvas.getContext('2d');
  const styles = getComputedStyle(surface);
  const colours: Record<Tone, string> = {
    blue: styles.getPropertyValue('--color-accent-soft'),
    pink: styles.getPropertyValue('--color-accent-2-soft'),
  };

  let map: MemberMapLayout | null = null;
  let view: Size = { width: 0, height: 0 };
  const camera: Point = { x: 0, y: 0 };
  let velocity: Point | null = null;
  let target: Point | null = null;
  let active: number | null = null;
  let placedAs = '';

  /** Nobody has moved or pressed it yet: it drifts, and stays centred on its start. */
  let untouched = true;
  let driftAllowed = false;
  let hovered = false;

  let frame = 0;
  let lastTime = 0;

  function requestFrame(): void {
    if (frame === 0) frame = requestAnimationFrame(tick);
  }

  function tick(now: number): void {
    frame = 0;
    const elapsed = lastTime === 0 ? 16 : Math.min(now - lastTime, 50);
    const moving = move(elapsed);
    if (!moving && !dragging) {
      // At rest on whole pixels, where text is sharp.
      camera.x = Math.round(camera.x);
      camera.y = Math.round(camera.y);
    }
    draw();
    lastTime = moving ? now : 0;
    if (moving) requestFrame();
  }

  /** Advances whatever moves the map; false once it is at rest. */
  function move(elapsed: number): boolean {
    if (target) {
      const share = reducedMotion ? 1 : 1 - Math.exp(-elapsed / MOVE_MS);
      camera.x += (target.x - camera.x) * share;
      camera.y += (target.y - camera.y) * share;
      if (Math.hypot(target.x - camera.x, target.y - camera.y) < 0.4) target = null;
      return target !== null;
    }
    if (velocity) {
      camera.x += velocity.x * elapsed;
      camera.y += velocity.y * elapsed;
      const slower = Math.exp(-elapsed / GLIDE_MS);
      velocity = { x: velocity.x * slower, y: velocity.y * slower };
      if (Math.hypot(velocity.x, velocity.y) < 0.01) velocity = null;
      return velocity !== null;
    }
    if (drifts()) {
      camera.x += (DRIFT.x * elapsed) / 1000;
      camera.y += (DRIFT.y * elapsed) / 1000;
      return true;
    }
    return false;
  }

  const drifts = () => untouched && driftAllowed && !hovered && !reducedMotion;

  /* ------------------------------------------------------------- drawing */

  function draw(): void {
    if (!map) return;
    const x = Math.round(view.width / 2) - camera.x;
    const y = Math.round(view.height / 2) - camera.y;
    plane.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    placeNodes(map);
    drawLines(map);
  }

  function placeNodes(current: MemberMapLayout): void {
    const reachX = (view.width + current.labelWidth) / 2 + MARGIN;
    const reachY = view.height / 2 + LABEL_HEIGHT + MARGIN;
    const nodes: PlacedNode[] = [];
    let as = '';
    current.nodes.forEach((node, index) => {
      const x = nearestCopy(node.x, camera.x, current.width);
      const y = nearestCopy(node.y, camera.y, current.height);
      if (Math.abs(x - camera.x) > reachX || Math.abs(y - camera.y) > reachY) return;
      nodes.push({ index, x, y });
      as += `${index}:${Math.round(x)}:${Math.round(y)} `;
    });
    if (as === placedAs) return;
    placedAs = as;
    options.onPlaced({ map: current, nodes });
  }

  function drawLines(current: MemberMapLayout): void {
    if (!context) return;
    const { width, height } = view;
    const density = canvas.width / Math.max(width, 1);
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    // From here on in the plane's own coordinates.
    context.translate(Math.round(width / 2) - camera.x, Math.round(height / 2) - camera.y);
    const left = camera.x - width / 2;
    const top = camera.y - height / 2;

    context.lineCap = 'round';
    for (const edge of current.edges) {
      const isActive = active !== null && (edge.from === active || edge.to === active);
      context.lineWidth = isActive ? 3.5 : 2;
      context.globalAlpha = isActive || active === null ? 1 : 0.55;
      // A long line can reach into view from a copy whose middle is far outside it, so every
      // copy that touches the view is drawn.
      const x0 = Math.min(edge.x, edge.x + edge.dx);
      const y0 = Math.min(edge.y, edge.y + edge.dy);
      const firstX = Math.ceil((left - x0 - Math.abs(edge.dx)) / current.width);
      const firstY = Math.ceil((top - y0 - Math.abs(edge.dy)) / current.height);
      for (let i = firstX; x0 + i * current.width <= left + width; i++) {
        for (let j = firstY; y0 + j * current.height <= top + height; j++) {
          const x = edge.x + i * current.width;
          const y = edge.y + j * current.height;
          const bridge = context.createLinearGradient(x, y, x + edge.dx, y + edge.dy);
          // The ends are under the photos; the change of colour happens between them.
          bridge.addColorStop(0.2, colours.blue);
          bridge.addColorStop(0.8, colours.pink);
          context.strokeStyle = bridge;
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x + edge.dx, y + edge.dy);
          context.stroke();
        }
      }
    }
  }

  /* ------------------------------------------------------------- dragging */

  let press: { id: number; x: number; y: number; lastX: number; lastY: number } | null = null;
  let dragging = false;
  let swallowClick = false;
  let trail: { x: number; y: number; time: number }[] = [];

  function touched(): void {
    untouched = false;
    velocity = null;
    target = null;
  }

  function onPointerDown(event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0) return;
    touched();
    swallowClick = false;
    const { clientX: x, clientY: y } = event;
    press = { id: event.pointerId, x, y, lastX: x, lastY: y };
    trail = [{ x, y, time: event.timeStamp }];
  }

  function onPointerMove(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    const { clientX: x, clientY: y } = event;
    if (!dragging) {
      const dx = Math.abs(x - press.x);
      const dy = Math.abs(y - press.y);
      const mouse = event.pointerType === 'mouse';
      if (Math.hypot(dx, dy) < (mouse ? DRAG_FROM.mouse : DRAG_FROM.touch)) return;
      // A finger going up or down scrolls the page (`touch-pan-y`): the browser takes it over
      // and cancels this press. One that starts sideways moves the map, then in any direction.
      if (!mouse && dy > dx) return;
      dragging = true;
      surface.setPointerCapture(event.pointerId);
      surface.dataset.dragging = '';
    }
    camera.x -= x - press.lastX;
    camera.y -= y - press.lastY;
    press.lastX = x;
    press.lastY = y;
    trail.push({ x, y, time: event.timeStamp });
    trail = trail.filter(({ time }) => event.timeStamp - time < 90);
    requestFrame();
  }

  function onPointerEnd(event: PointerEvent): void {
    if (press?.id !== event.pointerId) return;
    press = null;
    if (!dragging) return;
    dragging = false;
    delete surface.dataset.dragging;
    swallowClick = true;
    // The click that belongs to this drag, if any, comes before the next task.
    setTimeout(() => {
      swallowClick = false;
    });
    const first = trail[0];
    if (event.type === 'pointerup' && first && !reducedMotion) {
      const time = event.timeStamp - first.time;
      if (time > 0 && trail.length > 1) {
        const limit = (value: number) => Math.max(-MAX_SPEED, Math.min(MAX_SPEED, value));
        velocity = {
          x: limit((first.x - event.clientX) / time),
          y: limit((first.y - event.clientY) / time),
        };
      }
    }
    requestFrame();
  }

  function onClick(event: MouseEvent): void {
    if (!swallowClick) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function setHovered(value: boolean) {
    return (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      hovered = value;
      requestFrame();
    };
  }

  const listening = new AbortController();
  const { signal } = listening;
  surface.addEventListener('pointerdown', onPointerDown, { signal });
  surface.addEventListener('pointermove', onPointerMove, { signal });
  surface.addEventListener('pointerup', onPointerEnd, { signal });
  surface.addEventListener('pointercancel', onPointerEnd, { signal });
  // Released outside before it became a drag.
  window.addEventListener('pointerup', onPointerEnd, { signal });
  surface.addEventListener('pointerenter', setHovered(true), { signal });
  surface.addEventListener('pointerleave', setHovered(false), { signal });
  surface.addEventListener('click', onClick, { signal, capture: true });
  // A photo would otherwise be dragged as a file.
  surface.addEventListener(
    'dragstart',
    (event) => {
      event.preventDefault();
    },
    { signal },
  );

  function nearestTo(point: Point): number | null {
    let best: number | null = null;
    let least = Infinity;
    map?.nodes.forEach((node, index) => {
      const away = Math.hypot(
        nearestCopy(node.x, point.x, map?.width ?? 1) - point.x,
        nearestCopy(node.y, point.y, map?.height ?? 1) - point.y,
      );
      if (away < least) {
        least = away;
        best = index;
      }
    });
    return best;
  }

  return {
    setMap(next, size) {
      map = next;
      view = size;
      placedAs = '';
      const density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size.width * density);
      canvas.height = Math.round(size.height * density);
      if (untouched) Object.assign(camera, next.home);
      cancelAnimationFrame(frame);
      frame = 0;
      draw(); // at once: a resized canvas is blank
      requestFrame();
    },
    setActive(index) {
      active = index;
      requestFrame();
    },
    setDrifting(allowed) {
      driftAllowed = allowed;
      requestFrame();
    },
    moveBy(dx, dy) {
      const from = target ?? camera;
      const to = { x: from.x + dx, y: from.y + dy };
      touched();
      target = to;
      requestFrame();
      return nearestTo(to);
    },
    recentre() {
      if (!map) return;
      touched();
      target = {
        x: nearestCopy(map.home.x, camera.x, map.width),
        y: nearestCopy(map.home.y, camera.y, map.height),
      };
      requestFrame();
    },
    nearest: () => nearestTo(target ?? camera),
    destroy() {
      cancelAnimationFrame(frame);
      listening.abort();
    },
  };
}
