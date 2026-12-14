"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Layers3, Maximize, Minimize, Minus, Plus, RotateCcw, Route, X } from "lucide-react";
import { FLOORS, PERSON_BY_ID, type FloorId, type Furniture, type Office, type OfficeId, type Person, type PersonId } from "./offices";
import { directionalNeighbor, ELEVATOR, floorPlan, hallwayPath, nearestAvatarHit, pointAlongRoute, roomPosition, roomX, visitPosition, type Direction, type MapPoint, type RoomBounds as Bounds } from "./map-navigation";
import { metricsForDesk } from "./live-brief-data";
import type { LiveBriefSnapshot } from "./live-brief-session";
import { useMapFullscreen } from "./use-map-fullscreen";
import styles from "./hq.module.css";

type Point = [number, number, number?];

const WIDTH = 1000;
const HEIGHT = 542;

function project(x: number, y: number, z = 0): [number, number] {
  return [500 + (x - y) * 44, 66 + (x + y) * 21 - z * 43];
}

function polygon(points: Point[]) {
  return points.map((point) => project(...point).join(",")).join(" ");
}

function Plane({ b: [x, y, x1, y1], fill, stroke = "none", z = 0 }: { b: Bounds; fill: string; stroke?: string; z?: number }) {
  return <polygon points={polygon([[x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z]])} fill={fill} stroke={stroke} />;
}

function Box({ x, y, w, d, h, z = 0, top, front, side }: {
  x: number; y: number; w: number; d: number; h: number; z?: number; top: string; front: string; side: string;
}) {
  const a = z + h;
  return (
    <g>
      <polygon points={polygon([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, a], [x, y + d, a]])} fill={front} />
      <polygon points={polygon([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, a], [x + w, y, a]])} fill={side} />
      <Plane b={[x, y, x + w, y + d]} fill={top} z={a} />
    </g>
  );
}

function Plant({ x, y, small = false }: { x: number; y: number; small?: boolean }) {
  const [px, py] = project(x, y, small ? 0.14 : 0.22);
  return (
    <g transform={`translate(${px} ${py}) scale(${small ? 0.72 : 1.05})`}>
      <ellipse cx="1" cy="14" rx="14" ry="5" fill="#05030a88" />
      <path d="M0 12 C2 4 1 -6 0 -16" fill="none" stroke="#3a2418" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M0 12 C1.2 4 0.4 -6 -0.4 -16" fill="none" stroke="#6b4630" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M0-12 Q-16-8-18 2 Q-8-6 0-10" fill="#0f6b52" />
      <path d="M0-13 Q16-16 20-2 Q8-10 0-11" fill="#12866a" />
      <path d="M0-15 Q-8-24-2-28 Q-2-20 0-14" fill="#14b8a6" />
      <path d="M0-14 Q10-26 6-30 Q4-20 1-14" fill="#2dd4bf" />
      <path d="M-1-13 Q-14-22-16-14" fill="none" stroke="#ff4d8d" strokeWidth="0.8" opacity="0.7" />
    </g>
  );
}

function Desk({ x, y, color, wide = false }: { x: number; y: number; color: string; wide?: boolean }) {
  const w = wide ? 1.65 : 1.25;
  return (
    <g>
      <Box x={x} y={y + 0.13} w={0.12} d={0.52} h={0.38} top="#2a2e38" front="#151820" side="#0c0e14" />
      <Box x={x + w - 0.14} y={y + 0.13} w={0.12} d={0.52} h={0.38} top="#2a2e38" front="#151820" side="#0c0e14" />
      <Box x={x} y={y} w={w} d={0.74} h={0.09} z={0.38} top="#1a1d26" front="#0e1016" side="#08090d" />
      <Box x={x + 0.25} y={y + 0.18} w={0.43} d={0.19} h={0.04} z={0.47} top="#10141c" front="#07080c" side="#05060a" />
      <Box x={x + 0.19} y={y + 0.08} w={0.56} d={0.09} h={0.34} z={0.49} top={color} front="#12151c" side="#0a0c12" />
      <Plane b={[x + 0.25, y + 0.48, x + 0.69, y + 0.62]} fill={color} z={0.475} />
      {wide && <Box x={x + 1.12} y={y + 0.23} w={0.28} d={0.26} h={0.04} z={0.47} top="#242833" front="#12141c" side="#0c0e14" />}
      <Box x={x + 0.59} y={y + 0.98} w={0.37} d={0.37} h={0.29} top="#1c2028" front="#10131a" side="#080a10" />
    </g>
  );
}

