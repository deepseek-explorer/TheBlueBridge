import { hashString } from '../../../lib/hash.ts';

/**
 * Where everyone stands on the member map: plain numbers, no DOM.
 *
 * The map is one rectangle that repeats in every direction, so moving over it never ends.
 * - It is larger than what is on screen by more than one member's space, so nobody can be on
 *   screen twice, however few members there are.
 * - It is divided into cells and each member keeps inside one, with room for the name: photos and
 *   names can never overlap, whatever the numbers.
 * - Every choice (cell, position in it, size, ring) comes from the member's public random key,
 *   so the map looks the same on every visit. Nothing else about anyone is known here: sizes
 *   and lines mean nothing.
 */

export interface Size {
  width: number;
  height: number;
}
export interface Point {
  x: number;
  y: number;
}
export type Tone = 'blue' | 'pink';

export interface MapNode extends Point {
  key: string;
  /** Diameter of the photo; x and y are its centre. */
  size: number;
  tone: Tone;
}
/**
 * A line from one node the short way to another, over the rectangle's edge if that is nearer.
 * It is drawn from blue to pink, so where the two rings differ `from` is the blue one.
 */
export interface MapEdge extends Point {
  from: number;
  to: number;
  dx: number;
  dy: number;
}
export interface MemberMapLayout extends Size {
  nodes: MapNode[];
  edges: MapEdge[];
  /** For each node, the nodes its lines lead to. */
  neighbours: number[][];
  /** The width a name may take, on up to two lines. */
  labelWidth: number;
  /** Where the map starts: the point with the most members in view. */
  home: Point;
}

interface Scale {
  cell: Size;
  labelWidth: number;
  sizes: readonly number[];
}
/** The smallest cell holds a photo, two lines of name and a gap on every side. */
const PHONE: Scale = { cell: { width: 156, height: 140 }, labelWidth: 134, sizes: [50, 56, 62] };
const DESKTOP: Scale = { cell: { width: 184, height: 164 }, labelWidth: 144, sizes: [56, 65, 74] };
const PHONE_BELOW = 640;

/** Under the photo: a small gap and two lines of name. */
export const LABEL_HEIGHT = 46;
const GAP = 8;
/** Spare cells, so members are not packed in rows. */
const SPARE = 1.18;
/** The view is rounded up to these steps, so a small resize moves nobody. */
const VIEW_STEP: Size = { width: 160, height: 120 };

export function buildMemberMap(keys: readonly string[], view: Size): MemberMapLayout {
  const scale = view.width < PHONE_BELOW ? PHONE : DESKTOP;
  const { width, height, cols, rows } = divide(keys.length, view, scale);
  const area = { width, height };
  const nodes = placeNodes(keys, { width: width / cols, height: height / rows }, cols, rows, scale);
  const { edges, neighbours } = connect(nodes, area, scale.labelWidth);
  return {
    ...area,
    nodes,
    edges,
    neighbours,
    labelWidth: scale.labelWidth,
    home: findHome(nodes, edges, area, view, scale.labelWidth),
  };
}

/** The copy of `value` (which repeats every `period`) nearest to `around`. */
export function nearestCopy(value: number, around: number, period: number): number {
  return value + Math.round((around - value) / period) * period;
}

/** The rectangle and its cells: as small as the view allows, larger once members need room. */
function divide(count: number, view: Size, { cell }: Scale) {
  const wanted = count <= 3 ? Math.max(count, 1) : Math.ceil(count * SPARE);
  const roundUp = (value: number, step: number) => Math.ceil(value / step) * step;
  let width = roundUp(view.width, VIEW_STEP.width) + cell.width;
  let height = roundUp(view.height, VIEW_STEP.height) + cell.height;
  const fits = () => Math.floor(width / cell.width) * Math.floor(height / cell.height);
  if (fits() < wanted) {
    // Widen and heighten by whole cells, keeping it from becoming a long strip.
    let cols = Math.floor(width / cell.width);
    let rows = Math.floor(height / cell.height);
    while (cols * rows < wanted) {
      if (cols * cell.width <= rows * cell.height * 1.4) cols++;
      else rows++;
    }
    width = Math.max(width, cols * cell.width);
    height = Math.max(height, rows * cell.height);
  }

  // Of the grids with enough cells: few empty ones, and cells about as wide as they are tall.
  let best = { cols: 1, rows: 1, cost: Infinity };
  const maxRows = Math.floor(height / cell.height);
  for (let cols = 1; cols <= Math.floor(width / cell.width); cols++) {
    const rows = Math.ceil(wanted / cols);
    if (rows > maxRows) continue;
    const shape = Math.abs(Math.log(width / cols / ((height / rows) * 1.1)));
    const cost = shape + (cols * rows - wanted) / wanted;
    if (cost < best.cost) best = { cols, rows, cost };
  }
  return { width, height, cols: best.cols, rows: best.rows };
}

