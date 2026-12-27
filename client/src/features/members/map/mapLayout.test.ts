import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';

import {
  buildMemberMap,
  LABEL_HEIGHT,
  nearestCopy,
  type MemberMapLayout,
  type Size,
} from './mapLayout.ts';

/** Keys like the API's: 22 random-looking characters. */
const keysFor = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    createHash('sha256').update(`member ${i}`).digest('base64url').slice(0, 22),
  );

const COUNTS = [0, 1, 2, 3, 9, 50, 500];
/** Phones to desktops, on each checked width (and a very large screen). */
const VIEWS: Size[] = [
  { width: 320, height: 360 },
  { width: 320, height: 500 },
  { width: 390, height: 760 },
  { width: 768, height: 520 },
  { width: 1024, height: 460 },
  { width: 1366, height: 480 },
  { width: 1536, height: 650 },
  { width: 1920, height: 1000 },
  { width: 3840, height: 2000 },
];
const each = (check: (map: MemberMapLayout, view: Size, count: number) => void) => {
  for (const view of VIEWS)
    for (const count of COUNTS) check(buildMemberMap(keysFor(count), view), view, count);
};

describe('buildMemberMap', () => {
  it('puts everyone on the map once', () => {
    each((map, _view, count) => {
      assert.deepEqual(map.nodes.map((n) => n.key).sort(), keysFor(count).sort());
      for (const { x, y } of map.nodes) {
        assert.ok(x >= 0 && x < map.width && y >= 0 && y < map.height);
      }
    });
  });

  it('repeats only beyond the screen, so nobody is on it twice', () => {
    each((map, view) => {
      const tallest = Math.max(0, ...map.nodes.map((n) => n.size)) + LABEL_HEIGHT;
      assert.ok(map.width >= view.width + map.labelWidth);
      assert.ok(map.height >= view.height + tallest);
    });
  });

  it('never lets a photo or name touch another, across the edges too', () => {
    each((map, view, count) => {
      map.nodes.forEach((a, i) => {
        for (const b of map.nodes.slice(i + 1)) {
          const dx = Math.abs(nearestCopy(b.x - a.x, 0, map.width));
          const dy = nearestCopy(b.y - a.y, 0, map.height);
          const [upper, lower] = dy >= 0 ? [a, b] : [b, a];
          const below = Math.abs(dy) - upper.size / 2 - LABEL_HEIGHT - lower.size / 2;
          assert.ok(
            dx >= map.labelWidth || below >= 0,
            `${count} members at ${view.width}x${view.height}`,
          );
        }
      });
    });
  });

  it('joins every line to its two ends', () => {
    each((map) => {
      for (const { from, to, x, y, dx, dy } of map.edges) {
        const [start, end] = [map.nodes[from], map.nodes[to]];
        assert.ok(start && end);
        assert.deepEqual([x, y], [start.x, start.y]);
        assert.ok(Math.abs(nearestCopy(x + dx - end.x, 0, map.width)) < 0.001);
        assert.ok(Math.abs(nearestCopy(y + dy - end.y, 0, map.height)) < 0.001);
      }
    });
  });

  it('joins everyone, once there is anyone to join', () => {
    each((map, view, count) => {
      if (count < 2) return;
      const alone = map.neighbours.filter((others) => others.length === 0);
      assert.equal(alone.length, 0, `${count} at ${view.width}x${view.height}`);
    });
  });

  it('is the same on every visit, in whatever order people arrive', () => {
    const view = { width: 1366, height: 480 };
    const keys = keysFor(50);
    assert.deepEqual(buildMemberMap(keys.toReversed(), view), buildMemberMap(keys, view));
  });

  it('starts with members in view', () => {
    each((map, view, count) => {
      const inView = map.nodes.filter(
        (n) =>
          Math.abs(nearestCopy(n.x - map.home.x, 0, map.width)) < view.width / 2 &&
          Math.abs(nearestCopy(n.y - map.home.y, 0, map.height)) < view.height / 2,
      );
      assert.ok(inView.length >= Math.min(count, 2), `${count} at ${view.width}x${view.height}`);
    });
  });
});