function Cabinet({ x, y, color, tall = false }: { x: number; y: number; color: string; tall?: boolean }) {
  const h = tall ? 1.12 : 0.61;
  const w = tall ? 0.55 : 0.85;
  const drawers = tall ? [0.24, 0.45, 0.66, 0.87] : [0.21, 0.43];
  return (
    <g>
      <Box x={x} y={y} w={w} d={0.51} h={h} top={tall ? "#1e3a4c" : "#2a241c"} front={tall ? "#102433" : "#16130f"} side={tall ? "#0b1824" : "#0e0c0a"} />
      {drawers.map((z) => (
        <g key={z}>
          <line x1={project(x + 0.07, y + 0.513, z)[0]} y1={project(x + 0.07, y + 0.513, z)[1]} x2={project(x + w - 0.07, y + 0.513, z)[0]} y2={project(x + w - 0.07, y + 0.513, z)[1]} stroke={tall ? "#7086a4" : "#4e6568"} strokeWidth="1.4" />
          <circle cx={project(x + w - 0.13, y + 0.515, z + 0.08)[0]} cy={project(x + w - 0.13, y + 0.515, z + 0.08)[1]} r="1.5" fill={color} />
        </g>
      ))}
    </g>
  );
}

function OfficeFurniture({ kind, x, y, color }: { kind: Furniture; x: number; y: number; color: string }) {
  if (kind === "meeting" || kind === "clinic") {
    return (
      <>
        <Box x={x + 0.17} y={y + 0.15} w={0.42} d={0.42} h={0.33} top="#1c2028" front="#10131a" side="#080a10" />
        <Box x={x + 1.08} y={y + 0.2} w={0.42} d={0.42} h={0.33} top="#1c2028" front="#10131a" side="#080a10" />
        <Box x={x + 0.69} y={y + 0.4} w={0.29} d={0.46} h={0.48} top={color} front="#141820" side="#0c1016" />
        <Box x={x + 0.22} y={y + 0.45} w={1.16} d={0.75} h={0.12} z={0.43} top={kind === "clinic" ? "#1a2428" : "#241820"} front="#100c12" side="#0a080c" />
        <Plane b={[x + 0.54, y + 0.62, x + 0.94, y + 0.99]} fill={color} z={0.56} />
        <Box x={x + 0.06} y={y + 1.3} w={0.43} d={0.42} h={0.33} top="#1c2028" front="#10131a" side="#080a10" />
        <Plant x={x + 1.75} y={y + 0.59} />
      </>
    );
  }
  if (kind === "servers") {
    return (
      <>
        <Cabinet x={x} y={y} color="#83f4c2" tall />
        <Cabinet x={x + 0.65} y={y} color={color} tall />
        <Cabinet x={x + 1.3} y={y} color="#83f4c2" tall />
        <Desk x={x + 0.15} y={y + 0.88} color={color} />
      </>
    );
  }
  return (
    <>
      {kind === "archive" ? <Cabinet x={x + 1.22} y={y} color={color} /> : <Plant x={x + 1.95} y={y + 0.4} />}
      <Desk x={x} y={kind === "archive" ? y + 0.47 : y + 0.12} color={color} wide={kind === "workbench"} />
      {kind === "support" && <Cabinet x={x + 0.02} y={y + 1.65} color={color} />}
    </>
  );
}

