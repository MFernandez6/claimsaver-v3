export type MapPoint = [number, number];
export type Direction = "left" | "right" | "up" | "down";
export const ELEVATOR: MapPoint = [10.33, 5];

export function hallwayPath(from: MapPoint, to: MapPoint): MapPoint[] {
  const points: MapPoint[] = [from, [from[0], 5], [to[0], 5], to];
  return points.filter(([x, y], i) => i === 0 || x !== points[i - 1][0] || y !== points[i - 1][1]);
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
