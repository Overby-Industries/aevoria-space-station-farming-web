'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { Box } from './Box.tsx';
import { canvasTexture } from './canvasTexture.ts';
import { BACK_Z, BENCH_Z, ROOM_H, ROOM_HALF_W, WINDOW } from './layout.ts';
import { Model } from './Model.tsx';
import { brushedPixels, deckPixels } from './textures.ts';

// the desktop game's station colours (godot/scripts/greenhouse.gd); the hull is a shade lighter and less mirror-like here, so the walls
// read as graphite plates rather than empty black under three.js's lighting, and the benches are a little duller so they don't glare
export const HULL = '#3b3f46';
export const AMBER = '#e8861f';
export const STEEL = '#9ba1a8';
const BENCH = '#a6abb2';

const DECK_FRONT = 9; // the deck reaches past the open near side, so the view never runs off its edge
const DECK_BACK = -3.75;

function useTexture(make: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const texture = useMemo(make, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

// A side wall and its panels. It disappears while the camera is outside it, so turning the view never ends behind a wall.
function SideWall({ side, brushed }: { side: -1 | 1; brushed: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (group.current) group.current.visible = camera.position.x * side < ROOM_HALF_W - 0.05;
  });
  return (
    <group ref={group}>
      <Box position={[side * (ROOM_HALF_W + 0.05), ROOM_H / 2, -0.5]} size={[0.1, ROOM_H, 6.5]} color={HULL} roughness={0.55} metalness={0.4}
        map={brushed} perMetre={1.2} castShadow={false} />
      {Array.from({ length: 6 }, (_, i) => (
        // the panel's room side is its local +z: turned to face the middle of the room
        <Model key={i} url="models/wall_panel.glb" position={[side * ROOM_HALF_W, 0, -3.25 + i]} rotationY={side < 0 ? Math.PI / 2 : -Math.PI / 2} castShadow={false} />
      ))}
      <Box position={[side * ROOM_HALF_W - side * 0.07, 0.35, -0.5]} size={[0.02, 0.06, 6.5]} color={AMBER} roughness={0.4} metalness={0.5} castShadow={false} />
    </group>
  );
}

// the deck, the graphite walls and the back wall with its wide window onto space
export function HabRoom() {
  const deck = useTexture(() => canvasTexture(deckPixels(512), 512, 512));
  const brushed = useTexture(() => canvasTexture(brushedPixels(256), 256, 256));
  const backPieces: [[number, number, number], [number, number, number]][] = [
    [[0, WINDOW.bottom / 2, BACK_Z], [ROOM_HALF_W * 2, WINDOW.bottom, 0.1]],
    [[0, (WINDOW.top + ROOM_H) / 2, BACK_Z], [ROOM_HALF_W * 2, ROOM_H - WINDOW.top, 0.1]],
    [[(-ROOM_HALF_W + WINDOW.left) / 2, (WINDOW.bottom + WINDOW.top) / 2, BACK_Z], [ROOM_HALF_W + WINDOW.left, WINDOW.top - WINDOW.bottom, 0.1]],
    [[(ROOM_HALF_W + WINDOW.right) / 2, (WINDOW.bottom + WINDOW.top) / 2, BACK_Z], [ROOM_HALF_W - WINDOW.right, WINDOW.top - WINDOW.bottom, 0.1]],
  ];
  const width = WINDOW.right - WINDOW.left;
  const height = WINDOW.top - WINDOW.bottom;
  const middle = (WINDOW.bottom + WINDOW.top) / 2;
  const trim: [[number, number, number], [number, number, number]][] = [
    [[0, WINDOW.bottom + 0.02, BACK_Z + 0.06], [width, 0.06, 0.06]],
    [[0, WINDOW.top + 0.02, BACK_Z + 0.06], [width, 0.06, 0.06]],
    [[WINDOW.left, middle + 0.02, BACK_Z + 0.06], [0.06, height + 0.06, 0.06]],
    [[WINDOW.right, middle + 0.02, BACK_Z + 0.06], [0.06, height + 0.06, 0.06]],
  ];
  return (
    <>
      <Box position={[0, -0.05, (DECK_FRONT + DECK_BACK) / 2]} size={[ROOM_HALF_W * 2, 0.1, DECK_FRONT - DECK_BACK]} color="#ffffff" roughness={0.55}
        metalness={0.55} map={deck} perMetre={0.5} castShadow={false} />
      <SideWall side={-1} brushed={brushed} />
      <SideWall side={1} brushed={brushed} />
      {backPieces.map(([position, size]) => (
        <Box key={position.join()} position={position} size={size} color={HULL} roughness={0.55} metalness={0.4} map={brushed} perMetre={1.2} castShadow={false} />
      ))}
      {trim.map(([position, size]) => (
        <Box key={position.join()} position={position} size={size} color={AMBER} roughness={0.35} metalness={0.6} castShadow={false} />
      ))}
    </>
  );
}

// the two aluminium benches, the water tank and the seed crates
export function Furniture() {
  const brushed = useTexture(() => canvasTexture(brushedPixels(256, 23), 256, 256));
  return (
    <>
      {BENCH_Z.map((z) => (
        <group key={z}>
          <Box position={[0, 0.76, z]} size={[3.5, 0.04, 0.74]} color={BENCH} roughness={0.48} metalness={0.8} map={brushed} perMetre={1.6} />
          {[-1.65, 1.65].flatMap((x) => [-0.3, 0.3].map((dz) => (
            <Box key={`${x},${dz}`} position={[x, 0.37, z + dz]} size={[0.05, 0.74, 0.05]} color={STEEL} roughness={0.33} metalness={0.9} />
          )))}
          <Box position={[0, 0.74, z + 0.372]} size={[3.5, 0.03, 0.01]} color={AMBER} roughness={0.4} metalness={0.5} />
        </group>
      ))}
      <Model url="models/water_tank.glb" position={[3.1, 0, -2.9]} />
      {/* the seed crates: a stack by the near end of the benches, and two waiting on the back bench */}
      {([[3.3, 0, 1.1, 12], [3.3, 0.25, 1.1, -6], [3.35, 0, 0.55, -14], [2.8, 0, 1.3, 8], [-1.2, 0.78, -1.05, 6], [1.25, 0.78, -1.1, -9]] as const).map(([x, y, z, turn]) => (
        <Model key={`${x},${y},${z}`} url="models/seed_crate.glb" position={[x, y, z]} rotationY={(turn * Math.PI) / 180} />
      ))}
    </>
  );
}