export function AvatarArt({ skin, hair, color, variant, portrait = false }: {
  skin: string; hair: string; color: string; variant: number; portrait?: boolean;
}) {
  const hairShapes = [
    "M11.2 10.2Q10.6 5.2 16 4.6Q21.4 5.2 20.8 10.4L19.4 8.2Q16 7.2 12.6 8.4Z",
    "M11 11Q10.8 4.2 16 3.6Q21.6 4.2 21.2 11.2L19.6 7.4Q16 6.2 12.2 8Z",
    "M11.2 9.4Q10.4 4.4 16 3.6Q21.6 4.4 20.8 10.2V17.6Q18 15.6 16 17.8Q13.4 15.6 11.2 17.6Z",
    "M12.2 10.4Q11.4 6.2 16 5.2Q20.6 6.2 19.8 10.4Q22.6 3.4 16 1.8Q9.4 3.4 12.2 10.4Z",
    "M10.4 11.2Q8.4 6.4 13 5.2Q12.2 2.2 16 3.2Q19.8 2.2 19 6.2Q23.4 7.2 20.8 12.2Q16 8.4 11.2 12.2Z",
    "M11.6 10.4Q11.2 6.2 16 5.4Q20.8 6.2 20.4 10.6L19 8.6Q16 8 13 8.6Z",
  ];
  const shades = variant === 1 || variant === 4 || variant === 5;
  return (
    <>
      {!portrait && (
        <>
          <path d="M12.2 31H15.8L15.4 44.6H12.4Z" fill="#16141c" />
          <path d="M16.2 31H19.8L19.6 44.6H16.4Z" fill="#0e0c12" />
          <path d="M11.4 43.6H16.4L17.2 47.4H10.8Z" fill="#0a090d" />
          <path d="M16 43.6H20.8L21.4 47.4H15.4Z" fill="#0a090d" />
          <path d="M11.2 46.2H17" stroke="#f8fafc" strokeWidth="0.7" />
          <path d="M16 46.2H21.2" stroke="#22d3ee" strokeWidth="0.65" />
        </>
      )}
      <path d="M9.6 20.6Q16 23.4 22.4 20.6L23.8 32.8Q16 35.6 8.2 32.8Z" fill="#12141c" />
      <path d="M14.4 21.2L16 31.4L17.6 21.2Z" fill={color} />
      <path d="M9.8 21.2L12.6 24.2L10.4 31.6" fill="#ffffff18" />
      <path d="M22.2 21.2L19.4 24.2L21.6 31.6" fill="#00000028" />
      <path d="M14.3 18.2H17.7V22.2H14.3Z" fill={skin} />
      <path d="M11.2 8.2Q11 4.4 16 4.2Q21 4.4 20.8 8.6V14.6Q20.8 18.8 16 19.2Q11.2 18.8 11.2 14.6Z" fill={skin} />
      <path d={hairShapes[variant % hairShapes.length]} fill={hair} />
      {shades ? (
        <path d="M11.4 12.4H20.6" stroke="#07080c" strokeWidth="2.15" strokeLinecap="round" />
      ) : (
        <path d="M13 13.2V14.1M19 13.2V14.1" stroke="#1c1420" strokeWidth="1.15" strokeLinecap="round" />
      )}
      <path d="M14.6 16.6Q16 17.5 17.4 16.6" fill="none" stroke="#6b4050" strokeWidth="0.7" strokeLinecap="round" />
      {variant === 5 && <path d="M13.2 21.4Q16 24.2 18.8 21.4" fill="none" stroke="#f5c451" strokeWidth="0.75" />}
      {variant === 3 && <circle cx="20.6" cy="15.4" r="0.9" fill="#f5c451" />}
    </>
  );
}

function offsetBounds([x, y, x1, y1]: Bounds, n: number): Bounds {
  return [x + n, y + n, x1 - n, y1 - n];
}