function placeNodes(
  keys: readonly string[],
  cell: Size,
  cols: number,
  rows: number,
  { labelWidth, sizes }: Scale,
): MapNode[] {
  const taken = new Set<number>();
  // In a fixed order, so who comes first in the response changes nothing.
  const ordered = keys.toSorted();
  return ordered.map((key) => {
    const random = randomFrom(key);
    let slot = Math.floor(random() * cols * rows);
    while (taken.has(slot)) slot = (slot + 1) % (cols * rows);
    taken.add(slot);
    const col = slot % cols;
    const row = Math.floor(slot / cols);

    const size = pick(sizes, random());
    const box = { width: labelWidth + GAP, height: size + LABEL_HEIGHT + GAP };
    // Anywhere in the cell, a little towards its middle. Every other row is shifted by half a
    // cell, so columns don't line up.
    const within = (space: number) => space / 2 + (random() - 0.5) * space * 0.85;
    const x = (col + (row % 2) / 2) * cell.width + box.width / 2 + within(cell.width - box.width);
    const y = row * cell.height + (GAP + size) / 2 + within(cell.height - box.height);
    // Whole pixels, so a map at rest shows names sharply.
    return {
      key,
      x: Math.round(x) % (cols * cell.width),
      y: Math.round(y),
      size,
      tone: random() < 0.5 ? 'blue' : 'pink',
    };
  });
}

/** Whether a point is on (or within `margin` of) a member's photo and name. */
function inBox(point: Point, node: MapNode, area: Size, labelWidth: number, margin: number) {
  const { dx, dy } = delta(node, point, area);
  return (
    Math.abs(dx) < labelWidth / 2 + margin &&
    dy > -node.size / 2 - margin &&
    dy < node.size / 2 + LABEL_HEIGHT + margin
  );
}

/**
 * Simple lines between members who happen to stand near each other: the shortest first, joining
 * everyone into one network, then a second line for whoever has only one. No line crosses another
 * or passes over anybody's photo or name.
 */
function connect(nodes: readonly MapNode[], area: Size, labelWidth: number) {
  const edges: MapEdge[] = [];
  const neighbours: number[][] = nodes.map(() => []);
  /** Which joined group each node belongs to. */
  const group = nodes.map((_, i) => i);
  // Far enough to reach the next few cells, however sparse the map is.
  const reach = Math.sqrt((area.width * area.height) / Math.max(nodes.length, 1)) * 2.2;

  const pairs: { a: number; b: number; away: number }[] = [];
  nodes.forEach((node, a) => {
    for (let b = a + 1; b < nodes.length; b++) {
      const other = nodes[b];
      if (!other) continue;
      const away = distance(node, other, area);
      if (away < reach) pairs.push({ a, b, away });
    }
  });
  pairs.sort((one, two) => one.away - two.away);

  const join = (a: number, b: number): boolean => {
    const [first, second] = [nodes[a], nodes[b]];
    if (!first || !second) return false;
    const swap = first.tone === 'pink' && second.tone === 'blue';
    const [start, end] = swap ? [second, first] : [first, second];
    const line = { x: start.x, y: start.y, ...delta(start, end, area) };
    const blocked =
      nodes.some((node, i) => i !== a && i !== b && crossesBox(line, node, area, labelWidth)) ||
      edges.some((edge) => cross(line, edge, area));
    if (blocked) return false;
    edges.push({ from: swap ? b : a, to: swap ? a : b, ...line });
    neighbours[a]?.push(b);
    neighbours[b]?.push(a);
    return true;
  };

  for (const { a, b } of pairs) {
    const [mine, theirs] = [group[a], group[b]];
    if (mine === theirs || mine === undefined || !join(a, b)) continue;
    group.forEach((of, i) => {
      if (of === theirs) group[i] = mine;
    });
  }
  for (const { a, b } of pairs) {
    const [mine, theirs] = [neighbours[a] ?? [], neighbours[b] ?? []];
    if (!mine.includes(b) && Math.min(mine.length, theirs.length) < 2) join(a, b);
  }
  return { edges, neighbours };
}

