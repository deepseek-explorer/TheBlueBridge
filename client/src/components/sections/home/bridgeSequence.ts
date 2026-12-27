/**
 * The letters' part of the home page's bridge (WhoItIsFor.tsx): they lie jumbled in the two
 * cards, blue and pink mixed; a few cross over, which leaves every blue letter in the blue card
 * and every pink one in the pink card, still out of order; then the bridge grows and they land on
 * it in order. Only transforms are animated, from and to each letter's own place on the bridge,
 * so nothing else moves.
 */

export const WORDS = ['THE', 'BLUE', 'BRIDGE'] as const;

/**
 * Which letters (by index in THEBLUEBRIDGE; even ones are blue, odd ones pink) start in the left
 * and the right card.
 */
const SLOTS = [
  [12, 11, 4, 1, 2, 9, 6],
  [8, 3, 0, 5, 10, 7],
] as const;
const TILTS = [-11, 7, -5, 12, -8, 9, -4] as const;
/** Pairs that change places: a pink letter goes right, a blue one left. They sort the colours. */
const CROSSINGS = [
  [11, 8],
  [1, 0],
  [9, 10],
] as const;

const REST_MS = 900;
const CROSS_MS = 1700;
const CROSS_STAGGER_MS = 650;
const RETURN_LAG_MS = 320;
/** The colours are sorted: time to see it. */
const SORTED_MS = 900;
const BRIDGE_MS = 900;
const LAND_MS = 1100;
const LAND_STAGGER_MS = 95;

interface Point {
  x: number;
  y: number;
}

/** An offset from the letter's own place, and a tilt in degrees. */
interface Pose extends Point {
  tilt: number;
}

export interface Letter {
  el: HTMLElement;
  /** The centre of its place on the bridge, in the viewport when it was scattered. */
  home: Point;
  pose: Pose;
}

const AT_HOME: Pose = { x: 0, y: 0, tilt: 0 };

const centreOf = (rect: DOMRect): Point => ({
  x: rect.x + rect.width / 2,
  y: rect.y + rect.height / 2,
});

const transformOf = ({ x, y, tilt }: Pose) => `translate(${x}px, ${y}px) rotate(${tilt}deg)`;

/** The pose that puts `letter` at a point of the viewport. */
const poseAt = (letter: Letter, point: Point, tilt: number): Pose => ({
  x: point.x - letter.home.x,
  y: point.y - letter.home.y,
  tilt,
});

/** Puts every letter in its place on the bridge. */
export function settle(tiles: readonly HTMLElement[]): void {
  for (const el of tiles) {
    for (const animation of el.getAnimations()) animation.cancel();
    el.style.transform = '';
  }
}

/** Lays the letters out jumbled in the two cards' word areas. */
export function scatter(tiles: readonly HTMLElement[], areas: readonly HTMLElement[]): Letter[] {
  settle(tiles);
  const letters = tiles.map((el) => ({
    el,
    home: centreOf(el.getBoundingClientRect()),
    pose: AT_HOME,
  }));
  SLOTS.forEach((slots, side) => {
    const area = areas[side]?.getBoundingClientRect();
    if (!area) return;
    const middle = centreOf(area);
    const columnWidth = Math.min(area.width, 230) / 4.3;
    slots.forEach((index, k) => {
      const letter = letters[index];
      if (!letter) return;
      // Four in the first row, the rest under them, each a little off its line.
      const second = k > 3;
      const inRow = second ? slots.length - 4 : 4;
      const column = second ? k - 4 : k;
      const point = {
        x: middle.x + (column - (inRow - 1) / 2) * columnWidth + (k % 2 ? 5 : -4),
        y: middle.y + (second ? 0.67 : -0.67) * letter.el.offsetHeight + ((k % 3) - 1) * 4,
      };
      letter.pose = poseAt(letter, point, TILTS[k] ?? 0);
      letter.el.style.transform = transformOf(letter.pose);
    });
  });
  return letters;
}