function WalkingChairman({ at: [x, y], office, onArrival }: {
  at: MapPoint;
  office: OfficeId;
  onArrival: (office: OfficeId | null) => void;
}) {
  const avatar = useRef<SVGGElement>(null);
  const last = useRef<MapPoint>(ELEVATOR);
  const [px, py] = project(x, y);
  const chair = PERSON_BY_ID.chair;
  const translate = ([tx, ty]: MapPoint) => `translate(${tx}px, ${ty}px)`;

  useLayoutEffect(() => {
    const points = last.current[0] === x && last.current[1] === y ? [[x, y] as MapPoint] : hallwayPath(last.current, [x, y]);
    if (points.length < 2 || !avatar.current?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      last.current = [x, y];
      onArrival(office);
      return;
    }
    let distance = 0;
    const projected = points.map((point) => project(...point));
    const frames = projected.map((point, index) => {
      if (index) distance += Math.hypot(point[0] - projected[index - 1][0], point[1] - projected[index - 1][1]);
      return { at: points[index], transform: translate(point), distance };
    }).map((frame, _, all) => ({ ...frame, offset: frame.distance / all[all.length - 1].distance }));
    onArrival(null);
    const animation = avatar.current.animate(
      frames.map(({ transform, offset }) => ({ transform, offset })),
      { duration: Math.min(1150, Math.max(300, distance * 3)), easing: "ease-in-out" },
    );
    animation.onfinish = () => {
      last.current = [x, y];
      onArrival(office);
    };
    return () => {
      const progress = animation.effect?.getComputedTiming().progress;
      if (animation.playState === "finished") last.current = [x, y];
      else if (progress != null) last.current = pointAlongRoute(frames, progress);
      animation.onfinish = null;
      animation.cancel();
    };
  }, [x, y, office, onArrival]);

  return (
    <g ref={avatar} style={{ transform: translate([px, py]), pointerEvents: "none" }} data-hq-player>
      <ellipse rx="20" ry="7" fill="none" stroke="#22d3ee" strokeWidth="1.6" />
      <ellipse rx="11" ry="4" fill="#22d3ee33" />
      <g transform="translate(-16 -46)">
        <AvatarArt skin={chair.skin} hair={chair.hair} color="#22d3ee" variant={chair.variant} />
      </g>
      <rect x="-16" y="8" width="32" height="13" rx="2" fill="#0c0a10" stroke="#22d3ee" />
      <text x="0" y="17.5" fill="#f8fafc" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="0.8">YOU</text>
    </g>
  );
}

function wallPanels(x: number, y: number, color: string) {
  return [0, 0.59, 1.18].map((n) => (
    <g key={n}>
      <polygon points={polygon([[x + n, y, 0.37], [x + n + 0.51, y, 0.37], [x + n + 0.51, y, 0.94], [x + n, y, 0.94]])} fill={color} opacity="0.29" stroke={color} strokeWidth="1.15" />
      <polygon points={polygon([[x + n + 0.05, y, 0.48], [x + n + 0.1, y, 0.45], [x + n + 0.37, y, 0.91], [x + n + 0.32, y, 0.91]])} fill="#ffffff29" />
    </g>
  ));
}

type MapRoom = { office: Office; bounds: Bounds };