type Line = Point & { dx: number; dy: number };

/** Whether two lines cross somewhere between their ends (sharing an end is not crossing). */
function cross(one: Line, two: Line, area: Size): boolean {
  // The copy of the second line whose middle is nearest the first's.
  const offsetX = nearestCopy(two.x + two.dx / 2 - one.x - one.dx / 2, 0, area.width);
  const offsetY = nearestCopy(two.y + two.dy / 2 - one.y - one.dy / 2, 0, area.height);
  const x = offsetX + one.dx / 2 - two.dx / 2;
  const y = offsetY + one.dy / 2 - two.dy / 2;
  const turn = one.dx * two.dy - one.dy * two.dx;
  if (Math.abs(turn) < 1e-9) return false;
  const alongOne = (x * two.dy - y * two.dx) / turn;
  const alongTwo = (x * one.dy - y * one.dx) / turn;
  const between = (at: number) => at > 0.001 && at < 0.999;
  return between(alongOne) && between(alongTwo);
}

/** Whether a line passes over a member's photo or name, checked every few pixels. */
function crossesBox(line: Line, node: MapNode, area: Size, labelWidth: number): boolean {
  const length = Math.hypot(line.dx, line.dy);
  const middle = { x: line.x + line.dx / 2, y: line.y + line.dy / 2 };
  if (distance(middle, node, area) > length / 2 + labelWidth) return false; // nowhere near
  const steps = Math.ceil(length / 12);
  for (let i = 1; i < steps; i++) {
    const at = i / steps;
    const point = { x: line.x + line.dx * at, y: line.y + line.dy * at };
    if (inBox(point, node, area, labelWidth, 2)) return true;
  }
  return false;
}

/** The start: over a member, or halfway along a line between two, whichever shows the most. */
function findHome(
  nodes: readonly MapNode[],
  edges: readonly MapEdge[],
  area: Size,
  view: Size,
  labelWidth: number,
): Point {
  const middles = edges.map(({ x, y, dx, dy }) => ({ x: x + dx / 2, y: y + dy / 2 }));
  let best = { x: area.width / 2, y: area.height / 2 };
  let most = -Infinity;
  const candidates = [...nodes, ...middles];
  // On a full map every start shows about as many people; a sample is enough.
  const step = Math.ceil(candidates.length / 80);
  for (const node of candidates.filter((_, i) => i % step === 0)) {
    // The name hangs below the photo, so the pair is centred a little lower.
    const centre = { x: node.x, y: node.y + LABEL_HEIGHT / 2 };
    let score = 0;
    for (const other of nodes) {
      const { dx, dy } = delta(centre, other, area);
      const inside =
        Math.abs(dx) < (view.width - labelWidth) / 2 &&
        dy > -(view.height - other.size) / 2 &&
        dy < (view.height - other.size) / 2 - LABEL_HEIGHT;
      // Among equals, the one with everybody closest to the middle.
      if (inside) score += 1 - Math.hypot(dx / view.width, dy / view.height) / nodes.length;
    }
    if (score > most) {
      most = score;
      best = centre;
    }
  }
  return best;
}

function delta(from: Point, to: Point, area: Size) {
  return {
    dx: nearestCopy(to.x - from.x, 0, area.width),
    dy: nearestCopy(to.y - from.y, 0, area.height),
  };
}

function distance(a: Point, b: Point, area: Size): number {
  return Math.hypot(nearestCopy(b.x - a.x, 0, area.width), nearestCopy(b.y - a.y, 0, area.height));
}

function pick(values: readonly number[], at: number): number {
  return values[Math.floor(at * values.length)] ?? 0;
}

/** Numbers from 0 to 1 that are always the same for the same text (mulberry32). */
function randomFrom(text: string): () => number {
  let state = hashString(text);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}
