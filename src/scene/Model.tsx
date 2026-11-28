'use client';

import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

export const MODELS = [
  'models/planter_tray.glb',
  'models/grow_light.glb',
  'models/water_tank.glb',
  'models/seed_crate.glb',
  'models/wall_panel.glb',
];

// the models use no Draco or Meshopt compression, so no decoders are fetched
for (const url of MODELS) useGLTF.preload(url, false, false);

interface ModelProps {
  url: string;
  position?: [number, number, number];
  rotationY?: number;
  castShadow?: boolean;
}

// One of the desktop game's Blender props, copied so the same file can stand in several places.
export function useModel(url: string, castShadow = true): THREE.Group {
  const { scene } = useGLTF(url, false, false);
  return useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = castShadow;
        node.receiveShadow = true;
      }
    });
    return copy;
  }, [scene, castShadow]);
}

export function Model({ url, position, rotationY = 0, castShadow = true }: ModelProps) {
  const object = useModel(url, castShadow);
  return <primitive object={object} position={position} rotation={[0, rotationY, 0]} />;
}