function FloorArt({ rooms, slots, selected, routes, markerId, floor, onArrival }: {
  rooms: MapRoom[]; slots: Bounds[]; selected: Person; routes: boolean; markerId: string; floor: FloorId;
  onArrival: (office: OfficeId | null) => void;
}) {
  const activeRoom = rooms.find(({ office }) => office.id === selected.officeId);
  const officeManager = activeRoom && PERSON_BY_ID[activeRoom.office.id].reportsTo;
  const destination = officeManager && rooms.find(({ office }) => office.id === PERSON_BY_ID[officeManager].officeId);
  let route: Point[] | null = null;
  if (routes && activeRoom && officeManager) {
    const from = roomPosition(activeRoom.bounds);
    route = hallwayPath(from, destination ? roomPosition(destination.bounds) : ELEVATOR);
  }

  const pieces: { depth: number; art: ReactNode }[] = [];
  rooms.forEach(({ office, bounds }) => {
    const [x, y, x1, y1] = bounds;
    const [px, py] = project(...roomPosition(bounds));
    const active = office.id === selected.officeId;
    const character = active ? selected : PERSON_BY_ID[office.id];
    const north = y < 5;
    const fixtureX = x + (x1 - x < 2.5 ? 0.12 : 0.26);
    const fixtureY = north ? y + 0.57 : y + 2.08;
    pieces.push({
      depth: fixtureX + 0.68 + fixtureY + 0.6,
      art: <OfficeFurniture kind={office.fixture} x={fixtureX} y={fixtureY} color={office.color} />,
    });
    pieces.push({
      depth: x + y1 + 0.38,
      art: <Plant x={x + 0.34} y={y1 - 0.26} small />,
    });
    if (!north) {
      pieces.push({
        depth: x1 + y + 0.4,
        art: <Plant x={x1 - 0.36} y={y + 0.4} small />,
      });
    }
    pieces.push({
      depth: roomPosition(bounds)[0] + roomPosition(bounds)[1] + 0.15,
      art: (
        <g transform={`translate(${px} ${py})`}>
          <ellipse rx={active ? 25 : 18} ry={active ? 10 : 7} fill={office.color} opacity={active ? "0.3" : "0.15"} />
          <ellipse rx="13" ry="5" fill="#10182b8c" />
          {active && <ellipse rx="22" ry="8" fill="none" stroke="#ff4d8d" strokeWidth="1.2" />}
          {office.id !== "chair" && <g transform="translate(-16 -46)">
            <AvatarArt skin={character.skin} hair={character.hair} color={office.color} variant={character.variant} />
          </g>}
        </g>
      ),
    });
  });

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" className={styles.floorArt}>
      <defs>
        <marker id={markerId} markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0 0L6 3L0 6Z" fill="#99f6e4" />
        </marker>
      </defs>
      <ellipse cx="500" cy="440" rx="363" ry="76" fill="#05030a" opacity=".72" />
      <Plane b={[-0.45, -0.45, 10.45, 10.45]} fill="#120c18" stroke="#3a2044" z={-0.64} />
      <Box x={-0.08} y={-0.08} w={10.16} d={10.16} h={0.56} z={-0.61} top="#241430" front="#120814" side="#1a0c20" />
      <Plane b={[0, 0, 10, 10]} fill="#16101e" stroke="#ff4d8d" />
      <Plane b={[0.18, 4.34, 9.8, 5.66]} fill="#1c1024" stroke="#ff4d8d" />
      <Plane b={[0.22, 4.87, 9.78, 5.13]} fill="#100814" />
      {[0.7, 2.45, 4.03, 5.97, 7.55, 9.3].map((x, index) => (
        <Plane key={x} b={[x - 0.05, 4.92, x + 0.05, 5.08]} fill={index % 2 ? "#22d3ee" : "#ff4d8d"} />
      ))}
      {slots.filter((bounds) => !rooms.some((room) => room.bounds === bounds)).map(([x, y, x1, y1]) => (
        <g key={`${x}-${y}`}>
          <Plane b={[x, y, x1, y1]} fill="#14101c" stroke="#4a3058" />
          <Plane b={[x + 0.45, y + 0.5, x1 - 0.45, y1 - 0.5]} fill="#1c1428" stroke="#ff4d8d55" />
          <Desk x={x + 0.55} y={y + 0.72} color="#5d8f96" />
          <Plant x={x + 2.45} y={y + 1.06} />
          <Plant x={x + 0.5} y={y1 - 0.65} />
        </g>
      ))}
      {rooms.map(({ office, bounds }) => {
        const [x, y, x1] = bounds;
        const active = selected.officeId === office.id;
        return (
          <g key={office.id}>
            <Plane b={bounds} fill={active ? "#10241f" : "#181422"} stroke={active ? "#22d3ee" : "#4a3058"} z={0.025} />
            <polygon points={polygon([[x, y, 0.03], [x1, y, 0.03], [x1, bounds[3], 0.03], [x, bounds[3], 0.03]])} fill={office.color} opacity={active ? ".28" : ".12"} />
            <Plane b={offsetBounds(bounds, 0.17)} fill="none" stroke={active ? "#ff4d8d" : "#22d3ee55"} z={0.03} />
            <Plane b={[roomX(bounds, 0.65), y + 0.85, roomX(bounds, 2.59), y + 3.31]} fill={active ? "#0e2e2a" : "#201828"} stroke={active ? "#22d3ee" : "#3a2844"} z={0.04} />
            <Plane b={[roomX(bounds, 0.78), y + 0.99, roomX(bounds, 2.46), y + 3.17]} fill="none" stroke="#ffffff18" z={0.042} />
            <Box x={x} y={y} w={x1 - x} d={0.085} h={0.32} top={office.color} front="#1a1224" side="#120c18" />
            <Box x={x} y={y + 0.07} w={0.11} d={0.94} h={0.32} top={office.color} front="#1a1224" side="#120c18" />
            {wallPanels(x + 0.17, y + 0.093, office.color)}
            <Plane b={[roomX(bounds, 1.35), y < 5 ? bounds[3] - 0.15 : y + 0.14, roomX(bounds, 2.32), y < 5 ? bounds[3] - 0.07 : y + 0.22]} fill={office.color} z={0.052} />
          </g>
        );
      })}
      <Box x={10.04} y={4.5} w={0.42} d={1} h={0.28} z={-0.36} top="#2a2433" front="#16121c" side="#100c16" />
      <Box x={10.43} y={4.55} w={0.35} d={0.9} h={0.18} z={-0.4} top="#221c2c" front="#120e16" side="#0c0a10" />
      {route && (
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <polyline points={polygon(route)} stroke="#1b203a" strokeWidth="7" opacity=".8" />
          <polyline points={polygon(route)} stroke="#99f6e4" strokeWidth="3" strokeDasharray="7 7" markerEnd={`url(#${markerId})`} />
        </g>
      )}
      {pieces.sort((a, b) => a.depth - b.depth).map(({ art }, i) => <g key={i}>{art}</g>)}
      <Plant x={0.19} y={4.56} small />
      <Plant x={9.84} y={5.48} small />
      {activeRoom && <WalkingChairman key={floor} at={visitPosition(activeRoom.bounds)} office={activeRoom.office.id} onArrival={onArrival} />}
    </svg>
  );
}

