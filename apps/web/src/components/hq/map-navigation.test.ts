import assert from "node:assert/strict";
import test from "node:test";
import { directionalNeighbor, doorstep, ELEVATOR, floorPlan, hallwayPath, nearestAvatarHit, pointAlongRoute, roomPosition, visitPosition, type MapPoint } from "./map-navigation";
import { FLOORS, OFFICES } from "./offices";

test("every office fits a distinct slot with its avatar and doorstep inside the room", () => {
  for (const { id } of FLOORS) {
    const plan = floorPlan(id);
    assert.equal(plan.offices.length, OFFICES.filter((office) => office.floor === id).length);
    assert.equal(new Set(plan.offices).size, plan.offices.length);
    for (const bounds of plan.offices) {
      assert.ok(plan.slots.includes(bounds));
      const [x0, y0, x1, y1] = bounds;
      for (const [x, y] of [roomPosition(bounds), doorstep(bounds), visitPosition(bounds)]) {
        assert.ok(x > x0 && x < x1 && y > y0 && y < y1);
      }
      assert.equal(visitPosition(bounds)[0], doorstep(bounds)[0]);
    }
  }
});

test("the avatar crosses the hallway between offices and does not repeat elevator waypoints", () => {
  assert.deepEqual(hallwayPath([2, 4], [8, 6]), [[2, 4], [2, 5], [8, 5], [8, 6]]);
  assert.deepEqual(hallwayPath(ELEVATOR, [3, 5]), [ELEVATOR, [3, 5]]);
});

test("redirecting a walk resumes from the avatar’s visible position", () => {
  const frames: { at: MapPoint; offset: number }[] = [
    { at: [2, 4], offset: 0 },
    { at: [2, 5], offset: 0.125 },
    { at: [8, 5], offset: 0.875 },
    { at: [8, 6], offset: 1 },
  ];
  assert.deepEqual(pointAlongRoute(frames, 0), [2, 4]);
  assert.deepEqual(pointAlongRoute(frames, 0.5), [5, 5]);
  assert.deepEqual(pointAlongRoute(frames, 1), [8, 6]);
  assert.deepEqual(hallwayPath(pointAlongRoute(frames, 0.5), [4, 4]), [[5, 5], [4, 5], [4, 4]]);
});

test("overlapping touch targets resolve to the nearest avatar on either side", () => {
  const targets = [
    { id: "left", left: 0, right: 44, top: 0, bottom: 44 },
    { id: "right", left: 30, right: 74, top: 0, bottom: 44 },
  ];
  assert.equal(nearestAvatarHit(targets, [34, 22]), "left");
  assert.equal(nearestAvatarHit(targets, [42, 22]), "right");
  assert.equal(nearestAvatarHit([...targets].reverse(), [34, 22]), "left");
  assert.equal(nearestAvatarHit(targets, [37, 45]), undefined);
});

test("arrow keys choose a nearby office in screen space without wrapping at the edge", () => {
  const rooms: { id: string; at: MapPoint }[] = [
    { id: "ceo", at: [100, 100] },
    { id: "finance", at: [180, 110] },
    { id: "ops", at: [140, 180] },
    { id: "chair", at: [20, 140] },
  ];
  assert.equal(directionalNeighbor(rooms, "ceo", "right"), "finance");
  assert.equal(directionalNeighbor(rooms, "ceo", "left"), "chair");
  assert.equal(directionalNeighbor(rooms, "finance", "left"), "ceo");
  assert.equal(directionalNeighbor(rooms, "ceo", "up"), undefined);
  assert.equal(directionalNeighbor(rooms, "finance", "down"), "ops");
});