interface Stage {
  tiles: readonly HTMLElement[];
  areas: readonly HTMLElement[];
  /** The space between the cards, where the bridge stands. */
  span: HTMLElement;
  /** The cards stand side by side, not one above the other. */
  sideBySide: boolean;
}

/**
 * Plays it once: sorting, then `raiseBridge()`, then landing. Rejects if `signal` aborts,
 * leaving the letters to be put in place with `settle`.
 */
export async function playSequence(
  { tiles, areas, span, sideBySide }: Stage,
  raiseBridge: () => void,
  signal: AbortSignal,
): Promise<void> {
  await pause(REST_MS, signal);
  const letters = scatter(tiles, areas);
  const box = span.getBoundingClientRect();
  const middle = centreOf(box);

  /** Halfway, along the arrows: to the right through the upper lane, back through the lower (or down and up). */
  const lane = (direction: 1 | -1): Point =>
    sideBySide
      ? { x: middle.x, y: middle.y + (direction > 0 ? 71 : 105) }
      : { x: middle.x - direction * box.width * 0.38, y: middle.y };

  await Promise.all(
    CROSSINGS.flatMap(([a, b], i) => {
      const going = letters[a];
      const coming = letters[b];
      if (!going || !coming) return [];
      const placeOf = ({ home, pose }: Letter) => ({ x: home.x + pose.x, y: home.y + pose.y });
      const goingTo = poseAt(going, placeOf(coming), coming.pose.tilt);
      const comingTo = poseAt(coming, placeOf(going), going.pose.tilt);
      const delay = i * CROSS_STAGGER_MS;
      return [
        move(going, [poseAt(going, lane(1), 0), goingTo], CROSS_MS, delay),
        move(coming, [poseAt(coming, lane(-1), 0), comingTo], CROSS_MS, delay + RETURN_LAG_MS),
      ];
    }),
  );
  await pause(SORTED_MS, signal);

  raiseBridge();
  await pause(BRIDGE_MS, signal);

  await Promise.all(
    letters.map((letter, i) => move(letter, [AT_HOME], LAND_MS, i * LAND_STAGGER_MS)),
  );
  signal.throwIfAborted();
  settle(tiles);
}

/** Moves a letter through `poses` and leaves it at the last. */
async function move(
  letter: Letter,
  poses: readonly Pose[],
  duration: number,
  delay: number,
): Promise<void> {
  const last = poses.at(-1) ?? letter.pose;
  const animation = letter.el.animate(
    [letter.pose, ...poses].map((pose) => ({ transform: transformOf(pose) })),
    { duration, delay, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'both' },
  );
  letter.pose = last;
  await animation.finished;
  letter.el.style.transform = transformOf(last);
  animation.cancel();
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const stop = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Stopped', 'AbortError'));
    };
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    signal.addEventListener('abort', stop, { once: true });
  });
}

/** The cable, in its 500x87 drawing: M0 2C130 64 370 64 500 2. */
export const CABLE = { width: 500, height: 87, path: 'M0 2C130 64 370 64 500 2' } as const;

export interface Hanger {
  x: number;
  top: number;
}

/** Where a hanger meets the cable above each letter. Reads layout, so transforms don't matter. */
export function hangersAbove(tiles: readonly HTMLElement[], span: HTMLElement): Hanger[] {
  return tiles.map((el) => {
    const x = ((el.offsetLeft + el.offsetWidth / 2) / span.offsetWidth) * CABLE.width;
    return { x, top: cableAt(x) };
  });
}

/** The cable's height at `x`: finds the curve's parameter by halving, x only ever grows with it. */
function cableAt(x: number): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const t = (low + high) / 2;
    const at = 3 * (1 - t) ** 2 * t * 130 + 3 * (1 - t) * t * t * 370 + t ** 3 * 500;
    if (at < x) low = t;
    else high = t;
  }
  const t = low;
  return 2 * ((1 - t) ** 3 + t ** 3) + 192 * ((1 - t) ** 2 * t + (1 - t) * t * t);
}
