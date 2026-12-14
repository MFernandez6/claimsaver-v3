import type { FloorId } from "./offices";

export type MapPoint = [number, number];
export type RoomBounds = [number, number, number, number];
export type Direction = "left" | "right" | "up" | "down";
export type AvatarHitArea<T> = { id: T; left: number; top: number; right: number; bottom: number };
export const ELEVATOR: MapPoint = [10.33, 5];

const STANDARD_ROOMS: RoomBounds[] = [
  [0.35, 0.35, 3.32, 4.24], [3.48, 0.35, 6.52, 4.24], [6.68, 0.35, 9.65, 4.24],
  [0.35, 5.76, 3.32, 9.65], [3.48, 5.76, 6.52, 9.65], [6.68, 5.76, 9.65, 9.65],
];
const WEBSITE_ROOMS: RoomBounds[] = [
  ...STANDARD_ROOMS.slice(0, 3),
  [0.35, 5.76, 2.55, 9.65], [2.72, 5.76, 4.92, 9.65],
  [5.08, 5.76, 7.28, 9.65], [7.45, 5.76, 9.65, 9.65],
];
const FLOOR_LAYOUTS: Record<FloorId, number[]> = {
  executive: [3, 0, 1, 4, 2, 5],
  technology: [0, 2, 3, 5],
  customer: [0, 2, 3, 5],
  website: [0, 1, 2, 3, 4, 5, 6],
};

export function floorPlan(floor: FloorId) {
  const slots = floor === "website" ? WEBSITE_ROOMS : STANDARD_ROOMS;
  return { slots, offices: FLOOR_LAYOUTS[floor].map((index) => slots[index]) };
}

/** Reposition the rug, door, and avatar to fit narrower rooms on Floor 1. */
export function roomX([x, , x1]: RoomBounds, offset: number) {
  return x + offset * Math.min(1, (x1 - x) / 2.97);
}

export function roomPosition(bounds: RoomBounds): MapPoint {
  const [, y] = bounds;
  return [roomX(bounds, 1.92), y + (y < 5 ? 2.98 : 1.63)];
}

export function doorstep(bounds: RoomBounds): MapPoint {
  return [roomX(bounds, 1.42), bounds[1] < 5 ? 4.12 : 5.94];
}

/** Stand next to the avatar, aligned with the door so the hallway path enters the room cleanly. */
export function visitPosition(bounds: RoomBounds): MapPoint {
  const [doorX] = doorstep(bounds);
  const [, avatarY] = roomPosition(bounds);
  return [doorX, avatarY + 0.38];
}

export function hallwayPath(from: MapPoint, to: MapPoint): MapPoint[] {
  const points: MapPoint[] = [from, [from[0], 5], [to[0], 5], to];
  return points.filter(([x, y], i) => i === 0 || x !== points[i - 1][0] || y !== points[i - 1][1]);
}

/** Recover the current map position along the same offsets used by the walking animation. */
export function pointAlongRoute(frames: { at: MapPoint; offset: number }[], progress: number): MapPoint {
  const end = frames.findIndex((frame) => frame.offset >= progress);
  if (end === -1) return frames[frames.length - 1].at;
  if (end === 0) return frames[0].at;
  const { at: [x, y], offset: start } = frames[end - 1];
  const { at: [nextX, nextY], offset: finish } = frames[end];
  const part = (progress - start) / (finish - start);
  return [x + (nextX - x) * part, y + (nextY - y) * part];
}

/** Large touch targets can overlap on phones. Resolve shared pixels by the nearest avatar center. */
export function nearestAvatarHit<T>(areas: readonly AvatarHitArea<T>[], [x, y]: MapPoint): T | undefined {
  let best: { id: T; distance: number } | undefined;
  for (const { id, left, top, right, bottom } of areas) {
    if (x < left || x > right || y < top || y > bottom) continue;
    const distance = (x - (left + right) / 2) ** 2 + (y - (top + bottom) / 2) ** 2;
    if (!best || distance < best.distance) best = { id, distance };
  }
  return best?.id;
}

/** Pick the nearest room in the pressed screen direction, favoring a straight move. */
export function directionalNeighbor<T>(rooms: { id: T; at: MapPoint }[], current: T, direction: Direction): T | undefined {
  const origin = rooms.find((room) => room.id === current)?.at;
  if (!origin) return;
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "left" || direction === "up" ? -1 : 1;
  let best: { id: T; score: number } | undefined;
  for (const { id, at } of rooms) {
    const dx = at[0] - origin[0];
    const dy = at[1] - origin[1];
    const forward = (horizontal ? dx : dy) * sign;
    if (forward < 8) continue;
    const sideways = Math.abs(horizontal ? dy : dx);
    const score = Math.hypot(forward, sideways) + sideways * 0.8;
    if (!best || score < best.score) best = { id, score };
  }
  return best?.id;
}