const DIRECTIONS: Record<string, Direction> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

function QuickVisit({ person, office, snapshot, immersive, onClose, onDesk }: {
  person: Person;
  office: Office;
  snapshot: LiveBriefSnapshot | null;
  immersive: boolean;
  onClose: () => void;
  onDesk: () => void;
}) {
  const heading = useId();
  const card = useRef<HTMLElement>(null);
  const metrics = snapshot?.status === "ready" ? metricsForDesk(office.id, snapshot.metrics).slice(0, 2) : [];
  const manager = person.reportsTo ? PERSON_BY_ID[person.reportsTo].name : null;
  const page = office.pages?.[0];
  useLayoutEffect(() => {
    if (!immersive && window.matchMedia("(max-width: 700px), (pointer: coarse)").matches) {
      card.current?.scrollIntoView({ block: "nearest" });
    }
  }, [immersive, person.id]);
  return (
    <section ref={card} className={styles.quickVisit} aria-labelledby={heading} style={{ "--room": office.color } as CSSProperties}>
      <div className={styles.quickVisitTop}>
        <svg viewBox="0 0 32 34" className={styles.quickPortrait} aria-hidden="true">
          <AvatarArt skin={person.skin} hair={person.hair} color={office.color} variant={person.variant} portrait />
        </svg>
        <div>
          <h3 id={heading}>{person.name}</h3>
          <p>{person.title}{manager ? ` · Reports to ${manager}` : ""}</p>
        </div>
        <button type="button" className={styles.quickClose} onClick={onClose} aria-label="Close quick visit"><X size={18} /></button>
      </div>
      {snapshot?.status === "ready" && metrics.length > 0 && (
        <div className={styles.quickLive}>
          <p>Dashboard counts · <time dateTime={snapshot.checkedAt.toISOString()}>{snapshot.checkedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></p>
          <ul>{metrics.map(({ id, label, count, href }) => <li key={id}><Link href={href}><span>{label}</span><strong>{count === null ? "Unavailable" : count.toLocaleString()}</strong></Link></li>)}</ul>
        </div>
      )}
      <div className={styles.quickLinks}>
        {page && <Link href={page.path}>{page.label} <ArrowUpRight size={14} /></Link>}
        <button type="button" onClick={onDesk}>Open desk <ArrowRight size={15} /></button>
      </div>
    </section>
  );
}

export function OfficeMap({ floor, floorNumber, offices, selected, onSelectFloor, onSelect, onTalk, onWalkUp, snapshot, routes, onToggleRoutes, zoom, setZoom, markerId }: {
  floor: FloorId;
  floorNumber: string;
  offices: Office[];
  selected: Person;
  onSelectFloor: (id: FloorId) => void;
  onSelect: (id: PersonId) => void;
  onTalk: () => void;
  onWalkUp: () => void;
  snapshot: LiveBriefSnapshot | null;
  routes: boolean;
  onToggleRoutes: () => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  markerId: string;
}) {
  const plan = floorPlan(floor);
  const rooms = offices.map((office, index) => ({ office, bounds: plan.offices[index] }));
  const activeOffice = offices.find(({ id }) => id === selected.officeId);
  const fullscreen = useMapFullscreen();
  const [visit, setVisit] = useState<{ id: PersonId; floor: FloorId } | null>(null);
  const [arrivedAt, setArrivedAt] = useState<OfficeId | null>(null);
  const visiting = visit?.id === selected.id && visit.floor === floor;
  const showVisit = visiting && arrivedAt === selected.officeId && activeOffice;

  function approach(id: PersonId) {
    setVisit({ id, floor });
    onSelect(id);
    onWalkUp();
  }

  function tapCharacter(event: MouseEvent<HTMLButtonElement>, character: Person) {
    // Keyboard and assistive-technology activation always visits the focused button.
    // A click on a visible label also keeps the explicitly selected character.
    if (!event.detail || (event.target instanceof Element && event.target.closest("[data-room-label]"))) {
      approach(character.id);
      return;
    }
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[data-room]");
    const targets = Array.from(buttons ?? [], (button) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      return { id: button.dataset.room as OfficeId, left, top, right, bottom };
    });
    const office = nearestAvatarHit(targets, [event.clientX, event.clientY]);
    approach(!office ? character.id : office === selected.officeId ? selected.id : office);
  }

  function closeVisit() {
    setVisit(null);
    fullscreen.stage.current?.querySelector<HTMLButtonElement>(`[data-room="${selected.officeId}"]`)?.focus({ preventScroll: true });
  }

  async function openDesk() {
    setVisit(null);
    if (fullscreen.immersive) await fullscreen.close();
    onTalk();
  }

  function walk(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Enter" && event.target === event.currentTarget) {
      event.preventDefault();
      approach(selected.id);
      return;
    }
    const direction = DIRECTIONS[event.key];
    if (!direction) return;
    event.preventDefault();
    const next = directionalNeighbor(rooms.map(({ office, bounds }) => ({ id: office.id, at: project(...roomPosition(bounds)) })), selected.officeId, direction);
    if (next) {
      approach(next);
      event.currentTarget.querySelector<HTMLButtonElement>(`[data-room="${next}"]`)?.focus({ preventScroll: zoom === 1 });
    }
  }
  return (
    <div
      ref={fullscreen.stage}
      className={`${styles.stage} ${fullscreen.immersive ? styles.immersiveStage : ""}`}
      data-floor={floor}
      role={fullscreen.immersive ? "dialog" : undefined}
      aria-modal={fullscreen.immersive ? true : undefined}
      aria-label={fullscreen.immersive ? "Full-screen Company HQ" : undefined}
      onKeyDown={fullscreen.onKeyDown}
    >
      <div className={styles.stageTop}>
        {fullscreen.immersive
          ? <div className={styles.gameBrand}><Image src="/images/brand/claimsaver-plus-mark.png" width={32} height={31} alt="" /><span>Company HQ</span></div>
          : <div className={styles.floorTag}><span /> Floor {Number(floorNumber)}</div>}
        {fullscreen.immersive && <div className={styles.gameElevator} role="group" aria-label="Elevator">
          <Layers3 size={16} aria-hidden="true" />
          {FLOORS.map((item) => (
            <button type="button" key={item.id} aria-label={`Floor ${item.number}: ${item.label}`} aria-pressed={floor === item.id} onClick={() => {
              if (floor === item.id) return;
              setVisit(null);
              onSelectFloor(item.id);
            }}>{item.number}</button>
          ))}
        </div>}
        <div className={styles.stageControls}>
          <button type="button" className={styles.stageControl} aria-label="Reporting lines" aria-pressed={routes} onClick={onToggleRoutes}><Route size={15} /> <span>Reporting lines</span></button>
          <button type="button" ref={fullscreen.toggleButton} className={styles.stageControl} aria-pressed={fullscreen.immersive} onClick={fullscreen.toggle}>
            {fullscreen.immersive ? <Minimize size={16} aria-hidden="true" /> : <Maximize size={16} aria-hidden="true" />}
            {fullscreen.immersive ? "Exit full screen" : "Full screen"}
          </button>
        </div>
      </div>
      <div className={styles.mapScroll} tabIndex={0} role="group" aria-label="Explore the floor with the arrow keys" onKeyDown={walk}>
        <div className={styles.mapDrawing} style={{ "--zoom": zoom } as CSSProperties}>
          <FloorArt rooms={rooms} slots={plan.slots} selected={selected} routes={routes} markerId={markerId} floor={floor} onArrival={setArrivedAt} />
          {rooms.map(({ office, bounds }) => {
            const [px, py] = project(...roomPosition(bounds));
            const props = { "--room": office.color, left: `${px / WIDTH * 100}%`, top: `${py / HEIGHT * 100}%` } as CSSProperties;
            const character = selected.officeId === office.id ? selected : PERSON_BY_ID[office.id];
            return (
              <button
                key={office.id}
                type="button"
                data-room={office.id}
                style={props}
                className={styles.mapRoom}
                aria-pressed={office.id === selected.officeId}
                aria-label={office.id === "chair" ? `Visit ${office.room}` : `Visit ${character.name}, ${character.title}`}
                onClick={(event) => tapCharacter(event, character)}
              >
                <span data-room-label>{office.mapLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className={styles.stageBottom}>
        {fullscreen.immersive && <p className={styles.gameHint}>{visiting && !showVisit ? "Walking…" : `${FLOORS.find(({ id }) => id === floor)?.label} · Tap a character to visit`}</p>}
        <div className={styles.zoomGroup}>
          <button type="button" onClick={() => setZoom(Math.max(1, zoom - 0.25))} disabled={zoom === 1} aria-label="Zoom out"><Minus size={16} /></button>
          <button type="button" onClick={() => setZoom(Math.min(1.75, zoom + 0.25))} disabled={zoom === 1.75} aria-label="Zoom in"><Plus size={16} /></button>
          <button type="button" onClick={() => setZoom(1)} aria-label="Reset map zoom"><RotateCcw size={14} /></button>
        </div>
      </div>
      <span className={styles.srOnly} role="status">{showVisit ? `Arrived at ${selected.name}’s desk.` : visiting ? `Walking to ${selected.name}.` : ""}</span>
      {showVisit && <QuickVisit person={selected} office={activeOffice} snapshot={snapshot} immersive={fullscreen.immersive} onClose={closeVisit} onDesk={() => { void openDesk(); }} />}
    </div>
  );
}
