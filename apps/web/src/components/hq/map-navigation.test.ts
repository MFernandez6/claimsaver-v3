import assert from "node:assert/strict";
import test from "node:test";
import { directionalNeighbor, ELEVATOR, hallwayPath, type MapPoint } from "./map-navigation";

test("the avatar crosses the hallway between offices and does not repeat elevator waypoints", () => {
  assert.deepEqual(hallwayPath([2, 4], [8, 6]), [[2, 4], [2, 5], [8, 5], [8, 6]]);
  assert.deepEqual(hallwayPath(ELEVATOR, [3, 5]), [ELEVATOR, [3, 5]]);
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
