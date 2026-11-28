'use client';

import { useMemo } from 'react';
import * as THREE from 'three';

interface BoxProps {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
  // a tiled surface, laid out in metres (tiles per metre), so boxes of any size show it at the same scale
  map?: THREE.Texture;
  perMetre?: number;
  castShadow?: boolean;
}

function metreBox(size: [number, number, number], at: [number, number, number], perMetre: number): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(...size);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) + at[0];
    const y = position.getY(i) + at[1];
    const z = position.getZ(i) + at[2];
    const [u, v] = Math.abs(normal.getX(i)) > 0.5 ? [z, y] : Math.abs(normal.getY(i)) > 0.5 ? [x, z] : [x, y];
    uv.setXY(i, u * perMetre, v * perMetre);
  }
  return geometry;
}

export function Box({ position, size, color, roughness = 0.7, metalness = 0, map, perMetre = 1, castShadow = true }: BoxProps) {
  const geometry = useMemo(() => metreBox(size, position, perMetre), [size.join(), position.join(), perMetre]);
  return (
    <mesh geometry={geometry} position={position} castShadow={castShadow} receiveShadow>
      <meshStandardMaterial color={color} map={map} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}
